-- Los presentadores muestran en pantalla cómo aparecen los comercios en Google Maps.
update public.contenidos set updated_at = now(), valor = (
  select jsonb_agg(case when b ->> 'id' = 'busqueda' then
    b || jsonb_build_object(
      'decir', (b -> 'decir') || jsonb_build_array(
        'B: Ahora les mostramos cómo se ve en Google Maps. Escribimos lo que buscaría un cliente y miramos qué aparece de cada comercio: horarios, fotos, teléfono y reseñas.'),
      'hacer', (b -> 'hacer') || jsonb_build_array(
        'B: en la pantalla "Te encuentran", escribir un rubro en "Así se ve en Google Maps" y tocar "Abrir el mapa". Al terminar, volver a la pestaña de la presentación',
        'Elegir el rubro antes de la jornada: como ejemplo, mostrar solo fichas de comercios que no estén en la sala o que hayan dado permiso'))
  else b end order by i)
  from jsonb_array_elements(valor) with ordinality t(b, i))
where actividad = 'diagnostico' and clave = 'guion';
