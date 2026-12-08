-- Los cursos cambiaron de nombre: la etiqueta del encabezado del reporte los sigue.
update public.contenidos c set updated_at = now(),
  valor = jsonb_set(c.valor, '{etiqueta}', to_jsonb(n.etiqueta))
from (values
  ('diagnostico',  'REPORTE · QUÉ TAN DIGITAL ES TU NEGOCIO'),
  ('satisfaccion', 'REPORTE · QUÉ PIENSAN TUS CLIENTES'),
  ('decidir',      'REPORTE · QUÉ TE DEJA GANANCIA')
) as n(actividad, etiqueta)
where c.actividad = n.actividad and c.clave = 'reporte' and c.valor ? 'etiqueta';
