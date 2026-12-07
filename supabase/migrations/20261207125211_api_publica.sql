-- Lo único que puede ejecutar un participante (anon).
-- Para sumar una actividad: ampliar el check de eventos.actividad y los "case" de este archivo.

create function public.evento_publico(p_slug text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('slug', slug, 'nombre', nombre, 'abierto', abierto, 'actividad', actividad)
  from public.eventos where slug = p_slug
$$;

create function public.contenido_publico(p_actividad text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(clave, valor), '{}')
  from public.contenidos
  where actividad = p_actividad
    and clave in ('preguntas', 'opciones', 'calculadora', 'rubros', 'empleados', 'localidades', 'textos')
$$;

-- Crea o actualiza el contacto de un envío (interna).
create function privado.guardar_participante(p_evento uuid, p_envio uuid, p jsonb) returns uuid
language sql set search_path = '' as $$
  insert into public.participantes
    (evento_id, envio_id, nombre, negocio, rubro, empleados, localidad, whatsapp, email, consentimiento)
  values (p_evento, p_envio, p ->> 'nombre', p ->> 'negocio', p ->> 'rubro', p ->> 'empleados',
          p ->> 'localidad', p ->> 'whatsapp', p ->> 'email', true)
  on conflict (evento_id, envio_id) do update set
    nombre = excluded.nombre, negocio = excluded.negocio, rubro = excluded.rubro,
    empleados = excluded.empleados, localidad = excluded.localidad,
    whatsapp = excluded.whatsapp, email = excluded.email
  returning id
$$;

-- Guarda el contacto apenas se aceptan los datos, aunque después no se termine el test.
create function public.guardar_contacto(p_slug text, p_envio_id uuid, p_participante jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_evento public.eventos;
  p jsonb;
begin
  if p_envio_id is null or p_participante is null or pg_column_size(p_participante) > 4000 then
    perform privado.error('Envío no válido.');
  end if;
  select * into v_evento from public.eventos where slug = p_slug;
  if v_evento.id is null then perform privado.error('Este evento no existe.'); end if;
  if not v_evento.abierto then perform privado.error('Este evento ya no recibe respuestas.'); end if;

  perform pg_advisory_xact_lock(hashtextextended(v_evento.id::text || p_envio_id::text, 0));
  -- Con el test ya enviado, el contacto no se toca más.
  if exists (select 1 from public.respuestas where evento_id = v_evento.id and envio_id = p_envio_id) then
    return;
  end if;
  if (select count(*) from public.participantes
      where evento_id = v_evento.id and created_at > now() - interval '1 minute') >= 150 then
    perform privado.error('Hay muchos envíos a la vez. Probá de nuevo en un minuto.');
  end if;

  case v_evento.actividad
    when 'diagnostico' then p := privado.contacto_diagnostico(p_participante);
  end case;
  perform privado.guardar_participante(v_evento.id, p_envio_id, p);
end $$;

create function public.enviar_respuesta(p_slug text, p_envio_id uuid, p_datos jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_evento public.eventos;
  v_previo text;
  v_procesado jsonb;
  p jsonb;
  v_participante uuid;
  v_token text;
begin
  if p_envio_id is null or p_datos is null or pg_column_size(p_datos) > 8000 then
    perform privado.error('Envío no válido.');
  end if;
  select * into v_evento from public.eventos where slug = p_slug;
  if v_evento.id is null then perform privado.error('Este evento no existe.'); end if;

  -- Reintento del mismo envío (se cortó la señal): se devuelve el mismo informe.
  perform pg_advisory_xact_lock(hashtextextended(v_evento.id::text || p_envio_id::text, 0));
  select token into v_previo from public.respuestas where evento_id = v_evento.id and envio_id = p_envio_id;
  if v_previo is not null then return v_previo; end if;

  if not v_evento.abierto then perform privado.error('Este evento ya no recibe respuestas.'); end if;

  if (select count(*) from public.respuestas
      where evento_id = v_evento.id and created_at > now() - interval '1 minute') >= 150 then
    perform privado.error('Hay muchos envíos a la vez. Probá de nuevo en un minuto.');
  end if;

  case v_evento.actividad
    when 'diagnostico' then v_procesado := privado.procesar_diagnostico(p_datos);
  end case;

  p := v_procesado -> 'participante';
  if p is not null then
    perform pg_advisory_xact_lock(hashtextextended(v_evento.id::text || coalesce(p ->> 'whatsapp', ''), 1));
    if exists (select 1 from public.respuestas r join public.participantes pa on pa.id = r.participante_id
               where r.evento_id = v_evento.id and pa.whatsapp = p ->> 'whatsapp'
                 and r.created_at > now() - interval '10 minutes') then
      perform privado.error('Ese WhatsApp ya envió un diagnóstico hace instantes. Esperá unos minutos.', 'whatsapp');
    end if;
    v_participante := privado.guardar_participante(v_evento.id, p_envio_id, p);
    -- Intentos anteriores sin terminar del mismo WhatsApp: ya no hacen falta.
    delete from public.participantes pa
    where pa.evento_id = v_evento.id and pa.whatsapp = p ->> 'whatsapp' and pa.id <> v_participante
      and pa.estado_seguimiento = 'nuevo' and pa.notas = ''
      and not exists (select 1 from public.respuestas r where r.participante_id = pa.id);
  end if;

  v_token := translate(encode(extensions.gen_random_bytes(24), 'base64'), '+/', '-_');
  insert into public.respuestas (evento_id, participante_id, envio_id, token, segmentos, datos, resultado)
  values (v_evento.id, v_participante, p_envio_id, v_token,
          v_procesado -> 'segmentos', v_procesado -> 'datos', v_procesado -> 'resultado');
  return v_token;
end $$;

create function public.obtener_informe(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  r public.respuestas;
  v_actividad text;
begin
  select * into r from public.respuestas where token = p_token;
  if r.id is null then return null; end if;
  select actividad into v_actividad from public.eventos where id = r.evento_id;
  case v_actividad
    when 'diagnostico' then return privado.informe_diagnostico(r);
  end case;
end $$;

-- Para el cron que evita que el plan gratuito pause el proyecto.
create function public.ping() returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.eventos) $$;

do $$
declare f text;
begin
  foreach f in array array[
    'evento_publico(text)', 'contenido_publico(text)', 'guardar_contacto(text, uuid, jsonb)', 'enviar_respuesta(text, uuid, jsonb)',
    'obtener_informe(text)', 'ping()'
  ] loop
    execute format('revoke execute on function public.%s from public', f);
    execute format('grant execute on function public.%s to anon, authenticated', f);
  end loop;
end $$;
