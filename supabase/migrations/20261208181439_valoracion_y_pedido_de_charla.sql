-- Pregunta de cierre de la jornada y pedido voluntario de contacto.
alter table public.participantes
  add column valoracion smallint check (valoracion between 1 and 5),
  add column quiere_charla boolean not null default false;

-- Identifica a quien responde por el token de su informe o, si el celular no lo tiene, por su WhatsApp.
-- Solo con el evento abierto: fuera de la jornada no sirve para averiguar quién asistió.
create function public.valorar_jornada(p_slug text, p_valoracion int, p_charla boolean, p_token text default null, p_whatsapp text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_evento public.eventos;
  v_participante uuid;
  v_whatsapp text;
begin
  select * into v_evento from public.eventos where slug = p_slug;
  if v_evento.id is null then perform privado.error('Este evento no existe.'); end if;
  if not v_evento.abierto then perform privado.error('Este evento ya no recibe respuestas.'); end if;
  if p_valoracion is null or p_valoracion not between 1 and 5 then
    perform privado.error('Elegí un número del 1 al 5.', 'valoracion');
  end if;

  select participante_id into v_participante from public.respuestas where evento_id = v_evento.id and token = p_token;
  if v_participante is null then
    if coalesce(p_whatsapp, '') = '' or length(p_whatsapp) > 40 then
      perform privado.error('Poné el WhatsApp con el que te anotaste.', 'whatsapp');
    end if;
    v_whatsapp := privado.normalizar_whatsapp(p_whatsapp);
    select id into v_participante from public.participantes
    where evento_id = v_evento.id and whatsapp = v_whatsapp
    order by created_at desc limit 1;
    if v_participante is null then
      perform privado.error('No encontramos ese WhatsApp en esta jornada. Revisá el número.', 'whatsapp');
    end if;
  end if;

  update public.participantes set valoracion = p_valoracion, quiere_charla = coalesce(p_charla, false)
  where id = v_participante;
end $$;
revoke all on function public.valorar_jornada(text, int, boolean, text, text) from public;
grant execute on function public.valorar_jornada(text, int, boolean, text, text) to anon, authenticated;

-- El reporte recibe cuántos valoraron y el promedio; con menos del mínimo no hay promedio.
create function privado.valoracion_jornada(p_evento uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('respuestas', count(valoracion),
    'promedio', case when count(valoracion) >= privado.minimo() then round(avg(valoracion), 1) end)
  from public.participantes where evento_id = p_evento
$$;
revoke all on function privado.valoracion_jornada(uuid) from public, anon, authenticated;

do $$
declare d text := pg_get_functiondef('public.reporte_evento(uuid)'::regprocedure);
begin
  if position('privado.extra_reporte(e)' in d) = 0 then raise exception 'reporte_evento cambió'; end if;
  execute replace(d, 'privado.extra_reporte(e)', 'privado.extra_reporte(e),' || E'\n    ''jornada'', privado.valoracion_jornada(e.id)');
end $$;

-- Guion: el cierre pide escanear y no cierra el evento antes de que respondan.
update public.contenidos c set updated_at = now(), valor = (
  select jsonb_agg(case when b ->> 'id' = 'cierre' then b
    || jsonb_build_object(
      'decir', (b -> 'decir') || '["B: Antes de irse, escaneen el código de la pantalla. Es una sola pregunta sobre la jornada."]'::jsonb,
      'hacer', (select jsonb_agg(case when h #>> '{}' like 'Cerrar el evento%'
                  then to_jsonb('Cerrar el evento en el panel recién cuando el contador de respuestas deje de subir'::text) else h end order by n)
                from jsonb_array_elements(b -> 'hacer') with ordinality x(h, n))
        || '["Pasar a la diapositiva Gracias y dar un minuto para que escaneen"]'::jsonb)
    else b end order by o)
  from jsonb_array_elements(c.valor) with ordinality t(b, o))
where c.clave = 'guion';
