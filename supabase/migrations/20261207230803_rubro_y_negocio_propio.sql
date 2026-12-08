-- Rubro en Conocer al cliente y Decidir con datos, y preguntas sobre el negocio propio en Conocer al cliente.
-- Todo es opcional en la base: la versión publicada del formulario sigue funcionando.
create or replace function privado.contacto_satisfaccion(p jsonb) returns jsonb
language plpgsql stable set search_path = '' as $$
declare
  v_email text;
  v_rubro text;
begin
  if jsonb_typeof(p) is distinct from 'object' then perform privado.error('Faltan tus datos.'); end if;
  if p -> 'consentimiento' is distinct from 'true'::jsonb then
    perform privado.error('Necesitamos tu consentimiento para continuar.', 'consentimiento');
  end if;
  v_email := lower(privado.texto(p, 'email', 120));
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then perform privado.error('Revisá el email.', 'email'); end if;
  v_rubro := privado.texto(p, 'rubro', 60, false);
  if v_rubro is not null and not exists (select 1 from public.contenidos c, jsonb_array_elements(c.valor) o
      where c.actividad = 'diagnostico' and c.clave = 'rubros' and o ->> 'valor' = v_rubro) then
    perform privado.error('Elegí un rubro de la lista.', 'rubro');
  end if;
  return jsonb_build_object(
    'nombre', privado.texto(p, 'nombre', 80),
    'negocio', privado.texto(p, 'negocio', 80),
    'rubro', v_rubro,
    'whatsapp', privado.normalizar_whatsapp(privado.texto(p, 'whatsapp', 30)),
    'email', v_email
  );
end $$;

create function privado.propio_satisfaccion(p jsonb) returns jsonb
language plpgsql immutable set search_path = '' as $$
declare k text;
begin
  foreach k in array array['preguntan', 'resenas', 'cambios'] loop
    if coalesce(p ->> k, '') not in ('si', 'medio', 'no') then
      perform privado.error('Contestá las tres preguntas sobre tu negocio.', k);
    end if;
  end loop;
  return jsonb_build_object('preguntan', p -> 'preguntan', 'resenas', p -> 'resenas', 'cambios', p -> 'cambios');
end $$;

do $$
declare
  d text := pg_get_functiondef('privado.procesar_satisfaccion(jsonb)'::regprocedure);
  antes text := '''resultado'', jsonb_build_object(''satisfaccion'', (select round(avg(value::numeric), 2) from jsonb_each_text(v_notas)))';
begin
  if position(antes in d) = 0 then raise exception 'No se encontró el punto a modificar'; end if;
  execute replace(d, antes, antes || ' || case when datos ? ''propio'' then jsonb_build_object(''propio'', privado.propio_satisfaccion(datos -> ''propio'')) else ''{}''::jsonb end');
end $$;

-- Los rubros se editan en un solo lugar (diagnóstico) y se entregan a los tres formularios.
create or replace function public.contenido_publico(p_actividad text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(clave, valor), '{}')
  from public.contenidos
  where (actividad = p_actividad
         and clave in ('preguntas', 'opciones', 'calculadora', 'rubros', 'empleados', 'localidades', 'textos',
                       'negocio', 'aspectos', 'roles', 'busqueda', 'productos', 'propio'))
     or (actividad = 'diagnostico' and clave = 'rubros' and p_actividad in ('satisfaccion', 'decidir'))
$$;

insert into public.contenidos (actividad, clave, valor) values ('satisfaccion', 'propio', $json${
  "titulo": "¿Y en tu negocio?",
  "preguntas": [
    { "id": "preguntan", "texto": "¿Les preguntás a tus clientes qué opinan de tu negocio?", "corto": "preguntarles a tus clientes" },
    { "id": "resenas", "texto": "¿Leés y respondés las reseñas que te dejan en Google o en redes?", "corto": "responder reseñas" },
    { "id": "cambios", "texto": "¿Cambiaste algo en los últimos 6 meses por lo que te dijo un cliente?", "corto": "hacer cambios con lo que dicen" }
  ]
}$json$);

-- Datos del reporte, por rubro. "temas": cuántos de cada grupo contestaron que sí.
create or replace function privado.extra_reporte(p_evento public.eventos) returns jsonb
language plpgsql stable set search_path = '' as $$
declare
  v jsonb := '{}';
  v_x jsonb;
  v_n int;
begin
  select count(*) into v_n from public.respuestas where evento_id = p_evento.id;

  if p_evento.actividad = 'diagnostico' and v_n >= 3 then
    with f as (
      select segmentos as s, datos -> 'calculadora' as c, resultado as x
      from public.respuestas where evento_id = p_evento.id
    )
    select jsonb_build_object(
      'puestos', sum(case s ->> 'empleados' when '1' then 1 when '2-5' then 2 when '6-20' then 6 when '20+' then 21 else 1 end),
      'costo_mediano', round((percentile_cont(0.5) within group (order by (x ->> 'costo_total')::numeric))::numeric, -3),
      'horas_sala', sum((c ->> 'horas')::numeric),
      'consultas_sala', sum((c ->> 'consultas_perdidas')::numeric),
      'horas', jsonb_build_array(
        count(*) filter (where (c ->> 'horas')::numeric <= 5),
        count(*) filter (where (c ->> 'horas')::numeric > 5 and (c ->> 'horas')::numeric <= 10),
        count(*) filter (where (c ->> 'horas')::numeric > 10 and (c ->> 'horas')::numeric <= 20),
        count(*) filter (where (c ->> 'horas')::numeric > 20)),
      'puntos', case when count(*) >= 10 then
        jsonb_agg(jsonb_build_array((x ->> 'indice')::int, round((x ->> 'costo_total')::numeric, -4)) order by random())
        else '[]'::jsonb end)
    into v from f;

    v := v || jsonb_build_object('rubro_frentes', coalesce((
      select jsonb_agg(t.j order by t.n desc) from (
        select count(*) as n, jsonb_build_object('rubro', segmentos ->> 'rubro', 'n', count(*),
          'clientes', round(avg((resultado -> 'puntajes' ->> 'clientes')::numeric)),
          'operacion', round(avg((resultado -> 'puntajes' ->> 'operacion')::numeric)),
          'datos', round(avg((resultado -> 'puntajes' ->> 'datos')::numeric)),
          'personas', round(avg((resultado -> 'puntajes' ->> 'personas')::numeric))) as j
        from public.respuestas where evento_id = p_evento.id
        group by segmentos ->> 'rubro' having count(*) >= 3
      ) t), '[]'));
  end if;

  -- Situación por rubro. Los rubros con menos de 3 se juntan en "_resto", que solo aparece si llega a 3.
  with base as (
    select r.id,
           coalesce(r.segmentos ->> 'rubro', p.rubro) as rubro,
           r.resultado as x,
           r.datos as d,
           case when p_evento.actividad = 'diagnostico' then
             (select jsonb_object_agg(k, case when (r.datos -> 'respuestas' ->> k)::int = 2 then 'si' else 'no' end)
              from jsonb_object_keys(r.datos -> 'respuestas') k)
           else r.resultado -> 'propio' end as temas
    from public.respuestas r left join public.participantes p on p.id = r.participante_id
    where r.evento_id = p_evento.id
  ),
  con as (select * from base where temas is not null),
  grandes as (select rubro from con where rubro is not null group by rubro having count(*) >= 3),
  agrupado as (select case when rubro in (select rubro from grandes) then rubro else '_resto' end as grupo, * from con),
  conteos as (
    select grupo, k, count(*) filter (where temas ->> k = 'si') as si,
           count(*) filter (where temas ->> k = 'medio') as medio,
           count(*) filter (where temas ->> k = 'no') as no
    from agrupado cross join lateral jsonb_object_keys(temas) k
    where k <> 'puntos'
    group by grupo, k
  ),
  grupos as (
    select grupo, count(*) as n,
      jsonb_build_object('rubro', grupo, 'n', count(*),
        'temas', (select jsonb_object_agg(c.k, c.si) from conteos c where c.grupo = a.grupo))
      || case when p_evento.actividad = 'diagnostico' then jsonb_build_object(
        'indice', round(avg((x ->> 'indice')::numeric)),
        'costo', sum((x ->> 'costo_total')::numeric),
        'horas', round(avg((d -> 'calculadora' ->> 'horas')::numeric), 1),
        'no_aparecen', count(*) filter (where d -> 'busqueda' ->> 'rubro' = 'no'),
        'buscaron', count(*) filter (where d ? 'busqueda')) else '{}'::jsonb end as j
    from agrupado a group by grupo having count(*) >= 3
  )
  select jsonb_build_object(
    'por_rubro', coalesce((select jsonb_agg(j order by (grupo = '_resto'), n desc) from grupos), '[]'),
    'total_temas', (select count(*) from con),
    'temas', case when (select count(*) from con) >= 3 then
      (select jsonb_object_agg(k, jsonb_build_object('si', si, 'medio', medio, 'no', no))
       from (select k, sum(si) as si, sum(medio) as medio, sum(no) as no from conteos group by k) t) end)
  into v_x;
  v := v || v_x;

  -- Qué rubros participaron, sirva o no la respuesta.
  with r as (
    select rubro, count(*) as n from public.participantes where evento_id = p_evento.id group by rubro
  )
  select v || jsonb_build_object(
    'rubros', coalesce((select jsonb_agg(jsonb_build_object('rubro', rubro, 'n', n) order by n desc)
                        from r where rubro is not null and n >= 3), '[]'),
    'rubros_distintos', (select count(*) from r where rubro is not null))
  into v;

  -- De quienes participaron, cuántos ya tenían un diagnóstico hecho y cómo les había ido.
  if p_evento.actividad <> 'diagnostico' then
    with previos as (
      select distinct on (p.whatsapp) r.resultado as x
      from public.participantes yo
      join public.participantes p on p.whatsapp = yo.whatsapp
      join public.respuestas r on r.participante_id = p.id
      join public.eventos e on e.id = p.evento_id and e.actividad = 'diagnostico' and (p_evento.es_prueba or not e.es_prueba)
      where yo.evento_id = p_evento.id
      order by p.whatsapp, r.created_at desc
    )
    select v || case when count(*) >= 3 then jsonb_build_object('previo', jsonb_build_object(
        'n', count(*), 'indice', round(avg((x ->> 'indice')::numeric)),
        'costo', sum((x ->> 'costo_total')::numeric))) else '{}'::jsonb end
    into v from previos;
  end if;

  if nullif(trim(p_evento.localidad), '') is not null then
    with p as (
      select o.id as evento_id, o.nombre, o.actividad, o.fecha, o.created_at, x.whatsapp
      from public.eventos o join public.participantes x on x.evento_id = o.id
      where lower(trim(o.localidad)) = lower(trim(p_evento.localidad)) and (p_evento.es_prueba or not o.es_prueba)
    )
    select v || jsonb_build_object('recorrido', jsonb_build_object(
      'eventos', coalesce((select jsonb_agg(jsonb_build_object('nombre', nombre, 'actividad', actividad, 'fecha', fecha, 'participantes', n)
                                  order by fecha nulls last, creado)
                  from (select nombre, actividad, fecha, min(created_at) as creado, count(*) as n from p group by evento_id, nombre, actividad, fecha) t), '[]'),
      'personas', (select count(distinct whatsapp) from p),
      'repiten', (select count(*) from (select whatsapp from p group by whatsapp having count(distinct evento_id) > 1) t)))
    into v;
  end if;

  return v;
end $$;

revoke all on function privado.extra_reporte(public.eventos) from public, anon, authenticated;
