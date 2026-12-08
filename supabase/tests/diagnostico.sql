-- Tests del cálculo y del flujo de envío. Pegar completo en el SQL Editor de Supabase.
-- Todo corre en una transacción que se deshace: no deja datos.
begin;

create function pg_temp.resp(valores int[]) returns jsonb language sql as
$$ select jsonb_object_agg('p' || i, valores[i]) from generate_series(1, 12) i $$;

create function pg_temp.falla(sentencia text, esperado text) returns void language plpgsql as $$
begin
  begin
    execute sentencia;
  exception when others then
    if sqlerrm like '%' || esperado || '%' then return; end if;
    raise exception 'Error inesperado en %: %', sentencia, sqlerrm;
  end;
  raise exception 'Debía fallar: %', sentencia;
end $$;

do $$
declare
  calc constant jsonb := '{"horas":10,"valor_hora":5000,"consultas_perdidas":8,"ticket":25000,"conversion":3}';
  datos jsonb;
  r jsonb;
  t1 text;
  t2 text;
  envio uuid := gen_random_uuid();
  n int;
begin
  -- niveles en los bordes
  assert (select array_agg(privado.nivel_de(i) order by o) from unnest(array[0,20,21,40,41,60,61,80,81,100]) with ordinality u(i, o))
         = array[1,1,2,2,3,3,4,4,5,5], 'bordes de nivel';

  -- índice
  r := privado.calcular_diagnostico(pg_temp.resp(array[0,0,0,0,0,0,0,0,0,0,0,0]), calc);
  assert (r->>'indice')::int = 0 and (r->>'nivel')::int = 1, 'mínimo';
  assert r->>'frente_debil' = 'clientes', 'empate total: clientes';
  r := privado.calcular_diagnostico(pg_temp.resp(array[2,2,2,2,2,2,2,2,2,2,2,2]), calc);
  assert (r->>'indice')::int = 100 and (r->>'nivel')::int = 5, 'máximo';
  r := privado.calcular_diagnostico(pg_temp.resp(array[2,2,1,0,0,0,0,0,0,0,0,0]), calc);
  assert (r->>'indice')::int = 21 and (r->>'nivel')::int = 2, '5 puntos';

  -- desempates en orden clientes, operación, datos, personas
  r := privado.calcular_diagnostico(pg_temp.resp(array[2,2,2,0,0,1,0,0,1,2,2,2]), calc);
  assert r->>'frente_debil' = 'operacion', 'empate operación/datos';
  r := privado.calcular_diagnostico(pg_temp.resp(array[2,2,2,2,2,2,0,0,0,0,0,0]), calc);
  assert r->>'frente_debil' = 'datos', 'empate datos/personas';
  assert (r->'puntajes'->>'clientes')::int = 100 and (r->'puntajes'->>'datos')::int = 0, 'puntajes por frente';

  -- costo: 10*5000*4.3 = 215000; 8*0.3*25000*4.3*0.5 = 129000
  assert (r->>'costo_tiempo')::numeric = 215000, 'costo tiempo';
  assert (r->>'costo_ventas')::numeric = 129000, 'costo ventas';
  assert (r->>'costo_total')::numeric = 344000, 'costo total';

  -- topes: el máximo se acepta y el siguiente no
  perform privado.calcular_diagnostico(pg_temp.resp(array[0,0,0,0,0,0,0,0,0,0,0,0]), calc || '{"consultas_perdidas":150,"ticket":2000000}');
  perform pg_temp.falla(format('select privado.calcular_diagnostico(pg_temp.resp(array[0,0,0,0,0,0,0,0,0,0,0,0]), %L)',
                               calc || jsonb_build_object(k, v)), 'entre 0 y')
  from (values ('horas', 81), ('valor_hora', 200001), ('consultas_perdidas', 151),
               ('ticket', 2000001), ('conversion', 11), ('horas', -1)) as x(k, v);
  perform pg_temp.falla(format('select privado.calcular_diagnostico(pg_temp.resp(array[3,0,0,0,0,0,0,0,0,0,0,0]), %L)', calc), 'entre 0 y 2');
  perform pg_temp.falla(format('select privado.calcular_diagnostico(%L, %L)', '{}', calc), 'Escribí un número');

  -- WhatsApp: todas las formas dan el mismo número
  assert (select bool_and(privado.normalizar_whatsapp(x) = '+5493764123456')
          from unnest(array['3764123456', '0376 15-412-3456', '+54 9 376 412-3456', '549376 4123456',
                            '0376 4123456', '376 15 4123456', '+54 376 4123456']) x), 'whatsapp Posadas';
  assert privado.normalizar_whatsapp('011 15 2345-6789') = '+5491123456789', 'whatsapp CABA';
  assert privado.normalizar_whatsapp('03751 15 412345') = '+5493751412345', 'whatsapp característica de 4';
  perform pg_temp.falla($q$select privado.normalizar_whatsapp('4123456')$q$, 'característica');
  perform pg_temp.falla($q$select privado.normalizar_whatsapp('15 4123456')$q$, 'característica');

  -- flujo completo
  insert into public.eventos (slug, nombre, es_prueba) values ('test-sql', 'Test', true);
  datos := jsonb_build_object(
    'participante', jsonb_build_object('nombre', 'Ana', 'negocio', 'Kiosco', 'rubro', 'comercio', 'empleados', '1',
                                       'localidad', 'Posadas', 'whatsapp', '3764123456', 'consentimiento', true),
    'respuestas', pg_temp.resp(array[1,1,1,1,1,1,1,1,1,1,1,1]),
    'calculadora', calc);

  perform public.guardar_contacto('test-sql', envio, datos->'participante');
  select count(*) into n from public.participantes p join public.eventos e on e.id = p.evento_id where e.slug = 'test-sql';
  assert n = 1, 'contacto guardado antes del test';

  t1 := public.enviar_respuesta('test-sql', envio, datos);
  t2 := public.enviar_respuesta('test-sql', envio, datos);
  assert t1 = t2 and length(t1) = 32, 'reintento devuelve el mismo token';
  select count(*) into n from public.participantes p join public.eventos e on e.id = p.evento_id where e.slug = 'test-sql';
  assert n = 1, 'no duplica el contacto';
  perform pg_temp.falla(format('select public.enviar_respuesta(''test-sql'', gen_random_uuid(), %L)', datos), 'hace instantes');
  perform pg_temp.falla(format('select public.enviar_respuesta(''test-sql'', gen_random_uuid(), %L)',
                               jsonb_set(datos, '{participante,consentimiento}', 'false')), 'consentimiento');

  -- un caso sin completar no se muestra; completo, sí (el cambio se deshace al final)
  update public.contenidos set valor = '"[completar con caso real]"' where actividad = 'diagnostico' and clave like 'caso.%';
  assert public.obtener_informe(t1)->>'caso' is null, 'caso sin completar no se muestra';
  update public.contenidos set valor = '"Caso de prueba"' where actividad = 'diagnostico' and clave like 'caso.%';
  assert public.obtener_informe(t1)->>'caso' = 'Caso de prueba', 'caso completo se muestra';

  r := public.obtener_informe(t1);
  assert (r->>'indice')::int = 50 and r->>'negocio' = 'Kiosco' and r->>'texto_resultado' is not null, 'informe';
  assert not (r ? 'whatsapp') and not (r ? 'email'), 'el informe no expone contacto';
  assert public.obtener_informe('token-inventado') is null, 'token inválido';

  update public.eventos set abierto = false where slug = 'test-sql';
  perform pg_temp.falla(format('select public.enviar_respuesta(''test-sql'', gen_random_uuid(), %L)', datos), 'ya no recibe');
  perform pg_temp.falla(format('select public.guardar_contacto(''test-sql'', gen_random_uuid(), %L)', datos->'participante'), 'ya no recibe');
  assert public.enviar_respuesta('test-sql', envio, datos) = t1, 'reintento con el evento cerrado';
end $$;

-- anon: sin acceso a tablas ni a funciones de admin
set local role anon;
do $$
declare t text;
begin
  foreach t in array array['admins', 'eventos', 'participantes', 'respuestas', 'contenidos'] loop
    begin
      execute format('select 1 from public.%I limit 1', t);
      raise exception 'anon pudo leer %', t;
    exception when insufficient_privilege then null;
    end;
  end loop;
  begin
    perform public.es_admin();
    raise exception 'anon pudo ejecutar es_admin';
  exception when insufficient_privilege then null;
  end;
  begin
    perform privado.nivel_de(1);
    raise exception 'anon pudo ejecutar funciones privadas';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

select 'TODOS LOS TESTS PASARON' as resultado;
rollback;
