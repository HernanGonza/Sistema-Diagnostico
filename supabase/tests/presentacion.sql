-- Permisos y privacidad de las estadísticas. Pegar en el SQL Editor (no deja datos).
begin;
insert into public.eventos (slug, nombre, es_prueba) values ('test-stats', 'Test', true);
select public.enviar_respuesta('test-stats', gen_random_uuid(), jsonb_build_object(
  'participante', jsonb_build_object('nombre','A','negocio','N','rubro', case when i <= 4 then 'comercio' else 'agro' end,
     'empleados','1','localidad','Aristóbulo del Valle','whatsapp','376412' || lpad(i::text,4,'0'),'consentimiento',true),
  'respuestas', (select jsonb_object_agg('p'||q, case when q = 1 then 0 else (i+q)%3 end) from generate_series(1,12) q),
  'calculadora', '{"horas":10,"valor_hora":5000,"consultas_perdidas":8,"ticket":25000,"conversion":3}'::jsonb))
from generate_series(1,6) i;
do $$
declare ev uuid; r jsonb; v_admin uuid; ok boolean := false;
begin
  select id into ev from public.eventos where slug = 'test-stats';
  begin perform public.estadisticas_evento(ev, '{}'); exception when insufficient_privilege then ok := true; end;
  assert ok, 'sin ser admin debe fallar';
  select user_id into v_admin from public.admins limit 1;
  perform set_config('request.jwt.claims', jsonb_build_object('sub', v_admin, 'role','authenticated')::text, true);
  r := public.estadisticas_evento(ev, '{}');
  assert (r->>'total')::int = 6 and (r->'preguntas'->'p1'->>'no')::int = 6, 'totales';
  assert (r->'costos'->>'total')::numeric = 6*344000, 'costo sala';
  assert (select bool_and((e->>'oculto')::boolean and e->'indice' is null and e->'n' is null)
          from jsonb_array_elements(r->'segmentos'->'rubro') e where e->>'valor'='agro'), 'segmento chico oculto';
  r := public.estadisticas_evento(ev, '{"rubro":"agro"}');
  assert (r->>'suficiente')::boolean = false and r->'indice' is null and r->'preguntas' is null, 'filtro chico sin datos';
  r := public.estadisticas_evento(ev, '{"rubro":"comercio"}');
  assert (r->>'total')::int = 4 and r->'desglose'->'p1'->'rubro'->0->>'no' = '4', 'filtro';
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000000","role":"authenticated"}', true);
  ok := false;
  begin perform public.estadisticas_evento(ev, '{}'); exception when insufficient_privilege then ok := true; end;
  assert ok, 'usuario logueado sin ser admin';
end $$;
set local role authenticated;
do $$ begin
  assert (select count(*) from public.participantes) = 0, 'usuario no admin no ve filas';
end $$;
reset role;
select 'TODOS LOS TESTS PASARON' as resultado;
rollback;
