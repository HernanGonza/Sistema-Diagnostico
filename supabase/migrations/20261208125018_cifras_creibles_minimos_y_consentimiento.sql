-- 1. Totales sin valores extremos. En cada evento, horas, consultas y costos se recortan al percentil 95 y,
-- en salas chicas, al segundo valor más alto. Lo que ve cada participante y el panel de contactos no cambia.
create view privado.respuestas_recortadas as
with topes as (
  select evento_id,
    greatest(1, least(ceil(0.95 * count(*)), count(*) - 1))::int as k,
    array_agg((resultado ->> 'costo_tiempo')::numeric order by (resultado ->> 'costo_tiempo')::numeric) as tiempo,
    array_agg((resultado ->> 'costo_ventas')::numeric order by (resultado ->> 'costo_ventas')::numeric) as ventas,
    array_agg((datos -> 'calculadora' ->> 'horas')::numeric order by (datos -> 'calculadora' ->> 'horas')::numeric) as horas,
    array_agg((datos -> 'calculadora' ->> 'consultas_perdidas')::numeric order by (datos -> 'calculadora' ->> 'consultas_perdidas')::numeric) as consultas
  from public.respuestas where resultado ? 'costo_total'
  group by evento_id
)
select r.id, r.evento_id, r.participante_id, r.envio_id, r.token, r.segmentos,
  case when t.evento_id is null or not r.resultado ? 'costo_total' then r.datos
  else r.datos || jsonb_build_object('calculadora', (r.datos -> 'calculadora') || jsonb_build_object(
    'horas', least((r.datos -> 'calculadora' ->> 'horas')::numeric, t.horas[t.k]),
    'consultas_perdidas', least((r.datos -> 'calculadora' ->> 'consultas_perdidas')::numeric, t.consultas[t.k]))) end as datos,
  case when t.evento_id is null or not r.resultado ? 'costo_total' then r.resultado
  else r.resultado || jsonb_build_object(
    'costo_tiempo', least((r.resultado ->> 'costo_tiempo')::numeric, t.tiempo[t.k]),
    'costo_ventas', least((r.resultado ->> 'costo_ventas')::numeric, t.ventas[t.k]),
    'costo_total', round(least((r.resultado ->> 'costo_tiempo')::numeric, t.tiempo[t.k])
                       + least((r.resultado ->> 'costo_ventas')::numeric, t.ventas[t.k]), -3)) end as resultado,
  r.created_at
from public.respuestas r left join topes t on t.evento_id = r.evento_id;
revoke all on privado.respuestas_recortadas from public;

-- 2. Mínimo por grupo: 3 en el proyector, 5 en el reporte (reporte_evento lo fija para todo lo que llama,
-- solo durante esa consulta).
create function privado.minimo() returns int language sql stable set search_path = '' as
$$ select coalesce(nullif(current_setting('tacuara.minimo', true), ''), '3')::int $$;

do $$
declare
  f regprocedure;
  d text;
begin
  for f in
    select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where (n.nspname, p.proname) in (('privado', 'estadisticas_diagnostico'), ('privado', 'estadisticas_busqueda'),
      ('privado', 'estadisticas_satisfaccion'), ('privado', 'estadisticas_decidir'), ('privado', 'extra_reporte'),
      ('public', 'reporte_evento'))
  loop
    d := regexp_replace(pg_get_functiondef(f), '(<|>=) 3\y', '\1 privado.minimo()', 'g');
    if f::text ~ '(estadisticas_diagnostico|extra_reporte)' then
      d := replace(d, 'public.respuestas', 'privado.respuestas_recortadas');
    end if;
    if f::text ~ 'reporte_evento' then
      d := replace(d, 'if e.id is null then return null; end if;',
        'if e.id is null then return null; end if;' || E'\n  perform set_config(''tacuara.minimo'', ''5'', true);');
    end if;
    execute d;
  end loop;
end $$;

-- 3. Máximos creíbles en la calculadora.
do $$
begin
  execute replace(replace(pg_get_functiondef('privado.calcular_diagnostico(jsonb, jsonb)'::regprocedure),
    '''consultas_perdidas'', 500)', '''consultas_perdidas'', 150)'),
    '''ticket'', 10000000)', '''ticket'', 2000000)');
end $$;

update public.contenidos set updated_at = now(), valor = (
  select jsonb_agg(case c ->> 'id'
      when 'consultas_perdidas' then c || '{"maximo": 150}'
      when 'ticket' then c || '{"maximo": 2000000}'
      else c end order by o)
  from jsonb_array_elements(valor) with ordinality t(c, o))
where actividad = 'diagnostico' and clave = 'calculadora';

-- 4. El consentimiento avisa que los resultados generales pueden llegar a quien organiza.
update public.contenidos set updated_at = now(), valor = jsonb_set(valor, '{consentimiento}', to_jsonb(
  (valor ->> 'consentimiento') || ' Los resultados generales, sin identificar a nadie, pueden compartirse con quien organiza la jornada.'))
where clave = 'textos' and valor ? 'consentimiento' and position('quien organiza' in valor ->> 'consentimiento') = 0;
