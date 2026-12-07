-- Actividad "Diagnóstico de Madurez Digital": validación y cálculo.

create function privado.error(mensaje text, campo text default '') returns void
language plpgsql set search_path = '' as
$$ begin raise exception using errcode = 'P0001', message = mensaje, detail = campo; end $$;

create function privado.texto(datos jsonb, campo text, maximo int, obligatorio boolean default true) returns text
language plpgsql immutable set search_path = '' as $$
declare v text := nullif(btrim(coalesce(datos ->> campo, '')), '');
begin
  if v is null and obligatorio then perform privado.error('Completá este campo.', campo); end if;
  if jsonb_typeof(datos -> campo) not in ('string', 'null') then perform privado.error('Dato no válido.', campo); end if;
  if length(v) > maximo then perform privado.error(format('Máximo %s caracteres.', maximo), campo); end if;
  return v;
end $$;

create function privado.numero(datos jsonb, campo text, maximo numeric) returns numeric
language plpgsql immutable set search_path = '' as $$
declare v numeric;
begin
  if datos -> campo is null or jsonb_typeof(datos -> campo) <> 'number' then
    perform privado.error('Escribí un número.', campo);
  end if;
  v := (datos ->> campo)::numeric;
  if v < 0 or v > maximo then
    perform privado.error(format('Tiene que ser un número entre 0 y %s.', maximo), campo);
  end if;
  return v;
end $$;

-- Acepta el número con o sin +54, 9, 0 y 15, y devuelve +549 + 10 dígitos.
create function privado.normalizar_whatsapp(entrada text) returns text
language plpgsql immutable set search_path = '' as $$
declare
  n text := regexp_replace(coalesce(entrada, ''), '\D', '', 'g');
  i int;
begin
  n := regexp_replace(n, '^00', '');
  if length(n) > 10 and n like '54%' then n := substr(n, 3); end if;
  if length(n) in (11, 13) and n like '9%' then n := substr(n, 2); end if;
  n := regexp_replace(n, '^0', '');
  if length(n) = 12 then
    -- característica de 2, 3 o 4 dígitos seguida del 15
    foreach i in array array[2, 3, 4] loop
      if substr(n, i + 1, 2) = '15' and (i > 2 or n like '11%') then
        n := left(n, i) || substr(n, i + 3);
        exit;
      end if;
    end loop;
  end if;
  if n !~ '^[1-9]\d{9}$' or n like '15%' then
    perform privado.error('Poné el número con la característica. Ej.: 376 4123456', 'whatsapp');
  end if;
  return '+549' || n;
end $$;

create function privado.nivel_de(indice int) returns int
language sql immutable set search_path = '' as
$$ select case when indice <= 20 then 1 when indice <= 40 then 2 when indice <= 60 then 3
               when indice <= 80 then 4 else 5 end $$;

-- Función pura: mismas respuestas, mismo resultado.
create function privado.calcular_diagnostico(respuestas jsonb, calculadora jsonb) returns jsonb
language plpgsql immutable set search_path = '' as $$
declare
  -- De las consultas sin responder o demoradas, se cuenta que se pierde la mitad.
  factor_perdida constant numeric := 0.5;
  frentes constant text[] := array['clientes', 'operacion', 'datos', 'personas'];
  puntos int := 0;
  suma int;
  v numeric;
  puntajes jsonb := '{}';
  debil text;
  minimo int := 101;
  puntaje int;
  indice int;
  tiempo numeric;
  ventas numeric;
begin
  for f in 1..4 loop
    suma := 0;
    for p in (f - 1) * 3 + 1 .. f * 3 loop
      v := privado.numero(respuestas, 'p' || p, 2);
      if v <> trunc(v) then perform privado.error('Respuesta no válida.', 'p' || p); end if;
      suma := suma + v::int;
    end loop;
    puntos := puntos + suma;
    puntaje := round(suma * 100.0 / 6);
    puntajes := puntajes || jsonb_build_object(frentes[f], puntaje);
    -- "<" estricto: en un empate gana el primero (clientes, operación, datos, personas).
    if puntaje < minimo then
      minimo := puntaje;
      debil := frentes[f];
    end if;
  end loop;

  indice := round(puntos * 100.0 / 24);
  tiempo := privado.numero(calculadora, 'horas', 80)
          * privado.numero(calculadora, 'valor_hora', 200000) * 4.3;
  ventas := privado.numero(calculadora, 'consultas_perdidas', 500)
          * (privado.numero(calculadora, 'conversion', 10) / 10)
          * privado.numero(calculadora, 'ticket', 10000000) * 4.3 * factor_perdida;

  return jsonb_build_object(
    'puntos', puntos,
    'indice', indice,
    'nivel', privado.nivel_de(indice),
    'puntajes', puntajes,
    'frente_debil', debil,
    'costo_tiempo', round(tiempo),
    'costo_ventas', round(ventas),
    'costo_total', round(tiempo + ventas, -3)
  );
end $$;

-- Datos de contacto: se usan al guardar antes del test y en el envío final.
create function privado.contacto_diagnostico(p jsonb) returns jsonb
language plpgsql stable set search_path = '' as $$
declare
  v_rubro text;
  v_empleados text;
  v_email text;
begin
  if jsonb_typeof(p) is distinct from 'object' then
    perform privado.error('Faltan tus datos.');
  end if;
  v_rubro := privado.texto(p, 'rubro', 60);
  v_empleados := privado.texto(p, 'empleados', 40);
  v_email := privado.texto(p, 'email', 120, false);

  if not exists (select 1 from public.contenidos c, jsonb_array_elements(c.valor) o
                 where c.actividad = 'diagnostico' and c.clave = 'rubros' and o ->> 'valor' = v_rubro) then
    perform privado.error('Elegí un rubro de la lista.', 'rubro');
  end if;
  if not exists (select 1 from public.contenidos c, jsonb_array_elements(c.valor) o
                 where c.actividad = 'diagnostico' and c.clave = 'empleados' and o ->> 'valor' = v_empleados) then
    perform privado.error('Elegí una opción de la lista.', 'empleados');
  end if;
  if v_email is not null and v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    perform privado.error('Revisá el email.', 'email');
  end if;
  if p -> 'consentimiento' is distinct from 'true'::jsonb then
    perform privado.error('Necesitamos tu consentimiento para continuar.', 'consentimiento');
  end if;

  return jsonb_build_object(
    'nombre', privado.texto(p, 'nombre', 80),
    'negocio', privado.texto(p, 'negocio', 80),
    'rubro', v_rubro,
    'empleados', v_empleados,
    'localidad', regexp_replace(privado.texto(p, 'localidad', 60), '\s+', ' ', 'g'),
    'whatsapp', privado.normalizar_whatsapp(privado.texto(p, 'whatsapp', 30)),
    'email', v_email
  );
end $$;

-- Valida el envío completo y lo separa en las partes que guarda el núcleo.
create function privado.procesar_diagnostico(datos jsonb) returns jsonb
language plpgsql stable set search_path = '' as $$
declare
  p jsonb;
  v_respuestas jsonb;
  v_calculadora jsonb;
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

  return jsonb_build_object(
    'participante', p,
    'segmentos', jsonb_build_object('rubro', p -> 'rubro', 'empleados', p -> 'empleados', 'localidad', p -> 'localidad'),
    'datos', jsonb_build_object('respuestas', v_respuestas, 'calculadora', v_calculadora),
    'resultado', privado.calcular_diagnostico(v_respuestas, v_calculadora)
  );
end $$;

-- Informe ya resuelto: textos, caso y comparación.
create function privado.informe_diagnostico(r public.respuestas) returns jsonb
language plpgsql stable set search_path = '' as $$
declare
  res jsonb := r.resultado;
  v_rubro text := r.segmentos ->> 'rubro';
  v_localidad text := r.segmentos ->> 'localidad';
  v_prueba boolean;
  g record;
  v_caso text;
  v_comparacion jsonb;
  v_comparacion_localidad jsonb;
begin
  select e.es_prueba into v_prueba from public.eventos e where e.id = r.evento_id;

  -- Los eventos de prueba no ensucian los promedios reales.
  with base as (
    select x.segmentos, (x.resultado ->> 'indice')::numeric as indice
    from public.respuestas x join public.eventos e on e.id = x.evento_id
    where e.actividad = 'diagnostico' and (v_prueba or not e.es_prueba)
  )
  select
    count(*) as n,
    round(avg(indice))::int as promedio,
    count(*) filter (where segmentos ->> 'rubro' = v_rubro) as n_rubro,
    round(avg(indice) filter (where segmentos ->> 'rubro' = v_rubro))::int as promedio_rubro,
    count(*) filter (where lower(segmentos ->> 'localidad') = lower(v_localidad)) as n_localidad,
    round(avg(indice) filter (where lower(segmentos ->> 'localidad') = lower(v_localidad)))::int as promedio_localidad
  into g from base;

  -- Un segmento se usa con 5 casos o más; si no, el promedio general.
  if g.n >= 5 then
    v_comparacion := case when g.n_rubro >= 5
      then jsonb_build_object('tipo', 'rubro', 'promedio', g.promedio_rubro)
      else jsonb_build_object('tipo', 'general', 'promedio', g.promedio) end;
    if g.n_localidad >= 5 then
      v_comparacion_localidad := jsonb_build_object('nombre', v_localidad, 'promedio', g.promedio_localidad);
    end if;
  end if;

  select c.valor #>> '{}' into v_caso from public.contenidos c
  where c.actividad = 'diagnostico'
    and c.clave in (format('caso.%s.%s', res ->> 'frente_debil', v_rubro), format('caso.%s', res ->> 'frente_debil'))
    -- los casos sin completar no se muestran
    and c.valor #>> '{}' not like '[completar%'
  order by length(c.clave) desc
  limit 1;

  return res || jsonb_build_object(
    'actividad', 'diagnostico',
    'fecha', r.created_at,
    'negocio', (select pa.negocio from public.participantes pa where pa.id = r.participante_id),
    'rubro_nombre', (select o ->> 'nombre' from public.contenidos c, jsonb_array_elements(c.valor) o
                     where c.actividad = 'diagnostico' and c.clave = 'rubros' and o ->> 'valor' = v_rubro),
    'niveles', (select c.valor from public.contenidos c where c.actividad = 'diagnostico' and c.clave = 'niveles'),
    'frentes', (select c.valor from public.contenidos c where c.actividad = 'diagnostico' and c.clave = 'frentes'),
    'texto_resultado', (select c.valor #>> '{}' from public.contenidos c where c.actividad = 'diagnostico'
                        and c.clave = format('resultado.n%s.%s', res ->> 'nivel', res ->> 'frente_debil')),
    'caso', v_caso,
    'proximo_paso', (select c.valor #>> '{}' from public.contenidos c
                     where c.actividad = 'diagnostico' and c.clave = 'proximo_paso'),
    'comparacion', v_comparacion,
    'comparacion_localidad', v_comparacion_localidad
  );
end $$;
