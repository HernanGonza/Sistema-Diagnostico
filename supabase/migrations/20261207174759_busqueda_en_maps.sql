-- Diagnóstico: antes del test, cada uno se busca en Google Maps y cuenta lo que ve. No cambia el índice.
-- En el servidor es opcional, para que los envíos sin este dato sigan entrando.

insert into public.contenidos (actividad, clave, valor) values
('diagnostico', 'busqueda', $json${
  "titulo": "¿Te encuentran?",
  "instruccion": "Antes de las preguntas, buscate como lo haría un cliente que no te conoce: por lo que vendés, no por el nombre de tu negocio.",
  "pregunta_rubro": "Cuando buscaste por lo que vendés, ¿apareciste?",
  "rubro": [{"valor": "si", "nombre": "Sí, entre los primeros"}, {"valor": "abajo", "nombre": "Sí, pero más abajo"}, {"valor": "no", "nombre": "No aparecí"}],
  "pregunta_nombre": "Ahora buscá el nombre de tu negocio. ¿Está en el mapa?",
  "pregunta_faltan": "Mirá tu ficha. ¿Qué falta o está desactualizado?",
  "faltan": [{"id": "horarios", "nombre": "Horarios"}, {"id": "fotos", "nombre": "Fotos"}, {"id": "telefono", "nombre": "Teléfono o WhatsApp"}, {"id": "ubicacion", "nombre": "Dirección o ubicación"}, {"id": "resenas", "nombre": "Reseñas"}, {"id": "respuestas", "nombre": "Respuestas a las reseñas"}]
}$json$::jsonb);

update public.contenidos set updated_at = now(),
  valor = jsonb_set(valor, '{bienvenida}', to_jsonb(replace(valor ->> 'bienvenida', 'En 4 minutos', 'En 6 minutos')))
where actividad = 'diagnostico' and clave = 'textos';

create or replace function public.contenido_publico(p_actividad text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(clave, valor), '{}')
  from public.contenidos
  where actividad = p_actividad
    and clave in ('preguntas', 'opciones', 'calculadora', 'rubros', 'empleados', 'localidades', 'textos',
                  'negocio', 'aspectos', 'roles', 'busqueda')
$$;

create function privado.validar_busqueda(b jsonb) returns jsonb
language plpgsql immutable set search_path = '' as $$
declare
  v_faltan jsonb := '[]';
begin
  if jsonb_typeof(b) is distinct from 'object'
     or coalesce(b ->> 'rubro', '') not in ('si', 'abajo', 'no')
     or coalesce(b ->> 'nombre', '') not in ('si', 'no') then
    perform privado.error('Completá la búsqueda en el mapa.', 'busqueda');
  end if;
  -- Sin ficha no hay nada que revisar.
  if b ->> 'nombre' = 'si' and jsonb_typeof(b -> 'faltan') = 'array' then
    select coalesce(jsonb_agg(distinct x), '[]') into v_faltan
    from jsonb_array_elements_text(b -> 'faltan') x
    where x in ('horarios', 'fotos', 'telefono', 'ubicacion', 'resenas', 'respuestas');
  end if;
  return jsonb_build_object('rubro', b ->> 'rubro', 'nombre', b ->> 'nombre', 'faltan', v_faltan);
end $$;

create or replace function privado.procesar_diagnostico(datos jsonb) returns jsonb
language plpgsql stable set search_path = '' as $$
declare
  p jsonb;
  v_respuestas jsonb;
  v_calculadora jsonb;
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
  v_datos := jsonb_build_object('respuestas', v_respuestas, 'calculadora', v_calculadora);
  if datos ? 'busqueda' then
    v_datos := v_datos || jsonb_build_object('busqueda', privado.validar_busqueda(datos -> 'busqueda'));
  end if;

  return jsonb_build_object(
    'participante', p,
    'segmentos', jsonb_build_object('rubro', p -> 'rubro', 'empleados', p -> 'empleados', 'localidad', p -> 'localidad'),
    'datos', v_datos,
    'resultado', privado.calcular_diagnostico(v_respuestas, v_calculadora)
  );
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
  end case;
end $$;

-- Resumen de la sala, con los mismos filtros y el mismo mínimo de 3 respuestas.
create function privado.estadisticas_busqueda(p_evento uuid, p_filtros jsonb) returns jsonb
language sql stable set search_path = '' as $$
with f as (
  select datos -> 'busqueda' as b from public.respuestas
  where evento_id = p_evento and datos ? 'busqueda'
    and (p_filtros ->> 'rubro' is null or segmentos ->> 'rubro' = p_filtros ->> 'rubro')
    and (p_filtros ->> 'empleados' is null or segmentos ->> 'empleados' = p_filtros ->> 'empleados')
    and (p_filtros ->> 'localidad' is null or segmentos ->> 'localidad' = p_filtros ->> 'localidad')
)
select case when count(*) < 3 then null else jsonb_build_object(
  'total', count(*),
  'rubro', jsonb_build_object(
    'si', count(*) filter (where b ->> 'rubro' = 'si'),
    'abajo', count(*) filter (where b ->> 'rubro' = 'abajo'),
    'no', count(*) filter (where b ->> 'rubro' = 'no')),
  'con_ficha', count(*) filter (where b ->> 'nombre' = 'si'),
  'incompletas', count(*) filter (where b ->> 'nombre' = 'si' and jsonb_array_length(b -> 'faltan') > 0),
  'faltan', (select coalesce(jsonb_object_agg(x, n), '{}') from (
      select x, count(*) as n from f cross join lateral jsonb_array_elements_text(f.b -> 'faltan') x group by x) t)
) end
from f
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
    else return null;
  end case;
end $$;

-- Guion: la búsqueda se hace al responder y se comenta después del panorama. El total no cambia.
update public.contenidos set updated_at = now(), valor = (
  select jsonb_agg(nuevo order by i, sub) from (
    select i, 0 as sub, case b ->> 'id'
        when 'responder' then b || jsonb_build_object('titulo', 'Cada uno se busca y responde', 'minutos', 15,
          'decir', jsonb_build_array(
            'B: Saquen el celular y apunten la cámara al código. Son unos 6 minutos.',
            'B: Lo primero es buscarse en el mapa como lo haría un cliente que no los conoce: por lo que venden, no por el nombre. Después vuelven a esta pantalla.',
            'B: Respondan con lo que ven y con lo que pasa hoy, no con lo que quisieran. Acá nadie aprueba ni desaprueba.',
            'B: En las cuentas del final alcanza con un número aproximado.',
            'A: Ya respondieron {respuestas}. Mientras terminan, piensen cuál es la tarea del negocio que más tiempo les come.'),
          'hacer', (b -> 'hacer') || jsonb_build_array('Ayudar a volver al formulario a quien se quede en el mapa'))
        when 'frentes' then b || '{"minutos": 8}'
        when 'tema1' then b || '{"minutos": 12}'
        when 'tema2' then b || '{"minutos": 15}'
        else b end as nuevo
    from jsonb_array_elements(valor) with ordinality t(b, i)
    union all
    select i, 1, $json${"id":"busqueda","titulo":"¿Te encuentran?","minutos":7,"quien":"A","vista":"busqueda","opcional":false,
      "decir":["A: Recién se buscaron como lo haría un cliente. El {no_aparecen} no apareció.","A: Quien no aparece no perdió contra la competencia: ni siquiera entró en la comparación.","A: De los que tienen ficha, el {incompletas} tiene algo incompleto o desactualizado. Lo que más falta: {falta_mas}.","A: ¿Alguien se sorprendió con lo que vio?"],
      "hacer":["Escuchar dos o tres experiencias","No buscar negocios de la sala en la pantalla sin permiso","Dejar la idea: estar en el mapa es el comienzo, mantenerlo al día es trabajo"]}$json$::jsonb
    from jsonb_array_elements(valor) with ordinality t(b, i) where b ->> 'id' = 'panorama'
  ) x)
where actividad = 'diagnostico' and clave = 'guion';
