-- Reporte, rubro, recorte de extremos y mínimos por grupo. Pegar en el SQL Editor (no deja datos).
begin;
insert into public.eventos (slug, actividad, nombre, es_prueba) values
  ('test-rep', 'diagnostico', 'Test', true), ('test-chico', 'diagnostico', 'Test', true),
  ('test-rubro-sat', 'satisfaccion', 'Test', true), ('test-rubro-dec', 'decidir', 'Test', true);

-- test-rep: 6 de comercio y 4 de agro, con un valor disparatado. test-chico: 4 respuestas.
select public.enviar_respuesta(s, gen_random_uuid(), jsonb_build_object(
  'participante', jsonb_build_object('nombre','A','negocio','N','rubro', case when i <= 6 then 'comercio' else 'agro' end,
     'empleados','1','localidad','Posadas','whatsapp', pre || lpad(i::text,4,'0'),'consentimiento',true),
  'respuestas', (select jsonb_object_agg('p'||q, 1) from generate_series(1,12) q),
  'calculadora', '{"horas":10,"valor_hora":5000,"consultas_perdidas":8,"ticket":25000,"conversion":3}'::jsonb
    || case when i = 1 and s = 'test-rep' then '{"horas":80,"valor_hora":200000}'::jsonb else '{}'::jsonb end))
from (values ('test-rep', '376413', 10), ('test-chico', '376414', 4)) t(s, pre, n), generate_series(1, n) i;

do $$
declare
  v_admin uuid; ev uuid; chico uuid; r jsonb; p jsonb; v_envio uuid := gen_random_uuid(); ok boolean := false;
begin
  select id into ev from public.eventos where slug = 'test-rep';
  select id into chico from public.eventos where slug = 'test-chico';
  select user_id into v_admin from public.admins limit 1;
  perform set_config('request.jwt.claims', jsonb_build_object('sub', v_admin, 'role','authenticated')::text, true);

  -- Proyector: mínimo 3. Va antes que el reporte, que fija el mínimo en 5 hasta el fin de la transacción.
  r := public.estadisticas_evento(ev, '{}');
  assert (r->'costos'->>'total')::numeric = 10*344000, 'proyector sin el extremo: ' || (r->'costos')::text;
  assert (select count(*) from jsonb_array_elements(r->'segmentos'->'rubro') e
          where e->>'valor' = 'agro' and not coalesce((e->>'oculto')::boolean, false)) = 1, 'proyector muestra un grupo de 4';
  assert (public.estadisticas_evento(chico, '{}')->>'suficiente')::boolean, 'proyector con 4 respuestas';
  -- el dato de cada negocio no se recorta
  assert (select max((resultado->>'costo_total')::numeric) from public.respuestas where evento_id = ev) > 60000000, 'se perdió el original';

  -- Reporte: mínimo 5.
  r := public.reporte_evento(ev);
  assert (r->'stats'->'costos'->>'total')::numeric = 10*344000, 'reporte sin el extremo';
  assert (select bool_and((e->>'oculto')::boolean) from jsonb_array_elements(r->'stats'->'segmentos'->'rubro') e
          where e->>'valor' = 'agro'), 'reporte oculta un grupo de 4';
  assert (select array_agg(e->>'rubro') from jsonb_array_elements(r->'extra'->'por_rubro') e) = array['comercio'], 'por rubro';
  assert (select array_agg(e->>'rubro') from jsonb_array_elements(r->'extra'->'rubros') e) = array['comercio'], 'rubros';
  assert jsonb_array_length(r->'extra'->'puntos') = 10, 'dispersión';
  assert (select max((e->>1)::numeric) from jsonb_array_elements(r->'extra'->'puntos') e) = 340000, 'dispersión sin el extremo';
  assert not (public.reporte_evento(chico)->'stats'->>'suficiente')::boolean, 'reporte con 4 respuestas';

  -- Rubro y preguntas del negocio propio en Satisfacción.
  p := '{"nombre":"A","negocio":"N","rubro":"gastronomia","whatsapp":"3764150001","email":"a@example.com","consentimiento":true}';
  perform public.ingresar_sala('test-rubro-sat', v_envio, p);
  perform public.enviar_respuesta('test-rubro-sat', v_envio, jsonb_build_object('participante', p,
    'notas', '{"atencion":4,"espera":4,"calidad":4,"precio":4,"ambiente":4,"pago":4}'::jsonb, 'recomienda', 8,
    'propio', '{"preguntan":"si","resenas":"medio","cambios":"no"}'::jsonb));
  assert (select x.rubro = 'gastronomia' and y.resultado->'propio'->>'resenas' = 'medio'
          from public.participantes x join public.respuestas y on y.participante_id = x.id
          join public.eventos e on e.id = x.evento_id where e.slug = 'test-rubro-sat'), 'rubro y propio en satisfacción';
  begin
    perform public.ingresar_sala('test-rubro-sat', gen_random_uuid(), p || '{"rubro":"inventado","whatsapp":"3764150002"}');
  exception when raise_exception then ok := true;
  end;
  assert ok, 'aceptó un rubro que no existe';

  -- Rubro en Decidir.
  perform public.enviar_respuesta('test-rubro-dec', gen_random_uuid(), jsonb_build_object(
    'participante', p || '{"whatsapp":"3764150003"}',
    'r1', '{"falta":["cafe","cerveza"],"promocionar":["menu","pizza"],"sacar":["vino_alta"]}'::jsonb));
  assert (select x.rubro from public.participantes x join public.eventos e on e.id = x.evento_id
          where e.slug = 'test-rubro-dec') = 'gastronomia', 'rubro en decidir';

  -- Quien no es admin no obtiene el reporte.
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000000","role":"authenticated"}', true);
  ok := false;
  begin perform public.reporte_evento(ev); exception when insufficient_privilege then ok := true; end;
  assert ok, 'reporte sin ser admin';
end $$;

-- La vista recortada no se puede leer desde la web.
do $$
declare rol text;
begin
  foreach rol in array array['anon', 'authenticated'] loop
    execute format('set local role %I', rol);
    begin
      perform 1 from privado.respuestas_recortadas limit 1;
      raise exception '% pudo leer la vista recortada', rol;
    exception when insufficient_privilege then null;
    end;
    reset role;
  end loop;
end $$;

select 'TODOS LOS TESTS PASARON' as resultado;
rollback;
