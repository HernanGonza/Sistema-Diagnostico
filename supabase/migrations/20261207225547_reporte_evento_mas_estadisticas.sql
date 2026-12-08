-- Más estadísticas para el reporte. Todo agregado; ningún grupo de menos de 3 muestra promedios.
create function privado.extra_reporte(p_evento public.eventos) returns jsonb
language plpgsql stable set search_path = '' as $$
declare
  v jsonb := '{}';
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
      -- Un punto por negocio, sin ningún dato que lo identifique, en orden aleatorio y con el costo redondeado.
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

  if p_evento.actividad = 'decidir' then
    select case when count(*) >= 3 then jsonb_build_object('cambios', (
        select jsonb_agg((select count(*) from public.respuestas r
                          where r.evento_id = p_evento.id and r.datos ? 'r2' and (r.resultado ->> 'cambios')::int = k) order by k)
        from generate_series(0, 5) k)) else '{}'::jsonb end
      into v
    from public.respuestas where evento_id = p_evento.id and datos ? 'r2';
  end if;

  -- El recorrido en la localidad: jornadas realizadas y personas alcanzadas.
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

do $$
declare d text := pg_get_functiondef('public.reporte_evento(uuid)'::regprocedure);
begin
  if position('''comparacion'', v_comparacion' in d) = 0 then raise exception 'No se encontró el punto a modificar'; end if;
  execute replace(d, '''comparacion'', v_comparacion', '''comparacion'', v_comparacion,
    ''extra'', privado.extra_reporte(e)');
end $$;

-- Textos de las secciones nuevas.
update public.contenidos set valor = jsonb_set(valor, '{lecturas}', valor -> 'lecturas' || case actividad
  when 'diagnostico' then jsonb_build_object(
    'perfil', 'Participaron negocios de distintos rubros y tamaños; el rubro con más presencia fue {rubro_principal}. En conjunto representan al menos {puestos} puestos de trabajo.',
    'practicas', 'La práctica más extendida es “{practica_mas}”. La menos extendida es “{practica_menos}”.',
    'rubros', 'Cada rubro tiene su punto fuerte y su punto flojo. En naranja, el frente con menor puntaje de cada uno.',
    'dispersion', 'Cada punto es un negocio, sin identificar: hacia la derecha, mayor índice; hacia arriba, mayor costo mensual estimado.',
    'recorrido', 'En {localidad} ya participaron {personas_localidad} personas en {eventos_localidad} jornadas.')
  else jsonb_build_object('recorrido', 'En {localidad} ya participaron {personas_localidad} personas en {eventos_localidad} jornadas.')
  end)
where clave = 'reporte';

update public.contenidos set valor = jsonb_set(valor, '{lecturas,recomendacion}', to_jsonb('El {promotores} recomendaría el bar con entusiasmo y el {detractores} no lo recomendaría. La diferencia entre ambos es el NPS: {nps}.'::text))
where actividad = 'satisfaccion' and clave = 'reporte';
