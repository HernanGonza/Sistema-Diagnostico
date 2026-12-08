-- El título grande del reporte es el nombre del curso; la etiqueta chica no lo repite.
update public.contenidos c set updated_at = now(),
  valor = c.valor || jsonb_build_object('etiqueta', 'REPORTE DE LA CAPACITACIÓN', 'titulo1', n.t1, 'titulo2', n.t2)
from (values
  ('diagnostico',  '¿Qué tan digital', 'es tu negocio?'),
  ('satisfaccion', 'Qué piensan', 'tus clientes.'),
  ('decidir',      'Qué te deja', 'ganancia.')
) as n(actividad, t1, t2)
where c.actividad = n.actividad and c.clave = 'reporte';
