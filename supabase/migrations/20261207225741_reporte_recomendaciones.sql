-- Recomendaciones para el municipio, editables en Contenidos → Reporte. Acciones que puede impulsar, sin ofrecer servicios.
update public.contenidos set valor = valor || jsonb_build_object(
  'acciones', jsonb_build_object(
    'p1', 'Organizar una campaña “Que te encuentren”: encuentros prácticos donde cada comerciante crea o completa su ficha en Google Maps, con horarios, fotos y teléfono.',
    'p2', 'Ofrecer un taller práctico de WhatsApp Business para armar catálogo, horarios y respuestas rápidas desde el propio celular.',
    'p3', 'Armar un calendario local de fechas comerciales y turísticas que sirva a los comercios para planificar qué publicar, y difundirlo desde los canales del municipio.',
    'p4', 'Gestionar, junto con bancos y proveedores de medios de pago, una jornada sobre cobros con QR, link de pago y tarjeta: costos, plazos de acreditación y seguridad.',
    'p5', 'Coordinar con contadores locales una charla sobre facturación electrónica desde el celular y acompañamiento para quienes todavía no la usan.',
    'p6', 'Promover talleres para pasar el stock y los pedidos del papel a una planilla, empezando por los productos que más se venden.',
    'p7', 'Impulsar una actividad práctica donde cada negocio identifique sus cinco productos o servicios más vendidos y cuánto le deja cada uno.',
    'p8', 'Invitar a los comercios a usar una encuesta corta a sus clientes y compartir en un encuentro lo que aprendieron.',
    'p9', 'Ofrecer encuentros periódicos sobre números básicos del negocio: ventas, gastos y margen, con ejemplos del comercio local.',
    'p10', 'Facilitar una capacitación sobre herramientas gratuitas para organizar tareas, turnos y pedidos del equipo.',
    'p11', 'Realizar una campaña de seguridad digital: verificación en dos pasos, contraseñas y estafas frecuentes a comercios.',
    'p12', 'Organizar talleres de uso básico de inteligencia artificial aplicada a tareas reales del comercio, como responder consultas o preparar publicaciones.'
  ),
  'seguimiento', 'Repetir la medición dentro de 6 a 12 meses permite ver qué avanzó y ajustar las prioridades.')
where actividad = 'diagnostico' and clave = 'reporte';

update public.contenidos set valor = valor || jsonb_build_object(
  'acciones', jsonb_build_object(
    'escuchar', 'Promover que los comercios pregunten a sus clientes con encuestas cortas, y ofrecer un modelo común que cada uno pueda adaptar.',
    'resenas', 'Organizar un encuentro sobre reseñas en Google: cómo pedirlas, cómo responderlas y cómo usar lo que dicen.',
    'atencion', 'Impulsar jornadas de atención al cliente para comerciantes y empleados, con foco en tiempos de espera y resolución de quejas.',
    'compartir', 'Generar un espacio periódico donde los comerciantes compartan qué les dicen sus clientes y qué cambiaron a partir de eso.'),
  'seguimiento', 'Una nueva jornada en unos meses permite conocer qué comercios empezaron a preguntar y qué encontraron.')
where actividad = 'satisfaccion' and clave = 'reporte';

update public.contenidos set valor = valor || jsonb_build_object(
  'acciones', jsonb_build_object(
    'ganancia', 'Ofrecer talleres para calcular cuánto deja cada producto o servicio, no solo cuánto se vende.',
    'costo', 'Promover una revisión periódica de costos y precios, con encuentros prácticos en los momentos de mayor variación.',
    'parada', 'Trabajar con los comercios el control de stock, para detectar la mercadería que casi no sale y liberar esa plata.',
    'compartir', 'Generar un espacio periódico donde los comerciantes intercambien cómo toman sus decisiones y qué datos registran.'),
  'seguimiento', 'Una nueva jornada en unos meses permite ver qué comerciantes empezaron a registrar sus números.')
where actividad = 'decidir' and clave = 'reporte';
