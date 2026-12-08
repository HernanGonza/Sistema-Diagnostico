-- Detalle sí / más o menos / no por rubro, distribución de puntajes del negocio propio y cruce con diagnósticos.
do $$
declare
  d text := pg_get_functiondef('privado.extra_reporte(public.eventos)'::regprocedure);
  procedure_ok boolean;
  cambios text[][] := array[
    array[$a$case when (r.datos -> 'respuestas' ->> k)::int = 2 then 'si' else 'no' end$a$,
          $b$case (r.datos -> 'respuestas' ->> k)::int when 2 then 'si' when 1 then 'medio' else 'no' end$b$],
    array[$a$(select jsonb_object_agg(c.k, c.si) from conteos c where c.grupo = a.grupo)$a$,
          $b$(select jsonb_object_agg(c.k, jsonb_build_object('si', c.si, 'medio', c.medio, 'no', c.no)) from conteos c where c.grupo = a.grupo)$b$],
    array[$a$select distinct on (p.whatsapp) r.resultado as x$a$,
          $b$select distinct on (p.whatsapp) r.resultado as x, r.datos as d$b$],
    array[$a$'costo', sum((x ->> 'costo_total')::numeric))) else '{}'::jsonb end
    into v from previos;$a$,
          $b$'costo', sum((x ->> 'costo_total')::numeric),
        'practicas', (select jsonb_object_agg(k, si) from (
            select k, count(*) filter (where (pr.d -> 'respuestas' ->> k)::int = 2) as si
            from previos pr cross join lateral jsonb_object_keys(pr.d -> 'respuestas') k group by k) t))) else '{}'::jsonb end
    into v from previos;$b$],
    array[$a$  if nullif(trim(p_evento.localidad), '') is not null then$a$,
          $b$  if p_evento.actividad <> 'diagnostico' then
    -- Cuántos negocios hay en cada puntaje de 0 a 6 en las preguntas propias.
    with f as (
      select (select sum(case t.value when 'si' then 2 when 'medio' then 1 else 0 end)
              from jsonb_each_text(r.resultado -> 'propio') t where t.key <> 'puntos') as puntos
      from public.respuestas r where r.evento_id = p_evento.id and r.resultado ? 'propio'
    )
    select v || case when count(*) >= 3 then jsonb_build_object('distribucion',
        (select jsonb_agg((select count(*) from f where f.puntos = n) order by n) from generate_series(0, 6) n))
      else '{}'::jsonb end
    into v from f;

    -- El último diagnóstico de cada negocio de la localidad, participe o no en esta jornada.
    if nullif(trim(p_evento.localidad), '') is not null then
      with ultimos as (
        select distinct on (p.whatsapp) r.resultado as x, r.datos as d
        from public.eventos e
        join public.participantes p on p.evento_id = e.id
        join public.respuestas r on r.participante_id = p.id
        where e.actividad = 'diagnostico' and lower(trim(e.localidad)) = lower(trim(p_evento.localidad))
          and (p_evento.es_prueba or not e.es_prueba)
        order by p.whatsapp, r.created_at desc
      )
      select v || case when count(*) >= 3 then jsonb_build_object('diagnostico_localidad', jsonb_build_object(
          'n', count(*), 'indice', round(avg((x ->> 'indice')::numeric)),
          'costo', sum((x ->> 'costo_total')::numeric),
          'practicas', (select jsonb_object_agg(k, si) from (
              select k, count(*) filter (where (u.d -> 'respuestas' ->> k)::int = 2) as si
              from ultimos u cross join lateral jsonb_object_keys(u.d -> 'respuestas') k group by k) t)))
        else '{}'::jsonb end
      into v from ultimos;
    end if;
  end if;

  if nullif(trim(p_evento.localidad), '') is not null then$b$]
  ];
  i int;
begin
  for i in 1 .. array_length(cambios, 1) loop
    if position(cambios[i][1] in d) = 0 then raise exception 'No se encontró el punto % a modificar', i; end if;
    d := replace(d, cambios[i][1], cambios[i][2]);
  end loop;
  execute d;
end $$;

update public.contenidos set valor = jsonb_set(valor, '{lecturas}', valor -> 'lecturas' || jsonb_build_object(
  'mapa', 'En verde, lo que ya está instalado en cada rubro; en naranja, donde más falta. Sirve para decidir con quiénes empezar cada actividad.'))
where actividad = 'diagnostico' and clave = 'reporte';

update public.contenidos set valor = jsonb_set(valor, '{lecturas}', valor -> 'lecturas' || jsonb_build_object(
  'indice', 'El índice resume las tres preguntas sobre el negocio propio: 100 significa que las tres están resueltas. El grupo promedió {indice_propio}.',
  'mapa', 'En verde, lo que ya está instalado en cada rubro; en naranja, donde más falta.',
  'digital', 'Estos datos vienen del diagnóstico digital y muestran el punto de partida de los negocios de la localidad.'))
where actividad in ('satisfaccion', 'decidir') and clave = 'reporte';
