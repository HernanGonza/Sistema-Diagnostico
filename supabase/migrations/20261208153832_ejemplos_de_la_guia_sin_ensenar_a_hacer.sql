-- Los ejemplos de la Guía muestran el problema sin resolverlo ni armar la herramienta.
update public.contenidos c set updated_at = now(),
  valor = jsonb_set(c.valor, '{caso}', to_jsonb(n.caso))
from (values
  ('tema.p2',  'Preguntar cuántas veces por día responden lo mismo y contar a mano alzada.'),
  ('tema.p4',  'Preguntar quién perdió una venta por no tener el medio de pago que le pedían.'),
  ('tema.p6',  'Preguntar quién sabe ahora mismo cuántas unidades le quedan de su producto más vendido.'),
  ('tema.p9',  'Preguntar quién sabe cuánto le queda de ganancia por cada unidad de lo que más vende.'),
  ('tema.p10', 'Preguntar cómo se enteran hoy en el equipo de qué pedidos están pendientes y quién los tiene.'),
  ('tema.p11', 'Preguntar quién sabe si su WhatsApp tiene verificación en dos pasos, y qué pasaría si lo pierde mañana.')
) as n(clave, caso)
where c.actividad = 'diagnostico' and c.clave = n.clave;
