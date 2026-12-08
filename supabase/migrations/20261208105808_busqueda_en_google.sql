-- La actividad "¿Te encuentran?" pasa de Google Maps a una búsqueda común en Google. Solo cambian textos:
-- se reemplazan frases puntuales para respetar lo editado desde el panel.
do $$
declare
  par text[];
  pares text[][] := array[
    array['¿Está en el mapa?', '¿Aparece?'],
    array['Mirá tu ficha. ¿Qué falta o está desactualizado?', 'Mirá lo que Google muestra de tu negocio. ¿Qué falta o está desactualizado?'],
    array['Lo primero es buscarse en el mapa como lo haría', 'Lo primero es buscarse en Google como lo haría'],
    array['Cuando terminen de mirar el mapa, vuelvan', 'Cuando terminen de mirar los resultados, vuelvan'],
    array['a quien se quede en el mapa', 'a quien se quede en Google'],
    array['estar en el mapa es el comienzo', 'estar en Google es el comienzo'],
    array['De los que tienen ficha, el {incompletas}', 'De los que aparecen, el {incompletas}'],
    array['¿Tu negocio aparece en Google Maps con horarios', '¿Tu negocio aparece en Google con horarios'],
    array['"Google Maps con horarios y fotos"', '"Ficha en Google con horarios y fotos"'],
    array['ficha en Google Maps', 'ficha en Google'],
    array['ficha de Google Maps', 'ficha de Google'],
    array['Si no estás bien en Google Maps', 'Si no estás bien en Google'],
    array['¿Cuántos buscaron hoy algo en Google Maps antes de salir?', '¿Cuántos buscaron hoy algo en Google antes de salir?'],
    array['comunes: mapa, WhatsApp', 'comunes: Google, WhatsApp'],
    array['ficha en el mapa', 'ficha en Google'],
    array['comunes de mapa, cobros', 'comunes de Google, cobros'],
    array['planifica un viaje: mapa, fotos', 'planifica un viaje: Google, fotos']
  ];
  hallados int;
begin
  foreach par slice 1 in array pares loop
    update public.contenidos set valor = replace(valor::text, par[1], par[2])::jsonb, updated_at = now()
    where actividad = 'diagnostico' and position(par[1] in valor::text) > 0;
    get diagnostics hallados = row_count;
    if hallados = 0 then raise notice 'Sin coincidencias: %', par[1]; end if;
  end loop;
end $$;
