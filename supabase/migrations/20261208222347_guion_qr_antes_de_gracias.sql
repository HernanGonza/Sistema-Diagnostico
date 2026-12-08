-- El QR de cierre tiene su propia diapositiva; "Gracias" va después.
update public.contenidos set valor = replace(replace(valor::text,
  'Pasar a la diapositiva Gracias y dar un minuto para que escaneen', 'Pasar a la diapositiva ¿Cuánto te sirvió? y dar un minuto para que escaneen'),
  'Despedirse recién después de que escaneen', 'Después pasar a la diapositiva Gracias y recién ahí despedirse')::jsonb
where clave = 'guion';
