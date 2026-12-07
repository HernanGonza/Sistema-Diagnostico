-- Segunda actividad: estudio de satisfacción. La sala responde como clientes de un bar ficticio, con un rol asignado.

alter table public.eventos drop constraint eventos_actividad_check;
alter table public.eventos add constraint eventos_actividad_check check (actividad in ('diagnostico', 'satisfaccion'));

-- Rol que le tocó a cada participante (solo actividades con grupos).
alter table public.participantes add column grupo text;

create function privado.contacto_satisfaccion(p jsonb) returns jsonb
language plpgsql stable set search_path = '' as $$
begin
  if jsonb_typeof(p) is distinct from 'object' then perform privado.error('Faltan tus datos.'); end if;
  if p -> 'consentimiento' is distinct from 'true'::jsonb then
    perform privado.error('Necesitamos tu consentimiento para continuar.', 'consentimiento');
  end if;
  return jsonb_build_object(
    'nombre', privado.texto(p, 'nombre', 80),
    'negocio', privado.texto(p, 'negocio', 80),
    'whatsapp', privado.normalizar_whatsapp(privado.texto(p, 'whatsapp', 30))
  );
end $$;

-- Guarda el contacto y devuelve el rol: al que menos gente tiene, así se reparten solos.
create function public.ingresar_sala(p_slug text, p_envio_id uuid, p_participante jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_evento public.eventos;
  p jsonb;
  v_grupo text;
  v_id uuid;
begin
  if p_envio_id is null or p_participante is null or pg_column_size(p_participante) > 4000 then
    perform privado.error('Envío no válido.');
  end if;
  select * into v_evento from public.eventos where slug = p_slug and actividad = 'satisfaccion';
  if v_evento.id is null then perform privado.error('Este evento no existe.'); end if;

  -- De a uno por evento: dos que entran juntos no reciben el mismo cupo.
  perform pg_advisory_xact_lock(hashtextextended(v_evento.id::text, 2));

  select grupo into v_grupo from public.participantes where evento_id = v_evento.id and envio_id = p_envio_id;
  if v_grupo is not null and exists (select 1 from public.respuestas where evento_id = v_evento.id and envio_id = p_envio_id) then
    return v_grupo;
  end if;
  if not v_evento.abierto then perform privado.error('Este evento ya no recibe respuestas.'); end if;
  p := privado.contacto_satisfaccion(p_participante);
  if v_grupo is null then
    if (select count(*) from public.participantes
        where evento_id = v_evento.id and created_at > now() - interval '1 minute') >= 150 then
      perform privado.error('Hay muchos envíos a la vez. Probá de nuevo en un minuto.');
    end if;
    -- Quien vuelve a entrar con el mismo WhatsApp conserva su rol.
    select grupo into v_grupo from public.participantes
    where evento_id = v_evento.id and whatsapp = p ->> 'whatsapp' and grupo is not null
    order by created_at desc limit 1;
  end if;
  if v_grupo is null then
    select r.valor ->> 'id' into v_grupo
    from public.contenidos c
    cross join lateral jsonb_array_elements(c.valor) with ordinality r(valor, orden)
    where c.actividad = 'satisfaccion' and c.clave = 'roles'
    order by (
      -- Cuentan los que respondieron y los que están respondiendo; los abandonos se liberan a los 15 minutos.
      select count(*) from public.participantes pa
      where pa.evento_id = v_evento.id and pa.grupo = r.valor ->> 'id'
        and (pa.created_at > now() - interval '15 minutes'
             or exists (select 1 from public.respuestas x where x.participante_id = pa.id))
    ), r.orden
    limit 1;
  end if;

  v_id := privado.guardar_participante(v_evento.id, p_envio_id, p);
  update public.participantes set grupo = v_grupo where id = v_id;
  return v_grupo;
end $$;
revoke execute on function public.ingresar_sala(text, uuid, jsonb) from public;
grant execute on function public.ingresar_sala(text, uuid, jsonb) to anon, authenticated;

create function privado.procesar_satisfaccion(datos jsonb) returns jsonb
language plpgsql stable set search_path = '' as $$
declare
  a record;
  v_notas jsonb := '{}';
  v_nota numeric;
  v_recomienda numeric;
begin
  if jsonb_typeof(datos -> 'notas') is distinct from 'object' then
    perform privado.error('Faltan datos. Volvé a completar la encuesta.');
  end if;
  for a in select x ->> 'id' as id from public.contenidos c, jsonb_array_elements(c.valor) x
           where c.actividad = 'satisfaccion' and c.clave = 'aspectos'
  loop
    v_nota := privado.numero(datos -> 'notas', a.id, 5);
    if v_nota < 1 or v_nota <> trunc(v_nota) then perform privado.error('Elegí un valor del 1 al 5.', a.id); end if;
    v_notas := v_notas || jsonb_build_object(a.id, v_nota);
  end loop;
  v_recomienda := privado.numero(datos, 'recomienda', 10);
  if v_recomienda <> trunc(v_recomienda) then perform privado.error('Elegí un valor del 0 al 10.', 'recomienda'); end if;

  return jsonb_build_object(
    'participante', privado.contacto_satisfaccion(datos -> 'participante'),
    'segmentos', '{}'::jsonb,
    'datos', jsonb_build_object('notas', v_notas, 'recomienda', v_recomienda,
                                'comentario', privado.texto(datos, 'comentario', 200, false)),
    'resultado', jsonb_build_object('satisfaccion', (select round(avg(value::numeric), 2) from jsonb_each_text(v_notas)))
  );
end $$;

create or replace function public.contenido_publico(p_actividad text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(clave, valor), '{}')
  from public.contenidos
  where actividad = p_actividad
    and clave in ('preguntas', 'opciones', 'calculadora', 'rubros', 'empleados', 'localidades', 'textos',
                  'negocio', 'aspectos', 'roles')
$$;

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
    when 'diagnostico' then return privado.informe_diagnostico(r);
    -- Cierre sin datos personales: la pantalla de la sala es el resultado.
    when 'satisfaccion' then return jsonb_build_object(
      'actividad', 'satisfaccion',
      'cierre', (select valor -> 'cierre' from public.contenidos where actividad = 'satisfaccion' and clave = 'textos'));
  end case;
end $$;

-- NPS: promotores (9 y 10) menos detractores (0 a 6), en puntos porcentuales.
create function privado.nps(recomienda numeric[]) returns jsonb
language sql immutable set search_path = '' as $$
  select jsonb_build_object(
    'promotores', count(*) filter (where v >= 9),
    'pasivos', count(*) filter (where v between 7 and 8),
    'detractores', count(*) filter (where v <= 6),
    'valor', round(100.0 * (count(*) filter (where v >= 9) - count(*) filter (where v <= 6)) / nullif(count(*), 0)))
  from unnest(recomienda) v
$$;

create function privado.estadisticas_satisfaccion(p_evento uuid, p_filtros jsonb) returns jsonb
language sql stable set search_path = '' as $$
with todas as (
  select id, created_at, segmentos ->> 'rol' as rol, datos, (resultado ->> 'satisfaccion')::numeric as sat
  from public.respuestas where evento_id = p_evento
),
f as (select * from todas where p_filtros ->> 'rol' is null or rol = p_filtros ->> 'rol'),
notas as (
  select f.rol, n.key as aspecto, n.value::numeric as v
  from f cross join lateral jsonb_each_text(f.datos -> 'notas') n
),
por_aspecto as (
  select aspecto, jsonb_build_object(
    'promedio', round(avg(v), 1),
    'bajo', count(*) filter (where v <= 2),
    'medio', count(*) filter (where v = 3),
    'alto', count(*) filter (where v >= 4)) as j
  from notas group by aspecto
),
-- Un grupo con menos de 3 respuestas no muestra datos.
por_rol as (
  select rol, case when count(*) < 3 then jsonb_build_object('rol', rol, 'oculto', true)
    else jsonb_build_object('rol', rol, 'n', count(*), 'satisfaccion', round(avg(sat), 1),
      'nps', privado.nps(array_agg((datos ->> 'recomienda')::numeric)),
      'aspectos', (select jsonb_object_agg(aspecto, prom) from (
          select aspecto, round(avg(v), 1) as prom from notas where notas.rol = f.rol group by aspecto) t))
    end as j
  from f group by rol
),
base as (select jsonb_build_object(
  'total', (select count(*) from f),
  'total_sala', (select count(*) from todas),
  'suficiente', (select count(*) >= 3 from f),
  'grupos', coalesce((select jsonb_object_agg(rol, n) from (select rol, count(*) as n from todas group by rol) t), '{}'),
  'opciones', jsonb_build_object('rol', coalesce((select jsonb_agg(jsonb_build_object('valor', rol)) from (select distinct rol from todas) t), '[]'))
) as j)
select case when not (j ->> 'suficiente')::boolean then j else j || jsonb_build_object(
  'satisfaccion', (select round(avg(sat), 1) from f),
  'conformes', (select round(100.0 * count(*) filter (where v >= 4) / nullif(count(*), 0)) from notas),
  'nps', (select privado.nps(array_agg((datos ->> 'recomienda')::numeric)) from f),
  'aspectos', (select jsonb_object_agg(aspecto, por_aspecto.j) from por_aspecto),
  'por_rol', (select jsonb_agg(por_rol.j order by rol) from por_rol),
  -- Sin nombres: solo el texto y el rol.
  'comentarios', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'texto', datos ->> 'comentario', 'rol', rol) order by created_at desc)
                           from (select * from f where datos ->> 'comentario' is not null order by created_at desc limit 60) c), '[]')
) end
from base
$$;

create or replace function public.estadisticas_evento(p_evento_id uuid, p_filtros jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_actividad text;
begin
  if not public.es_admin() then
    raise exception using errcode = 'insufficient_privilege', message = 'Solo administradores.';
  end if;
  select actividad into v_actividad from public.eventos where id = p_evento_id;
  case v_actividad
    when 'diagnostico' then return privado.estadisticas_diagnostico(p_evento_id, coalesce(p_filtros, '{}'));
    when 'satisfaccion' then return privado.estadisticas_satisfaccion(p_evento_id, coalesce(p_filtros, '{}'));
    else return null;
  end case;
end $$;

-- ---------- Contenidos (editables desde el panel) ----------
insert into public.contenidos (actividad, clave, valor) values
('satisfaccion', 'negocio', '{"nombre": "Bar La Pausa"}'),
('satisfaccion', 'textos', '{
  "bienvenida": "Por unos minutos vas a ser cliente de un bar. Te vamos a contar cómo fue tu visita y vos respondés como lo haría ese cliente.",
  "consentimiento": "Acepto que Tacuara guarde mis datos y respuestas para contactarme. Mis datos no se comparten con terceros.",
  "recomendar": "Del 0 al 10, ¿qué tan probable es que recomiendes este bar a un amigo?",
  "comentario": "Si pudieras decirle algo al dueño, ¿qué le dirías?",
  "cierre": "¿Y tus clientes? ¿Qué contestarían hoy?"
}'),
('satisfaccion', 'roles', '[
  {"id": "satisfecho", "nombre": "Cliente satisfecho", "historia": "Fuiste un viernes a la tarde con dos amigos. La mesa estaba limpia, te recomendaron la picada de la casa y estuvo muy buena. La pasaste bien y te quedaste más de lo pensado. El único detalle: la cuenta tardó en llegar."},
  {"id": "neutral", "nombre": "Cliente neutral", "historia": "Fuiste a almorzar un día de semana. La comida estuvo correcta, sin nada especial. Tardó más de lo que esperabas y el precio te pareció algo alto para lo que era. Nadie pasó a preguntar si estaba todo bien."},
  {"id": "insatisfecho", "nombre": "Cliente insatisfecho", "historia": "Fuiste un sábado a la noche. Esperaste 40 minutos, te trajeron mal el pedido y nadie se disculpó. La música estaba tan fuerte que no podías conversar y, al pagar, no aceptaban billetera virtual."}
]'),
('satisfaccion', 'aspectos', '[
  {"id": "atencion", "nombre": "Atención", "texto": "¿Cómo fue la atención del personal?"},
  {"id": "espera", "nombre": "Tiempo de espera", "texto": "¿Qué te pareció el tiempo de espera?"},
  {"id": "calidad", "nombre": "Comida y bebida", "texto": "¿Qué te pareció la calidad de la comida y la bebida?"},
  {"id": "precio", "nombre": "Precio", "texto": "¿Cómo fue el precio en relación con lo que recibiste?"},
  {"id": "ambiente", "nombre": "Ambiente", "texto": "¿Qué tan cómodo te sentiste en el lugar?"},
  {"id": "pago", "nombre": "Formas de pago", "texto": "¿Qué tan fácil fue pagar?"}
]'),
('satisfaccion', 'accion.atencion', '{"idea": "La atención es lo que más se recuerda y lo que más se cuenta.", "pregunta": "¿Cuándo dejaron de volver a un lugar por cómo los atendieron?", "acciones": ["Definir cómo se recibe, se acompaña y se despide a cada cliente", "Pasar por la mesa a preguntar antes de que haya una queja", "Acordar qué hacer ante un error: disculparse y compensar en el momento"]}'),
('satisfaccion', 'accion.espera', '{"idea": "La espera sin información se siente el doble de larga.", "pregunta": "¿Cuánto esperan antes de empezar a molestarse?", "acciones": ["Avisar la demora estimada al tomar el pedido", "Medir los tiempos en las horas de más gente y reforzarlas", "Preparar por adelantado lo que más se pide"]}'),
('satisfaccion', 'accion.calidad', '{"idea": "La calidad tiene que ser la misma un martes que un sábado.", "pregunta": "¿Les pasó que un plato favorito saliera distinto?", "acciones": ["Escribir las recetas y porciones de lo más vendido", "Revisar el pedido antes de que salga a la mesa", "Registrar qué vuelve o se devuelve, y por qué"]}'),
('satisfaccion', 'accion.precio', '{"idea": "Caro es cuando lo que se recibe no justifica lo que se paga.", "pregunta": "¿Qué los hace sentir que pagaron bien por algo?", "acciones": ["Precios visibles, sin sorpresas al momento de pagar", "Armar combos u opciones para distintos presupuestos", "Sumar valor que cueste poco: presentación, un detalle, rapidez"]}'),
('satisfaccion', 'accion.ambiente', '{"idea": "El ambiente decide cuánto se queda el cliente y cuánto consume.", "pregunta": "¿Qué los hace irse antes de un lugar?", "acciones": ["Ajustar el volumen según el horario y el público", "Revisar limpieza de mesas y baños con una frecuencia fija", "Cuidar luz, temperatura y comodidad de los asientos"]}'),
('satisfaccion', 'accion.pago', '{"idea": "El pago es el último recuerdo: si falla, tapa todo lo bueno.", "pregunta": "¿Alguien se quedó sin poder pagar como quería?", "acciones": ["Aceptar billeteras virtuales, QR y tarjeta", "Mostrar en la entrada las formas de pago", "Llevar la cuenta apenas se pide, o permitir pagar desde la mesa"]}');

insert into public.eventos (slug, actividad, nombre, es_prueba)
values ('prueba-clientes', 'satisfaccion', 'Prueba: conocer al cliente', true)
on conflict (slug) do nothing;
