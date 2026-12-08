-- El mensaje de error todavía hablaba del mapa. Solo cambia ese texto.
create or replace function privado.validar_busqueda(b jsonb)
 returns jsonb
 language plpgsql
 immutable
 set search_path to ''
as $function$
declare
  v_faltan jsonb := '[]';
begin
  if jsonb_typeof(b) is distinct from 'object'
     or coalesce(b ->> 'rubro', '') not in ('si', 'abajo', 'no')
     or coalesce(b ->> 'nombre', '') not in ('si', 'no') then
    perform privado.error('Completá la búsqueda en Google.', 'busqueda');
  end if;
  -- Sin ficha no hay nada que revisar.
  if b ->> 'nombre' = 'si' and jsonb_typeof(b -> 'faltan') = 'array' then
    select coalesce(jsonb_agg(distinct x), '[]') into v_faltan
    from jsonb_array_elements_text(b -> 'faltan') x
    where x in ('horarios', 'fotos', 'telefono', 'ubicacion', 'resenas', 'respuestas');
  end if;
  return jsonb_build_object('rubro', b ->> 'rubro', 'nombre', b ->> 'nombre', 'faltan', v_faltan);
end $function$;

-- El guion de satisfacción no avisaba que las tres preguntas finales se responden sobre el negocio propio.
-- Se agrega una frase al bloque, sin tocar lo que se haya editado desde el panel.
update public.contenidos set updated_at = now(), valor = (
  select jsonb_agg(
    case when b ->> 'id' = 'jugar' then jsonb_set(b, '{decir}', (b -> 'decir') || jsonb_build_array(
      'B: Al final hay tres preguntas sobre su negocio. Esas contéstenlas como ustedes, no como el cliente que les tocó. No se muestran en la pantalla.'))
    else b end order by o)
  from jsonb_array_elements(valor) with ordinality t(b, o))
where actividad = 'satisfaccion' and clave = 'guion' and position('Al final hay tres preguntas' in valor::text) = 0;
