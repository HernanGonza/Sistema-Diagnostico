-- Pegar en el SQL Editor. No deja datos: termina con rollback.
begin;
insert into public.eventos (slug, actividad, nombre, es_prueba) values ('test-satisfaccion', 'satisfaccion', 'Test', true);

do $$
declare
  v_roles text[] := '{}';
  v_envios uuid[] := '{}';
  v_envio uuid;
  v_rol text;
  v_token text;
  v_stats jsonb;
  v_evento uuid;
  p jsonb;
  i int;
begin
  -- Nueve ingresos: se reparten rotando, tres por rol.
  for i in 1..9 loop
    v_envio := gen_random_uuid();
    p := jsonb_build_object('nombre', 'N' || i, 'negocio', 'B', 'whatsapp', '37640000' || lpad(i::text, 2, '0'), 'email', 'n@example.com', 'consentimiento', true);
    v_rol := public.ingresar_sala('test-satisfaccion', v_envio, p);
    v_roles := v_roles || v_rol;
    v_envios := v_envios || v_envio;
    -- recargar la página no cambia el rol
    assert public.ingresar_sala('test-satisfaccion', v_envio, p) = v_rol, 'cambió el rol al reingresar';
  end loop;
  assert v_roles[1:3] = array['satisfecho', 'neutral', 'insatisfecho'], 'orden de rotación: ' || v_roles::text;
  assert (select count(*) = 3 and min(c) = 3 and max(c) = 3 from (select count(*) c from unnest(v_roles) r group by r) t), 'reparto desparejo';

  for i in 1..9 loop
    v_token := public.enviar_respuesta('test-satisfaccion', v_envios[i], jsonb_build_object(
      'participante', jsonb_build_object('nombre', 'N' || i, 'negocio', 'B', 'whatsapp', '37640000' || lpad(i::text, 2, '0'), 'email', 'n@example.com', 'consentimiento', true),
      'rol', 'satisfecho', -- se ignora: manda el del servidor
      'notas', jsonb_build_object('atencion', 5, 'espera', case v_roles[i] when 'insatisfecho' then 1 else 4 end,
                                  'calidad', 4, 'precio', 3, 'ambiente', 4, 'pago', 5),
      'recomienda', case v_roles[i] when 'satisfecho' then 10 when 'neutral' then 7 else 2 end,
      'comentario', case when i = 1 then 'Muy bien' end));
  end loop;
  assert public.obtener_informe(v_token) ->> 'cierre' is not null, 'sin cierre';

  select id into v_evento from public.eventos where slug = 'test-satisfaccion';
  v_stats := privado.estadisticas_satisfaccion(v_evento, '{}');
  assert (v_stats ->> 'total')::int = 9, 'total';
  assert (v_stats -> 'nps' ->> 'valor')::int = 0, 'nps: ' || (v_stats -> 'nps')::text;
  assert (v_stats -> 'aspectos' -> 'espera' ->> 'bajo')::int = 3, 'espera';
  assert jsonb_array_length(v_stats -> 'por_rol') = 3, 'por rol';
  assert jsonb_array_length(v_stats -> 'comentarios') = 1, 'comentarios';
  assert v_stats::text not like '%N1%', 'se filtró un nombre';
  v_stats := privado.estadisticas_satisfaccion(v_evento, '{"rol": "insatisfecho"}');
  assert (v_stats ->> 'total')::int = 3 and (v_stats -> 'nps' ->> 'valor')::int = -100, 'filtro por rol';

  assert (select count(*) from public.participantes where evento_id = v_evento and email = 'n@example.com') = 9, 'no guardó el email';
  begin
    perform public.ingresar_sala('test-satisfaccion', gen_random_uuid(),
      '{"nombre":"X","negocio":"B","whatsapp":"3764888888","consentimiento":true}');
    assert false, 'aceptó un ingreso sin email';
  exception when raise_exception then null;
  end;

  -- Sin rol asignado no se puede enviar.
  begin
    perform public.enviar_respuesta('test-satisfaccion', gen_random_uuid(), jsonb_build_object(
      'participante', jsonb_build_object('nombre', 'X', 'negocio', 'B', 'whatsapp', '3764999999', 'email', 'x@example.com', 'consentimiento', true),
      'notas', '{"atencion":1,"espera":1,"calidad":1,"precio":1,"ambiente":1,"pago":1}'::jsonb, 'recomienda', 0));
    assert false, 'aceptó un envío sin rol';
  exception when raise_exception then null;
  end;
end $$;

select 'OK' as resultado;
rollback;
