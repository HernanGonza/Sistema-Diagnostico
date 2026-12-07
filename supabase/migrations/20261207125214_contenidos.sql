-- Contenido inicial del diagnóstico. No pisa lo que ya se haya editado.

insert into public.contenidos (actividad, clave, valor)
select 'diagnostico', clave, valor from (values
('textos', '{
  "bienvenida": "En 4 minutos vas a saber en qué nivel de madurez digital está tu negocio, cuánto te cuesta hoy lo que se hace a mano y por dónde empezar.",
  "consentimiento": "Acepto que Tacuara guarde mis respuestas para enviarme mi resultado y contactarme. Mis datos no se comparten con terceros."
}'::jsonb),
('opciones', '[{"valor":0,"nombre":"No"},{"valor":1,"nombre":"A veces o en parte"},{"valor":2,"nombre":"Sí"}]'),
('frentes', '{"clientes":"Clientes","operacion":"Operación","datos":"Datos","personas":"Personas"}'),
('preguntas', '[
  {"id":"p1","frente":"clientes","texto":"¿Tu negocio aparece en Google Maps con horarios y fotos actualizados?"},
  {"id":"p2","frente":"clientes","texto":"¿Usás WhatsApp Business con catálogo y respuestas rápidas?"},
  {"id":"p3","frente":"clientes","texto":"¿Publicás en redes al menos una vez por semana?"},
  {"id":"p4","frente":"operacion","texto":"¿Cobrás con QR, link de pago o tarjeta?"},
  {"id":"p5","frente":"operacion","texto":"¿Facturás de forma electrónica desde el celular o la compu?"},
  {"id":"p6","frente":"operacion","texto":"¿Llevás el stock o los pedidos en una planilla o sistema, no en papel?"},
  {"id":"p7","frente":"datos","texto":"¿Sabés cuáles son tus 5 productos o servicios más vendidos del mes?"},
  {"id":"p8","frente":"datos","texto":"¿Les preguntaste alguna vez a tus clientes qué opinan, con una encuesta?"},
  {"id":"p9","frente":"datos","texto":"¿Revisás tus números (ventas, gastos, margen) al menos una vez por mes?"},
  {"id":"p10","frente":"personas","texto":"¿Tu equipo se organiza con alguna herramienta además del WhatsApp personal?"},
  {"id":"p11","frente":"personas","texto":"¿Tus cuentas importantes tienen verificación en dos pasos?"},
  {"id":"p12","frente":"personas","texto":"¿Usás alguna herramienta de inteligencia artificial para tu trabajo?"}
]'),
('calculadora', '[
  {"id":"horas","maximo":80,"texto":"¿Cuántas horas por semana se van en tareas manuales que se repiten?","ayuda":"Anotar pedidos, pasar datos, buscar papeles, responder siempre lo mismo. Ej.: 10"},
  {"id":"valor_hora","maximo":200000,"pesos":true,"texto":"¿Cuánto vale aproximadamente una hora de trabajo en tu negocio?","ayuda":"En pesos. Ej.: 5000"},
  {"id":"consultas_perdidas","maximo":500,"texto":"¿Cuántas consultas por semana quedan sin responder o se responden tarde?","ayuda":"Por WhatsApp, redes o teléfono. Ej.: 8"},
  {"id":"ticket","maximo":10000000,"pesos":true,"texto":"¿Cuánto gasta en promedio un cliente cuando te compra?","ayuda":"En pesos. Ej.: 25000"},
  {"id":"conversion","maximo":10,"texto":"De cada 10 consultas, ¿cuántas terminan en venta?","ayuda":"Un número de 0 a 10. Ej.: 3"}
]'),
('rubros', '[
  {"valor":"comercio","nombre":"Comercio minorista"},
  {"valor":"gastronomia","nombre":"Gastronomía"},
  {"valor":"turismo","nombre":"Turismo y alojamiento"},
  {"valor":"profesionales","nombre":"Servicios profesionales"},
  {"valor":"oficios","nombre":"Oficios"},
  {"valor":"salud","nombre":"Salud y estética"},
  {"valor":"industria","nombre":"Industria y producción"},
  {"valor":"agro","nombre":"Agro"},
  {"valor":"otro","nombre":"Otro"}
]'),
('empleados', '[
  {"valor":"1","nombre":"Solo yo"},
  {"valor":"2-5","nombre":"2 a 5"},
  {"valor":"6-20","nombre":"6 a 20"},
  {"valor":"20+","nombre":"Más de 20"}
]'),
('localidades', '["Posadas","Oberá","Eldorado","Puerto Iguazú","Garupá","Apóstoles","Leandro N. Alem","San Vicente","Puerto Rico","Montecarlo","Jardín América","San Pedro","Candelaria","Aristóbulo del Valle","San Ignacio","Bernardo de Irigoyen","Wanda","Puerto Esperanza","Campo Grande","Dos de Mayo","El Soberbio","Capioví","Santo Pipó","Concepción de la Sierra","San Javier","Santa Ana","Campo Viera","Puerto Libertad","Andresito","Cerro Azul"]'),
('niveles', '[
  {"nivel":1,"nombre":"Analógico","texto":"Casi todo depende del papel y de la memoria."},
  {"nivel":2,"nombre":"Inicial","texto":"Hay algunas herramientas digitales, usadas por separado."},
  {"nivel":3,"nombre":"Conectado","texto":"Lo básico está en marcha, con huecos que cuestan tiempo y ventas."},
  {"nivel":4,"nombre":"Organizado","texto":"Los procesos principales están ordenados y dejan datos."},
  {"nivel":5,"nombre":"Inteligente","texto":"Los datos guían las decisiones y las herramientas trabajan juntas."}
]'),
('proximo_paso', '"Antes de incorporar nuevas herramientas, conviene hacer un diagnóstico detallado de tus procesos."'),
('caso.clientes', '"[completar con caso real]"'),
('caso.operacion', '"[completar con caso real]"'),
('caso.datos', '"[completar con caso real]"'),
('caso.personas', '"[completar con caso real]"')
) as t (clave, valor)
on conflict do nothing;

-- 20 textos de resultado (nivel x frente más flojo): borradores para editar.
insert into public.contenidos (actividad, clave, valor)
select 'diagnostico', format('resultado.n%s.%s', n, f), to_jsonb(inicio || ' ' || foco)
from (values
  (1, 'Tu negocio funciona sobre todo a pulso, y eso deja mucho margen para ganar tiempo con cambios simples.'),
  (2, 'Tu negocio ya usa algunas herramientas, pero todavía trabajan sueltas.'),
  (3, 'Tu negocio tiene una base digital que ya rinde.'),
  (4, 'Tu negocio está bien organizado.'),
  (5, 'Tu negocio está entre los más avanzados en lo digital.')
) as niveles (n, inicio)
cross join (values
  ('clientes', 'Tu mayor oportunidad está en que tus clientes te encuentren y te contacten con facilidad.'),
  ('operacion', 'Tu mayor oportunidad está en cobrar, facturar y controlar pedidos con menos trabajo a mano.'),
  ('datos', 'Tu mayor oportunidad está en mirar tus números y escuchar a tus clientes antes de decidir.'),
  ('personas', 'Tu mayor oportunidad está en organizar al equipo y cuidar las cuentas del negocio.')
) as frentes (f, foco)
on conflict do nothing;

insert into public.eventos (slug, nombre, es_prueba)
values ('prueba', 'Evento de prueba', true)
on conflict do nothing;
