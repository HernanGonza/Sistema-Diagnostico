-- Con las diapositivas, antes de empezar se muestra la portada y el break ya no deja el QR en pantalla.
update public.contenidos set updated_at = now(),
  valor = replace(replace(replace(valor::text,
    'Dejar el QR proyectado desde antes de que llegue la gente', 'Dejar la portada en pantalla desde antes de que llegue la gente'),
    'Dejar el QR proyectado desde antes', 'Dejar la portada en pantalla desde antes'),
    'Dejar el QR en pantalla', 'Si alguien llegó tarde, mostrar el QR (pestaña 2) y después tocar \"Volver acá\"')::jsonb
where clave = 'guion';
