-- Tercera actividad: cada uno decide sobre la carta de un bar ficticio, primero con las ventas y después con más datos.

alter table public.eventos drop constraint eventos_actividad_check;
alter table public.eventos add constraint eventos_actividad_check check (actividad in ('diagnostico', 'satisfaccion', 'decidir'));

create function privado.ronda_decidir(r jsonb) returns jsonb
language plpgsql stable set search_path = '' as $$
declare
  v_ids text[];
begin
  if jsonb_typeof(r) is distinct from 'object'
     or jsonb_typeof(r -> 'falta') is distinct from 'array'
     or jsonb_typeof(r -> 'promocionar') is distinct from 'array'
     or jsonb_typeof(r -> 'sacar') is distinct from 'array'
     or jsonb_array_length(r -> 'falta') <> 2
     or jsonb_array_length(r -> 'promocionar') <> 2
     or jsonb_array_length(r -> 'sacar') <> 1 then
    perform privado.error('Elegí 2 que no pueden faltar, 2 para promocionar y 1 para sacar.');
  end if;
  select array_agg(x) into v_ids
  from jsonb_array_elements_text((r -> 'falta') || (r -> 'promocionar') || (r -> 'sacar')) x;
  -- Cinco productos distintos y que existan en la carta.
  if (select count(distinct p ->> 'id') from public.contenidos c, jsonb_array_elements(c.valor) p
      where c.actividad = 'decidir' and c.clave = 'productos' and p ->> 'id' = any (v_ids)) <> 5 then
    perform privado.error('Revisá tus elecciones.');
  end if;
  return jsonb_build_object('falta', r -> 'falta', 'promocionar', r -> 'promocionar', 'sacar', r -> 'sacar');
end $$;

create function privado.procesar_decidir(datos jsonb) returns jsonb
language plpgsql stable set search_path = '' as $$
declare
  v1 jsonb := privado.ronda_decidir(datos -> 'r1');
  v2 jsonb := privado.ronda_decidir(datos -> 'r2');
  v_cambios int;
begin
  -- Cuántas de las 5 elecciones de la segunda ronda no estaban en la primera.
  select count(*) into v_cambios
  from jsonb_each(v2) c cross join lateral jsonb_array_elements_text(c.value) x
  where not (v1 -> c.key) ? x;
  return jsonb_build_object(
    'participante', privado.contacto_satisfaccion(datos -> 'participante'),
    'segmentos', '{}'::jsonb,
    'datos', jsonb_build_object('r1', v1, 'r2', v2),
    'resultado', jsonb_build_object('cambios', v_cambios)
  );
end $$;

create function privado.estadisticas_decidir(p_evento uuid) returns jsonb
language sql stable set search_path = '' as $$
with f as (
  select datos, (resultado ->> 'cambios')::int as cambios from public.respuestas where evento_id = p_evento
),
votos as (
  select ronda, categoria, producto, count(*) as n
  from f
  cross join unnest(array['r1', 'r2']) ronda
  cross join unnest(array['falta', 'promocionar', 'sacar']) categoria
  cross join lateral jsonb_array_elements_text(f.datos -> ronda -> categoria) producto
  group by ronda, categoria, producto
),
rondas as (
  select ronda, jsonb_object_agg(categoria, votos_categoria) as j from (
    select ronda, categoria, jsonb_object_agg(producto, n) as votos_categoria from votos group by ronda, categoria
  ) t group by ronda
),
base as (select jsonb_build_object(
  'total', (select count(*) from f),
  'total_sala', (select count(*) from f),
  'suficiente', (select count(*) >= 3 from f),
  'opciones', '{}'::jsonb
) as j)
select case when not (j ->> 'suficiente')::boolean then j else j || jsonb_build_object(
  'rondas', (select jsonb_object_agg(ronda, rondas.j) from rondas),
  'cambiaron', (select count(*) filter (where cambios > 0) from f),
  'cambios', (select round(avg(cambios), 1) from f)
) end
from base
$$;

create or replace function public.estadisticas_evento(p_evento_id uuid, p_filtros jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_actividad text;
  v jsonb;
begin
  if not public.es_admin() then
    raise exception using errcode = 'insufficient_privilege', message = 'Solo administradores.';
  end if;
  select actividad into v_actividad from public.eventos where id = p_evento_id;
  case v_actividad
    when 'diagnostico' then
      v := privado.estadisticas_diagnostico(p_evento_id, coalesce(p_filtros, '{}'));
      if (v ->> 'suficiente')::boolean then
        v := v || jsonb_build_object('busqueda', privado.estadisticas_busqueda(p_evento_id, coalesce(p_filtros, '{}')));
      end if;
      return v;
    when 'satisfaccion' then return privado.estadisticas_satisfaccion(p_evento_id, coalesce(p_filtros, '{}'));
    when 'decidir' then return privado.estadisticas_decidir(p_evento_id);
    else return null;
  end case;
end $$;

create or replace function public.guardar_contacto(p_slug text, p_envio_id uuid, p_participante jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_evento public.eventos;
  p jsonb;
begin
  if p_envio_id is null or p_participante is null or pg_column_size(p_participante) > 4000 then
    perform privado.error('Envío no válido.');
  end if;
  select * into v_evento from public.eventos where slug = p_slug;
  if v_evento.id is null then perform privado.error('Este evento no existe.'); end if;
  if not v_evento.abierto then perform privado.error('Este evento ya no recibe respuestas.'); end if;

  perform pg_advisory_xact_lock(hashtextextended(v_evento.id::text || p_envio_id::text, 0));
  -- Con el test ya enviado, el contacto no se toca más.
  if exists (select 1 from public.respuestas where evento_id = v_evento.id and envio_id = p_envio_id) then
    return;
  end if;
  if (select count(*) from public.participantes
      where evento_id = v_evento.id and created_at > now() - interval '1 minute') >= 150 then
    perform privado.error('Hay muchos envíos a la vez. Probá de nuevo en un minuto.');
  end if;

  case v_evento.actividad
    when 'diagnostico' then p := privado.contacto_diagnostico(p_participante);
    when 'decidir' then p := privado.contacto_satisfaccion(p_participante);
  end case;
  perform privado.guardar_participante(v_evento.id, p_envio_id, p);
end $$;

create or replace function public.enviar_respuesta(p_slug text, p_envio_id uuid, p_datos jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_evento public.eventos;
  v_previo text;
  v_procesado jsonb;
  p jsonb;
  v_participante uuid;
  v_grupo text;
  v_segmentos jsonb;
  v_token text;
begin
  if p_envio_id is null or p_datos is null or pg_column_size(p_datos) > 8000 then
    perform privado.error('Envío no válido.');
  end if;
  select * into v_evento from public.eventos where slug = p_slug;
  if v_evento.id is null then perform privado.error('Este evento no existe.'); end if;

  -- Reintento del mismo envío (se cortó la señal): se devuelve el mismo informe.
  perform pg_advisory_xact_lock(hashtextextended(v_evento.id::text || p_envio_id::text, 0));
  select token into v_previo from public.respuestas where evento_id = v_evento.id and envio_id = p_envio_id;
  if v_previo is not null then return v_previo; end if;

  if not v_evento.abierto then perform privado.error('Este evento ya no recibe respuestas.'); end if;

  if (select count(*) from public.respuestas
      where evento_id = v_evento.id and created_at > now() - interval '1 minute') >= 150 then
    perform privado.error('Hay muchos envíos a la vez. Probá de nuevo en un minuto.');
  end if;

  case v_evento.actividad
    when 'diagnostico' then v_procesado := privado.procesar_diagnostico(p_datos);
    when 'satisfaccion' then v_procesado := privado.procesar_satisfaccion(p_datos);
    when 'decidir' then v_procesado := privado.procesar_decidir(p_datos);
  end case;
  v_segmentos := v_procesado -> 'segmentos';

  p := v_procesado -> 'participante';
  if p is not null then
    perform pg_advisory_xact_lock(hashtextextended(v_evento.id::text || coalesce(p ->> 'whatsapp', ''), 1));
    if exists (select 1 from public.respuestas r join public.participantes pa on pa.id = r.participante_id
               where r.evento_id = v_evento.id and pa.whatsapp = p ->> 'whatsapp'
                 and r.created_at > now() - interval '10 minutes') then
      perform privado.error('Ese WhatsApp ya envió sus respuestas hace instantes. Esperá unos minutos.', 'whatsapp');
    end if;
    v_participante := privado.guardar_participante(v_evento.id, p_envio_id, p);
    -- El rol lo decide el servidor al ingresar: no se acepta el que mande el teléfono.
    if v_evento.actividad = 'satisfaccion' then
      select grupo into v_grupo from public.participantes where id = v_participante;
      if v_grupo is null then perform privado.error('Volvé a escanear el QR para recibir tu rol.', 'rol'); end if;
      v_segmentos := jsonb_build_object('rol', v_grupo);
    end if;
    -- Intentos anteriores sin terminar del mismo WhatsApp: ya no hacen falta.
    delete from public.participantes pa
    where pa.evento_id = v_evento.id and pa.whatsapp = p ->> 'whatsapp' and pa.id <> v_participante
      and pa.estado_seguimiento = 'nuevo' and pa.notas = ''
      and not exists (select 1 from public.respuestas r where r.participante_id = pa.id);
  end if;

  v_token := translate(encode(extensions.gen_random_bytes(24), 'base64'), '+/', '-_');
  insert into public.respuestas (evento_id, participante_id, envio_id, token, segmentos, datos, resultado)
  values (v_evento.id, v_participante, p_envio_id, v_token,
          v_segmentos, v_procesado -> 'datos', v_procesado -> 'resultado');
  return v_token;
end $$;

create or replace function public.obtener_informe(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  r public.respuestas;
  v_actividad text;
begin
  select * into r from public.respuestas where token = p_token;
  if r.id is null then return null; end if;
  select actividad into v_actividad from public.eventos where id = r.evento_id;
  case v_actividad
    when 'diagnostico' then return privado.informe_diagnostico(r) || jsonb_build_object(
      'busqueda', r.datos -> 'busqueda',
      'busqueda_textos', (select valor from public.contenidos where actividad = 'diagnostico' and clave = 'busqueda'));
    -- Cierre sin datos personales: la pantalla de la sala es el resultado.
    when 'satisfaccion' then return jsonb_build_object(
      'actividad', 'satisfaccion',
      'cierre', (select valor -> 'cierre' from public.contenidos where actividad = 'satisfaccion' and clave = 'textos'));
    when 'decidir' then return jsonb_build_object(
      'actividad', 'decidir',
      'cambios', r.resultado -> 'cambios',
      'cierre', (select valor -> 'cierre' from public.contenidos where actividad = 'decidir' and clave = 'textos'));
  end case;
end $$;

-- 'lectura.*' y 'guion' no son públicos.
create or replace function public.contenido_publico(p_actividad text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(clave, valor), '{}')
  from public.contenidos
  where actividad = p_actividad
    and clave in ('preguntas', 'opciones', 'calculadora', 'rubros', 'empleados', 'localidades', 'textos',
                  'negocio', 'aspectos', 'roles', 'busqueda', 'productos')
$$;

insert into public.contenidos (actividad, clave, valor) values
('decidir', 'negocio', '{"nombre": "Bar La Pausa"}'),
('decidir', 'textos', $json${
  "bienvenida": "Por unos minutos el bar es tuyo. Vas a decidir qué hacer con la carta, de forma individual y en dos rondas.",
  "consigna1": "Estas son las ventas de un mes de invierno. Con esto, ¿qué hacés?",
  "consigna2": "Ahora tenés más información del mismo mes. Volvé a decidir: podés mantener o cambiar.",
  "cierre": "¿Y en tu negocio? ¿Con qué datos decidís hoy?",
  "consentimiento": "Acepto que Tacuara guarde mis datos y respuestas para contactarme. Mis datos no se comparten con terceros."
}$json$),
('decidir', 'productos', $json$[
  {"id": "cafe", "nombre": "Café", "vendidos": 600, "ganancia": 250, "dato": "Se vende sobre todo a la mañana, casi siempre solo o con una medialuna."},
  {"id": "cerveza", "nombre": "Cerveza", "vendidos": 450, "ganancia": 700, "dato": "Se pide junto con la mayoría de las pizzas y picadas."},
  {"id": "menu", "nombre": "Menú del mediodía", "vendidos": 300, "ganancia": 200, "dato": "6 de cada 10 que lo piden suman bebida o postre."},
  {"id": "hamburguesa", "nombre": "Hamburguesa", "vendidos": 220, "ganancia": 600, "dato": "La carne subió y el precio de la carta no se actualizó."},
  {"id": "pizza", "nombre": "Pizza", "vendidos": 180, "ganancia": 2500, "dato": "Los insumos son económicos y se prepara rápido."},
  {"id": "vino_casa", "nombre": "Vino de la casa", "vendidos": 120, "ganancia": 1500, "dato": "Se vende parejo todo el mes, con pizzas y picadas."},
  {"id": "picada", "nombre": "Picada de la casa", "vendidos": 90, "ganancia": 6000, "dato": "Casi siempre se comparte, con dos o más bebidas."},
  {"id": "trago", "nombre": "Trago de la casa", "vendidos": 40, "ganancia": 4500, "dato": "No está destacado en la carta: pocos lo conocen."},
  {"id": "licuados", "nombre": "Licuados", "vendidos": 15, "ganancia": 1200, "dato": "Es invierno. En verano se venden 200 por mes."},
  {"id": "vino_alta", "nombre": "Vino de alta gama", "vendidos": 4, "ganancia": 9000, "dato": "Hay 48 botellas guardadas, ya pagadas."}
]$json$),
('decidir', 'lectura.cafe', '{"lectura": "Es lo más vendido, pero no lo que más deja. Medir solo unidades lo pone primero.", "pregunta": "¿Cuál es el café de su negocio: lo que más sale y menos deja?"}'),
('decidir', 'lectura.cerveza', '{"lectura": "Vende mucho, deja bien y acompaña a lo que más rinde. Que falte arrastra a otros productos.", "pregunta": "¿Qué producto, si falta, hace que no les compren otra cosa?"}'),
('decidir', 'lectura.menu', '{"lectura": "Solo, deja poco. Con lo que se suma, trae más de lo que parece. Sacarlo costaría caro.", "pregunta": "¿Tienen algo que dé poca ganancia pero traiga gente?"}'),
('decidir', 'lectura.hamburguesa', '{"lectura": "Parece la estrella por lo que sale, pero deja poco porque el costo subió y el precio quedó atrás.", "pregunta": "¿Cuándo revisaron por última vez el costo de lo que más venden?"}'),
('decidir', 'lectura.pizza', '{"lectura": "Deja más del triple que la hamburguesa vendiendo menos unidades.", "pregunta": "¿Saben cuál de sus productos les deja más en el mes?"}'),
('decidir', 'lectura.vino_casa', '{"lectura": "No llama la atención, pero rinde todos los días y acompaña bien.", "pregunta": "¿Qué producto sostiene sus ventas sin que se note?"}'),
('decidir', 'lectura.picada', '{"lectura": "No es lo que más sale y es lo que más sostiene al negocio.", "pregunta": "¿Qué pasaría en su negocio si mañana falta su picada?"}'),
('decidir', 'lectura.trago', '{"lectura": "Sale poco y deja mucho: es el candidato claro para promocionar.", "pregunta": "¿Qué tienen que deja buen margen y casi nadie conoce?"}'),
('decidir', 'lectura.licuados', '{"lectura": "Mirado en invierno parece muerto. En verano vende bien: sacarlo sería un error.", "pregunta": "¿Qué cambia en sus ventas según la época del año?"}'),
('decidir', 'lectura.vino_alta', '{"lectura": "La ganancia por unidad es la más alta y engaña: hay un año de stock inmovilizado.", "pregunta": "¿Cuánta plata tienen parada en cosas que casi no salen?"}'),
('decidir', 'guion', $json$[
{"id":"bienvenida","titulo":"Bienvenida","minutos":8,"quien":"A y B","vista":"recepcion","opcional":false,
 "decir":["A: Gracias por venir. Todos los días deciden qué comprar, qué ofrecer y qué dejar de lado.","A: ¿Con qué deciden? Levante la mano quien lo hace de memoria.","A: La experiencia vale. Hoy vamos a ver qué pasa cuando además se miran los números.","B: Para probarlo, por un rato el bar es de ustedes."],
 "hacer":["Dejar el QR proyectado desde antes","Anotar en un pizarrón con qué datos dicen que deciden hoy"]},
{"id":"responder","titulo":"Hoy el bar es suyo","minutos":12,"quien":"B","vista":"recepcion","opcional":false,
 "decir":["B: Escaneen el código y completen sus datos.","B: Son dos rondas. En cada una eligen 2 productos que no pueden faltar, 2 para promocionar y 1 para sacar de la carta.","B: Cada uno decide solo. No hay respuestas con nota.","A: Ya terminaron {respuestas}."],
 "hacer":["Recorrer la sala ayudando a escanear","No comentar los productos mientras responden","No avanzar hasta que responda la mayoría"]},
{"id":"ronda1","titulo":"Lo que decidieron con las ventas","minutos":10,"quien":"A","vista":"ronda1","opcional":false,
 "decir":["A: Esto decidieron mirando solo cuánto se vende de cada cosa.","A: Lo que más eligieron para que no falte: {falta1}.","A: Y lo que más quisieron sacar: {sacar1}.","A: ¿Alguien explica por qué?"],
 "hacer":["Escuchar dos o tres razones sin corregir","B anota las razones en el pizarrón"]},
{"id":"numeros","titulo":"Lo que decían los números","minutos":12,"quien":"A","vista":"numeros","opcional":false,
 "decir":["A: Ahora el mismo mes, ordenado por la ganancia que dejó cada producto.","A: Vender mucho y ganar mucho no son lo mismo.","A: Comparen la hamburguesa con la pizza.","A: ¿Qué producto no esperaban ver tan arriba?"],
 "hacer":["Dar un momento en silencio para leer la tabla","Volver sobre las razones anotadas en el pizarrón"]},
{"id":"productos1","titulo":"Lo que más sale y lo que más deja","minutos":10,"quien":"B","vista":"lecturas","opcional":false,
 "decir":["B: Miremos el café, la picada y la pizza.","B: Antes de leer qué mostraban los datos, hacemos la pregunta a la sala.","B: Una venta se cuenta fácil. La ganancia hay que calcularla."],
 "hacer":["Abrir cada producto desde la Guía","Marcarlo como visto al terminar"]},
{"id":"break","titulo":"Break","minutos":15,"quien":"A y B","vista":"recepcion","opcional":false,
 "decir":["A: Cortamos 15 minutos. Piensen cuál es el producto o servicio que creen que más les deja."],
 "hacer":["Conversar de a uno: escuchar, sin ofrecer nada","Anotar quién contó un problema concreto de su negocio"]},
{"id":"ronda2","titulo":"Cuando aparecen los datos","minutos":10,"quien":"A","vista":"ronda2","opcional":false,
 "decir":["A: Esto decidieron cuando además vieron la ganancia, la temporada, lo que se pide junto y lo que está guardado.","A: Ahora lo que más eligieron promocionar es {promocionar2}.","A: ¿Qué dato los hizo dudar?"],
 "hacer":["Comparar de memoria con la primera ronda antes de mostrar los cambios"]},
{"id":"cambios","titulo":"Quién cambió de opinión","minutos":8,"quien":"A","vista":"cambios","opcional":false,
 "decir":["A: El {cambiaron} cambió al menos una decisión, y en promedio cambiaron {cambios} de las cinco.","A: No es que antes decidieran mal: decidían con menos información.","A: La pregunta es cuántas decisiones se toman en la primera ronda y nunca llegan a la segunda."],
 "hacer":["Hacer una pausa después de la última frase"]},
{"id":"productos2","titulo":"Lo que un número solo no muestra","minutos":12,"quien":"B","vista":"lecturas","opcional":false,
 "decir":["B: Ahora los licuados, el vino de alta gama y el menú del mediodía.","B: Cada uno engaña por un motivo distinto: la temporada, la plata parada y lo que arrastra.","B: Un mes suelto o una sola columna pueden llevar a la decisión contraria."],
 "hacer":["Abrir cada producto desde la Guía","Pedir un ejemplo propio por cada uno"]},
{"id":"propio","titulo":"¿Cuál es su café?","minutos":10,"quien":"B","vista":"numeros","opcional":true,
 "decir":["B: Piensen en su negocio. Escriban en el celular o en un papel lo que más venden y lo que creen que más les deja.","B: Marquen cuál de las dos cosas saben con un número y cuál suponen.","A: ¿Quién quiere contar la suya?"],
 "hacer":["Dar 4 minutos para escribir","Pedir a dos o tres que lo cuenten"]},
{"id":"negocio","titulo":"Del bar a su negocio","minutos":8,"quien":"A","vista":"cambios","opcional":false,
 "decir":["A: El bar tenía diez productos. ¿Cuántos tiene su negocio?","A: ¿Quién anota las ventas? ¿Quién calcula la ganancia? ¿Cada cuánto alguien lo mira?","A: Hoy lo vieron ordenado en una pantalla. Llegar a verlo así, todos los meses, es la parte difícil."],
 "hacer":["Dejar las preguntas en el aire: no explicar cómo armar un tablero","Dar un par de minutos para que cada uno lo piense"]},
{"id":"cierre","titulo":"Cierre","minutos":5,"quien":"A","vista":"cambios","opcional":false,
 "decir":["A: Se llevan una idea: la intuición propone, los números confirman o discuten.","A: Su negocio ya genera datos todos los días. La diferencia está en si alguien los convierte en decisiones.","A y B: Gracias. Nos quedamos un rato por si quieren charlar."],
 "hacer":["No ofrecer servicios ni precios desde el frente","Quedarse disponibles al terminar","Cerrar el evento en el panel","Anotar notas de seguimiento ese mismo día"]}
]$json$);

insert into public.eventos (slug, actividad, nombre, es_prueba)
values ('prueba-decidir', 'decidir', 'Prueba: decidir con datos', true)
on conflict (slug) do nothing;
