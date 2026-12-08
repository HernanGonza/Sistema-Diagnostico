-- Nombre corto de cada práctica para los gráficos del reporte.
update public.contenidos set valor = valor || jsonb_build_object('nombres', jsonb_build_object(
  'p1', 'Google Maps con horarios y fotos',
  'p2', 'WhatsApp Business con catálogo',
  'p3', 'Publica en redes cada semana',
  'p4', 'Cobra con QR, link o tarjeta',
  'p5', 'Factura electrónicamente',
  'p6', 'Stock o pedidos en planilla o sistema',
  'p7', 'Conoce sus 5 productos más vendidos',
  'p8', 'Encuestó a sus clientes',
  'p9', 'Revisa sus números cada mes',
  'p10', 'Organiza al equipo con una herramienta',
  'p11', 'Verificación en dos pasos',
  'p12', 'Usa inteligencia artificial'))
where actividad = 'diagnostico' and clave = 'reporte';
