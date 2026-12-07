-- 1) Decidir: tres preguntas sobre el negocio propio, para comentar en la sala y priorizar el seguimiento.
-- 2) Diagnóstico: p1 se calcula con la búsqueda en el mapa.
-- Ambos datos son opcionales en el servidor para no romper una versión anterior de la pantalla.

create function privado.propio_decidir(p jsonb) returns jsonb
language plpgsql immutable set search_path = '' as $$
declare
  k text;
  v_puntos int := 0;
begin
  foreach k in array array['ganancia', 'costo', 'parada'] loop
    if coalesce(p ->> k, '') not in ('si', 'medio', 'no') then
      perform privado.error('Contestá las tres preguntas sobre tu negocio.', k);
    end if;
    v_puntos := v_puntos + case p ->> k when 'si' then 2 when 'medio' then 1 else 0 end;
  end loop;
  return jsonb_build_object('ganancia', p -> 'ganancia', 'costo', p -> 'costo', 'parada', p -> 'parada', 'puntos', v_puntos);
end $$;

create or replace function public.completar_ronda2(p_token text, p_ronda jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  r public.respuestas;
  e public.eventos;
  v2 jsonb;
  v_cambios int;
  v_resultado jsonb;
begin
  if p_ronda is null or pg_column_size(p_ronda) > 2000 then perform privado.error('Envío no válido.'); end if;
  select * into r from public.respuestas where token = p_token for update;
  select * into e from public.eventos where id = r.evento_id;
  if e.actividad is distinct from 'decidir' then perform privado.error('Envío no válido.'); end if;
  -- Reintento: ya estaba guardada.
  if r.datos ? 'r2' then return; end if;
  if not e.abierto then perform privado.error('Este evento ya no recibe respuestas.'); end if;
  if e.estado_presentacion -> 'ronda2' is distinct from 'true'::jsonb then
    perform privado.error('La segunda ronda todavía no está habilitada.');
  end if;
  v2 := privado.ronda_decidir(p_ronda);
  -- Cuántas de las 5 elecciones no estaban en la primera ronda.
  select count(*) into v_cambios
  from jsonb_each(v2) c cross join lateral jsonb_array_elements_text(c.value) x
  where not (r.datos -> 'r1' -> c.key) ? x;
  v_resultado := jsonb_build_object('cambios', v_cambios);
  if p_ronda ? 'propio' then
    v_resultado := v_resultado || jsonb_build_object('propio', privado.propio_decidir(p_ronda -> 'propio'));
  end if;
  update public.respuestas set datos = datos || jsonb_build_object('r2', v2), resultado = resultado || v_resultado
  where id = r.id;
end $$;

create or replace function privado.estadisticas_decidir(p_evento uuid) returns jsonb
language sql stable set search_path = '' as $$
with f as (
  select datos, (resultado ->> 'cambios')::int as cambios, resultado -> 'propio' as propio
  from public.respuestas where evento_id = p_evento
),
n as (select count(*) as total, count(*) filter (where datos ? 'r2') as total2,
             count(propio) as total_propio from f),
votos as (
  select ronda, categoria, producto, count(*) as votos
  from f
  cross join unnest(array['r1', 'r2']) ronda
  cross join unnest(array['falta', 'promocionar', 'sacar']) categoria
  cross join lateral jsonb_array_elements_text(f.datos -> ronda -> categoria) producto
  group by ronda, categoria, producto
),
rondas as (
  select ronda, jsonb_object_agg(categoria, j) as j from (
    select ronda, categoria, jsonb_object_agg(producto, votos) as j from votos group by ronda, categoria
  ) t group by ronda
),
base as (select jsonb_build_object(
  'total', total, 'total_sala', total, 'total2', total2, 'suficiente', total >= 3, 'opciones', '{}'::jsonb
) as j, total_propio from n)
select case when not (j ->> 'suficiente')::boolean then j else j || jsonb_build_object(
  'r1', (select rondas.j from rondas where ronda = 'r1')
) || case when (j ->> 'total2')::int < 3 then '{}'::jsonb else jsonb_build_object(
  'r2', (select rondas.j from rondas where ronda = 'r2'),
  'cambiaron', (select count(*) filter (where cambios > 0) from f),
  'cambios', (select round(avg(cambios), 1) from f)
) end || case when total_propio < 3 then '{}'::jsonb else jsonb_build_object(
  'propio', (select jsonb_object_agg(k, jsonb_build_object(
      'si', (select count(*) from f where propio ->> k = 'si'),
      'medio', (select count(*) from f where propio ->> k = 'medio'),
      'no', (select count(*) from f where propio ->> k = 'no')))
    from unnest(array['ganancia', 'costo', 'parada']) k),
  'total_propio', total_propio
) end end
from base
$$;

create or replace function privado.procesar_diagnostico(datos jsonb) returns jsonb
language plpgsql stable set search_path = '' as $$
declare
  p jsonb;
  v_respuestas jsonb;
  v_calculadora jsonb;
  v_busqueda jsonb;
  v_datos jsonb;
begin
  if jsonb_typeof(datos -> 'respuestas') is distinct from 'object'
     or jsonb_typeof(datos -> 'calculadora') is distinct from 'object' then
    perform privado.error('Faltan datos. Volvé a completar el test.');
  end if;
  p := privado.contacto_diagnostico(datos -> 'participante');

  -- Solo se guardan las claves conocidas.
  select jsonb_object_agg('p' || i, datos -> 'respuestas' -> ('p' || i)) into v_respuestas
  from generate_series(1, 12) i;
  select jsonb_object_agg(k, datos -> 'calculadora' -> k) into v_calculadora
  from unnest(array['horas', 'valor_hora', 'consultas_perdidas', 'ticket', 'conversion']) k;

  if datos ? 'busqueda' then
    v_busqueda := privado.validar_busqueda(datos -> 'busqueda');
    -- p1 ("aparece en Maps con horarios y fotos actualizados") sale de lo que acaba de ver.
    v_respuestas := v_respuestas || jsonb_build_object('p1', case
      when v_busqueda ->> 'nombre' = 'no' then 0
      when v_busqueda -> 'faltan' ?| array['horarios', 'fotos'] then 1
      else 2 end);
  end if;
  v_datos := jsonb_build_object('respuestas', v_respuestas, 'calculadora', v_calculadora);
  if v_busqueda is not null then v_datos := v_datos || jsonb_build_object('busqueda', v_busqueda); end if;

  return jsonb_build_object(
    'participante', p,
    'segmentos', jsonb_build_object('rubro', p -> 'rubro', 'empleados', p -> 'empleados', 'localidad', p -> 'localidad'),
    'datos', v_datos,
    'resultado', privado.calcular_diagnostico(v_respuestas, v_calculadora)
  );
end $$;

insert into public.contenidos (actividad, clave, valor) values
('decidir', 'propio', $json${
  "titulo": "¿Y en tu negocio?",
  "preguntas": [
    {"id": "ganancia", "texto": "¿Sabés qué producto o servicio te deja más ganancia en el mes?", "corto": "qué producto te deja más ganancia"},
    {"id": "costo", "texto": "¿Revisaste en los últimos 3 meses el costo de lo que más vendés?", "corto": "cuánto te cuesta hoy lo que más vendés"},
    {"id": "parada", "texto": "¿Sabés cuánta plata tenés en mercadería o insumos que casi no salen?", "corto": "cuánta plata tenés parada en mercadería"}
  ]
}$json$);

create or replace function public.contenido_publico(p_actividad text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(clave, valor), '{}')
  from public.contenidos
  where actividad = p_actividad
    and clave in ('preguntas', 'opciones', 'calculadora', 'rubros', 'empleados', 'localidades', 'textos',
                  'negocio', 'aspectos', 'roles', 'busqueda', 'productos', 'propio')
$$;

-- Menú del mediodía: cuánto dejan los adicionales (6 de cada 10 de 300).
update public.contenidos set updated_at = now(), valor = (
  select jsonb_agg(case when x ->> 'id' = 'menu' then x || jsonb_build_object(
      'dato', '6 de cada 10 que lo piden suman bebida o postre: 180 adicionales en el mes, unos $160.000 más de ganancia.',
      'arrastra', 160000) else x end order by i)
  from jsonb_array_elements(valor) with ordinality t(x, i))
where actividad = 'decidir' and clave = 'productos';

update public.contenidos set updated_at = now(), valor = (
  select jsonb_agg(case x ->> 'id'
      when 'bienvenida' then jsonb_set(x, '{decir,3}', '"B: Para probarlo, por un rato el bar es de ustedes. Quien vino al curso anterior lo conoció como cliente."')
      when 'productos2' then jsonb_set(x, '{decir}', (x -> 'decir') || jsonb_build_array(
        'B: Si preguntan qué sacábamos de la carta: ningún plato ni bebida por ahora. La hamburguesa tiene el precio atrasado, el trago no se ve, y el vino de alta gama hay que venderlo y no volver a comprar.'))
      when 'negocio' then x || jsonb_build_object('vista', 'negocio', 'decir', jsonb_build_array(
        'A: Ahora cambien el bar por su negocio. Esto es lo que acaban de contestar.',
        'A: El {no_ganancia} no sabe qué producto le deja más ganancia.',
        'A: El {no_costo} no revisó en tres meses el costo de lo que más vende, y el {no_parada} no sabe cuánta plata tiene parada.',
        'A: Hoy lo vieron ordenado en una pantalla. Llegar a verlo así, todos los meses, es la parte difícil.'),
        'hacer', jsonb_build_array('Son números de toda la sala: no señalar a nadie', 'Dejar las preguntas en el aire: no explicar cómo armar un tablero', 'Dar un par de minutos para que cada uno lo piense'))
      else x end order by i)
  from jsonb_array_elements(valor) with ordinality t(x, i))
where actividad = 'decidir' and clave = 'guion';

update public.contenidos set updated_at = now(), valor = (
  select jsonb_agg(case x ->> 'id'
      when 'responder' then jsonb_set(x, '{decir}', jsonb_insert(x -> 'decir', '{1}', '"B: Cuando terminen de mirar el mapa, vuelvan a la pestaña del navegador: el formulario los espera donde lo dejaron."', true))
      when 'tema1' then jsonb_set(x, '{hacer}', (x -> 'hacer') || '["Si el primero es \"Te buscan y no te encuentran\", ya se habló en \"¿Te encuentran?\": marcarlo como visto y pasar al siguiente"]')
      else x end order by i)
  from jsonb_array_elements(valor) with ordinality t(x, i))
where actividad = 'diagnostico' and clave = 'guion';
