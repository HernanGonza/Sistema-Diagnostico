-- Los ejemplos de redes e IA muestran el problema sin enseñar a hacerlo.
update public.contenidos c set updated_at = now(),
  valor = jsonb_set(c.valor, '{caso}', to_jsonb(n.caso))
from (values
  ('tema.p3',  'Preguntar cuándo fue la última publicación de cada negocio y si saben qué resultado les dio.'),
  ('tema.p12', 'Preguntar quién probó usar inteligencia artificial para su negocio y si el resultado le sirvió tal como salió.')
) as n(clave, caso)
where c.actividad = 'diagnostico' and c.clave = n.clave;
