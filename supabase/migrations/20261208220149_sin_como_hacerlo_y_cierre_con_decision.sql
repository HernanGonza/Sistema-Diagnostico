-- Criterio: no se enseña a hacer. Donde había procedimientos queda qué se pierde y qué preguntarse.

update public.contenidos c set valor = jsonb_set(c.valor, '{puntos}', to_jsonb(v.p))
from (values
  ('tema.p1', array['Se pierde al que busca por rubro y no conoce tu nombre', '¿Qué ve hoy alguien que te busca por primera vez?', '¿Quién se entera si un horario o un teléfono quedó viejo?']),
  ('tema.p2', array['Se pierden consultas que llegan cuando nadie puede contestar', '¿Cuántas veces por día contestás lo mismo?', '¿Qué pasa con las consultas si ese teléfono no está?']),
  ('tema.p3', array['Quien no te ve actividad puede creer que el negocio está parado', '¿Qué fue lo último que vio de vos un cliente?', '¿Sabés si alguna publicación trajo una venta?']),
  ('tema.p4', array['Cada medio de pago que falta puede ser una venta que se cae', '¿Qué te piden para pagar y hoy no podés ofrecer?', '¿Sabés cuánto te queda de cada cobro y cuándo entra?']),
  ('tema.p5', array['Se van horas en reconstruir ventas que ya pasaron', '¿Cuánto tiempo por semana se lleva hoy facturar?', '¿Qué errores aparecen cuando se hace todo junto?']),
  ('tema.p6', array['Se pierden ventas por faltantes y queda plata en lo que no sale', '¿Sabés hoy cuánto te queda de lo que más vendés?', '¿Cuánta plata hay en cosas que no se mueven?']),
  ('tema.p7', array['Se puede comprar de más lo que sale poco', '¿Podrías comprobar cuál es tu producto más vendido?', '¿Lo que más sale es también lo que más te deja?']),
  ('tema.p8', array['El que se va sin decir nada se lleva la información con él', '¿Cómo te enterás hoy de que algo molestó?', '¿Qué cambiaste por algo que te dijo un cliente?']),
  ('tema.p9', array['Se puede trabajar más y ganar lo mismo sin notarlo', '¿Sabés cuánto quedó el mes pasado?', '¿Qué decisión tomaste mirando esos números?']),
  ('tema.p10', array['Se pierden pedidos y tareas entre mensajes', '¿Quién sabe hoy qué está pendiente?', '¿Qué se frena cuando falta una persona?']),
  ('tema.p11', array['Se puede perder el contacto con los clientes de un día para otro', '¿Quién más puede entrar a las cuentas del negocio?', '¿Qué harías mañana sin tu WhatsApp?']),
  ('tema.p12', array['Se van horas en textos que se repiten', '¿Qué tarea de escribir te quita más tiempo?', '¿Quién revisa lo que se publica o se le responde a un cliente?'])
) v(clave, p)
where c.actividad = 'diagnostico' and c.clave = v.clave;

update public.contenidos set valor = jsonb_set(valor, '{caso}', '"Pedir a alguien su lista de memoria y preguntar cómo sabe que es así."')
where actividad = 'diagnostico' and clave = 'tema.p7';

update public.contenidos c set valor = jsonb_set(c.valor, '{acciones}', to_jsonb(v.p))
from (values
  ('accion.atencion', array['Se pierde al cliente que no se sintió atendido, y casi nunca avisa', '¿Cada cliente recibe el mismo trato, atienda quien atienda?', '¿Quién decide qué pasa cuando algo sale mal?']),
  ('accion.espera', array['Se pierde al que se cansa de esperar sin saber cuánto falta', '¿Saben cuánto esperan sus clientes en la hora de más gente?', '¿El cliente se entera de la demora antes o después de enojarse?']),
  ('accion.calidad', array['Se pierde la confianza cuando lo mismo sale distinto', '¿Depende de quién lo prepara o lo hace?', '¿Se enteran de lo que vuelve o se devuelve, y por qué?']),
  ('accion.precio', array['Se pierde al que siente que pagó de más, aunque no lo diga', '¿El cliente sabe cuánto va a pagar antes de pagar?', '¿Qué recibe que justifique ese precio?']),
  ('accion.ambiente', array['El cliente se va antes y consume menos', '¿Hace cuánto no miran el local como alguien que entra por primera vez?', '¿Qué cambia entre un horario tranquilo y uno lleno?']),
  ('accion.pago', array['Se pierde la venta o el buen recuerdo en el último minuto', '¿El cliente sabe antes de entrar cómo puede pagar?', '¿Cuánto tarda desde que pide la cuenta hasta que se va?'])
) v(clave, p)
where c.actividad = 'satisfaccion' and c.clave = v.clave;

-- Textos de resultado: cambia solo el segundo párrafo.
update public.contenidos c set valor = to_jsonb(split_part(c.valor #>> '{}', E'\n\n', 1) || E'\n\n' || v.t)
from (values
  ('resultado.n1.clientes', 'Lo que hoy se pierde es la gente que no te conoce: la que busca, no te encuentra y compra en otro lado sin que te enteres. Preguntate qué ve de tu negocio alguien que llega de afuera, y cuántas consultas quedan sin respuesta en una semana.'),
  ('resultado.n1.operacion', 'Lo que se pierde son horas y ventas: cobros que no se pueden hacer, pedidos que se olvidan, cuentas que hay que rehacer. Preguntate cuál de esas tareas te lleva más tiempo y qué pasa con ella el día que no estás.'),
  ('resultado.n1.datos', 'Sin esos números se puede vender mucho y no saber si queda algo, o seguir reponiendo lo que casi no sale. Preguntate qué decisión tomaste este mes y con qué información la tomaste.'),
  ('resultado.n1.personas', 'Se pueden perder pedidos, tiempo y hasta las cuentas del negocio. Preguntate qué pasaría mañana si perdés el teléfono, y quién sabría qué quedó pendiente.'),
  ('resultado.n2.clientes', 'Cada dato viejo y cada respuesta que llega tarde es una venta que se enfría. Preguntate si lo que dice de vos internet es lo que pasa hoy en tu negocio, y quién se ocupa de que así sea.'),
  ('resultado.n2.operacion', 'Lo que se carga dos veces se paga dos veces: en tiempo y en errores. Preguntate cuál de esas tareas te lleva más horas por semana y cuánto te cuesta que siga así.'),
  ('resultado.n2.datos', 'La información que se guarda y no se mira no cambia nada. Preguntate qué producto te sostiene el negocio, cómo lo comprobarías y qué te dirían hoy tus clientes.'),
  ('resultado.n2.personas', 'Cuando cada uno trabaja a su manera, lo que se pierde no se ve hasta que un cliente reclama. Preguntate quién sabe en qué quedó cada pedido y quién puede entrar a las cuentas del negocio.'),
  ('resultado.n3.clientes', 'Los huecos de ese recorrido son ventas que dependen de la paciencia del otro. Preguntate qué le pasa hoy a un cliente nuevo que te busca fuera de horario, te escribe y mira lo último que publicaste.'),
  ('resultado.n3.operacion', 'El tiempo se va en los saltos entre una herramienta y otra. Preguntate en qué punto del recorrido de un pedido hay que copiar, preguntar o buscar, y cuántas veces por día ocurre.'),
  ('resultado.n3.datos', 'Sin elegir qué mirar, los datos se acumulan y las decisiones siguen saliendo de memoria. Preguntate qué números cambiarían lo que comprás, promocionás o dejás de ofrecer, y quién los mira.'),
  ('resultado.n3.personas', 'Lo que sabe una sola persona se pierde cuando esa persona no está. Preguntate qué tarea nadie más podría resolver y qué te impide hoy tomarte unos días.'),
  ('resultado.n4.clientes', 'Quien preguntó y no compró, o compró una vez y no volvió, suele quedar en el olvido. Preguntate cuántos fueron este mes, si sabés por qué y quién vuelve a hablarles.'),
  ('resultado.n4.operacion', 'Lo que todavía depende de que alguien se acuerde es lo que va a fallar cuando crezca el trabajo. Preguntate qué se repite todas las semanas de la misma forma y qué tan claro está antes de querer acelerarlo.'),
  ('resultado.n4.datos', 'Mirar solo lo que ya pasó deja las decisiones un paso atrás. Preguntate qué te gustaría saber antes de que ocurra y qué harías distinto si lo supieras. Un dato que no modifica ninguna decisión es solo un adorno.'),
  ('resultado.n4.personas', 'Un negocio que depende de que estés en todo tiene un techo. Preguntate qué pasa si alguien se va, cuánto tarda en rendir una persona nueva y quién tiene cada acceso.'),
  ('resultado.n5.clientes', 'A este nivel, lo que se pierde es lo que todavía no se conoce de cada cliente. Preguntate qué compran juntos, cada cuánto vuelven y cuáles de tus acciones traen ventas y cuáles solo visitas.'),
  ('resultado.n5.operacion', 'El riesgo ya no es la lentitud sino la fragilidad. Preguntate qué pasa cuando un sistema falla o se corta internet, y cuánto tarda un pedido de punta a punta.'),
  ('resultado.n5.datos', 'Una decisión fina sobre datos incompletos puede ser una mala decisión. Preguntate qué tan confiable es lo que se carga y qué cambios hiciste sin poder comparar el resultado.'),
  ('resultado.n5.personas', 'Lo que sostiene este nivel puede perderse si queda en una sola persona. Preguntate quién propone mejoras, quién verifica lo que produce la inteligencia artificial y qué datos se están compartiendo.')
) v(clave, t)
where c.actividad = 'diagnostico' and c.clave = v.clave;

update public.contenidos c set valor = to_jsonb(v.t)
from (values
  ('caso.clientes', 'Ejemplo ilustrativo: una rotisería contestaba los pedidos cuando podía y quien la buscaba encontraba datos incompletos. Cuando ordenó la forma de atender, dejó de repetir el menú a mano y las consultas sin responder bajaron de 20 a 4 por semana.'),
  ('caso.operacion', 'Ejemplo ilustrativo: en una ferretería el stock vivía en un cuaderno y las facturas se hacían al cierre. Cuando cada venta empezó a quedar registrada en el momento, el cierre del día pasó de una hora y media a veinte minutos.'),
  ('caso.datos', 'Ejemplo ilustrativo: una tienda de ropa compraba según lo que recordaba haber vendido. Cuando miró sus ventas por producto, descubrió que cinco artículos explicaban la mitad de la facturación y que reponía otros que casi no salían.'),
  ('caso.personas', 'Ejemplo ilustrativo: en un centro de estética los turnos vivían en el teléfono personal de la dueña. Cuando el equipo pudo verlos y las cuentas quedaron protegidas, dejaron de consultarla para cada turno.')
) v(clave, t)
where c.actividad = 'diagnostico' and c.clave = v.clave;

-- Reporte: qué conviene trabajar y qué lograr, sin el procedimiento.
update public.contenidos set valor = valor || jsonb_build_object(
  'acciones', '{
    "p1": "Presencia en Google: que quien busca por rubro encuentre a los comercios locales, con información correcta.",
    "p2": "Atención por WhatsApp: que las consultas se respondan a tiempo y no dependan de una sola persona.",
    "p3": "Difusión de la oferta local: que vecinos y visitantes sepan qué se vende y cuándo.",
    "p4": "Medios de pago: que nadie deje de comprar por no poder pagar como quiere.",
    "p5": "Facturación: que deje de consumir horas y de acumularse para fin de mes.",
    "p6": "Stock y pedidos: que los faltantes y la mercadería parada se vean a tiempo.",
    "p7": "Ventas por producto: que cada negocio sepa qué se vende y qué le deja.",
    "p8": "Escucha de clientes: que los comercios se enteren de lo que molesta antes de perder la venta.",
    "p9": "Números del negocio: que ventas, gastos y margen entren en las decisiones de cada mes.",
    "p10": "Organización del equipo: que las tareas y los pedidos no dependan de la memoria de alguien.",
    "p11": "Seguridad digital: que los comercios no pierdan sus cuentas ni caigan en estafas.",
    "p12": "Inteligencia artificial: que se use donde ahorra tiempo y con criterio sobre los datos."
  }'::jsonb,
  'cortas', '{
    "p1": "Que los encuentren en Google",
    "p2": "Responder las consultas a tiempo",
    "p3": "Que su oferta se vea",
    "p4": "No perder ventas al cobrar",
    "p5": "Facturar sin perder horas",
    "p6": "Saber qué hay y qué falta",
    "p7": "Saber qué se vende",
    "p8": "Saber qué opinan sus clientes",
    "p9": "Saber cuánto queda cada mes",
    "p10": "Que no se pierdan tareas ni pedidos",
    "p11": "Proteger las cuentas del negocio",
    "p12": "Ahorrar tiempo con criterio"
  }'::jsonb,
  'rubros', '{
    "agro": "Costos de producción, venta directa y cobros: saber qué deja cada cosa que se produce.",
    "otro": "Relevar qué necesita este grupo y sumarlo a lo común: presencia, cobros y números.",
    "salud": "Turnos, presencia, reseñas y cuidado de los datos de quienes se atienden.",
    "_resto": "Sumar a estos comercios a lo común: presencia, atención, cobros y números básicos.",
    "oficios": "Que se los encuentre fácil, que puedan presupuestar y cobrar sin vueltas, y saber qué deja cada trabajo.",
    "turismo": "Cómo aparecen para quien planifica un viaje: información, fotos, reseñas, reservas y pagos.",
    "comercio": "Presencia y control de lo que más rota, con foco en las fechas fuertes de venta.",
    "industria": "Producción, insumos y costos, y presencia ante compradores de otras localidades.",
    "gastronomia": "Precios al día, reseñas, pedidos y costo de cada plato.",
    "profesionales": "Turnos, respuesta de consultas, presencia y resguardo de la información de clientes."
  }'::jsonb,
  'lecturas', (valor -> 'lecturas') || '{"rubro_plan": "Cada rubro necesita cosas distintas. Estas son sus tres faltas principales y qué conviene lograr en cada una."}'::jsonb)
where actividad = 'diagnostico' and clave = 'reporte';

update public.contenidos set valor = valor || jsonb_build_object(
  'acciones', '{
    "preguntan": "Escucha de clientes: que los comercios se enteren a tiempo de lo que molesta y de lo que se valora.",
    "resenas": "Reputación en internet: que las opiniones se lean y tengan respuesta.",
    "cambios": "Decisiones: que lo que dicen los clientes termine en cambios concretos."
  }'::jsonb,
  'cortas', '{"preguntan": "Saber qué opinan sus clientes", "resenas": "Que las reseñas tengan respuesta", "cambios": "Que la opinión llegue a las decisiones"}'::jsonb,
  'rubros', '{
    "agro": "Saber qué buscan quienes compran en forma directa y qué los hace volver.",
    "otro": "Conocer qué opinan sus clientes y revisar los resultados en común.",
    "salud": "Turnos, espera y trato, con cuidado de la privacidad al responder reseñas.",
    "_resto": "Sumar a estos comercios a lo común: opinión de clientes y reseñas.",
    "oficios": "La opinión al terminar cada trabajo: la recomendación es su principal publicidad.",
    "turismo": "Reseñas de visitantes, que deciden a la distancia según lo que otros contaron.",
    "comercio": "Lo que el cliente pidió y no encontró, y cómo fue atendido.",
    "industria": "Plazos, calidad y entrega, según compradores y distribuidores.",
    "gastronomia": "Espera, atención y reseñas: es donde la opinión pública pesa más.",
    "profesionales": "Qué opina quien ya se atendió y quién lo recomienda."
  }'::jsonb,
  'lecturas', (valor -> 'lecturas') || '{"rubro_plan": "Cada rubro escucha de manera distinta. Esto es lo que falta en cada uno y qué conviene lograr."}'::jsonb)
where actividad = 'satisfaccion' and clave = 'reporte';

update public.contenidos set valor = valor || jsonb_build_object(
  'acciones', '{
    "ganancia": "Rentabilidad: que cada negocio sepa cuánto le deja cada producto o servicio, no solo cuánto vende.",
    "costo": "Costos y precios: que ningún precio quede atrasado sin que se note.",
    "parada": "Capital inmovilizado: que la mercadería que casi no sale se vea a tiempo."
  }'::jsonb,
  'cortas', '{"ganancia": "Saber cuánto deja cada producto", "costo": "Que los precios sigan a los costos", "parada": "Ver la plata parada en mercadería"}'::jsonb,
  'rubros', '{
    "agro": "Costos por producto y campaña, para saber qué conviene producir y vender.",
    "otro": "Números básicos con ejemplos de sus propios negocios.",
    "salud": "Rentabilidad por servicio, insumos y vencimientos.",
    "_resto": "Sumar a estos comercios a lo común: costos y stock.",
    "oficios": "Cuánto deja cada trabajo contando materiales y horas.",
    "turismo": "Costo por noche o por servicio y precios según la temporada.",
    "comercio": "Rotación y margen por producto, y mercadería parada antes de cada temporada.",
    "industria": "Costo de producción, insumos y stock sin salida.",
    "gastronomia": "Cuánto deja cada plato y qué conviene destacar en la carta.",
    "profesionales": "Cuánto deja cada servicio según el tiempo que lleva."
  }'::jsonb,
  'lecturas', (valor -> 'lecturas') || '{"rubro_plan": "Cada rubro tiene sus propios puntos ciegos. Esto es lo que falta en cada uno y qué conviene lograr."}'::jsonb)
where actividad = 'decidir' and clave = 'reporte';

-- Guion: sin recetas, con ejemplos de otros rubros y con una decisión al final de los cursos 2 y 3.
update public.contenidos set valor = (
  select jsonb_agg(case b ->> 'id'
    when 'tema1' then jsonb_set(b, '{decir,2}', '"B: Cerramos con una pregunta para llevarse: qué están perdiendo hoy por esto."')
    else b end order by n)
  from jsonb_array_elements(valor) with ordinality t(b, n))
where actividad = 'diagnostico' and clave = 'guion';

update public.contenidos set valor = (
  select jsonb_agg(case b ->> 'id'
    when 'accion1' then b || '{
      "titulo": "Qué se pierde con lo peor",
      "decir": ["B: Medir sin hacer nada es peor que no medir: el cliente opinó y no pasó nada.", "B: Sobre {aspecto}: ¿qué se está perdiendo ese bar por esto?", "B: Y estas son preguntas que conviene hacerse antes de decidir nada."],
      "hacer": ["Mostrar las preguntas del peor aspecto desde la Guía", "Escuchar respuestas sin proponer soluciones", "Preguntar si en sus negocios sabrían contestarlas"]}'::jsonb
    when 'negocio' then b || '{
      "decir": ["A: Cambien el bar por su negocio.", "A: No es solo para bares: en un taller es la entrega del trabajo; en el campo, si el mismo comprador vuelve; en una industria, lo que dice el distribuidor.", "A: ¿Qué les preguntarían a sus clientes? ¿En qué momento? ¿Quién leería las respuestas? ¿Qué harían con una mala?", "A: Hoy salió rápido porque ya estaba preparado: las preguntas, a quién se le preguntaba y qué mirar. Ahí está la parte difícil.", "A: Escriban una sola cosa que van a cambiar este mes, quién la va a hacer y para cuándo."],
      "hacer": ["Dejar las preguntas en el aire: no explicar cómo armar la encuesta", "Pasar a la diapositiva Una sola cosa y dar 4 minutos para escribir", "Pedir a dos o tres que la lean, sin corregir ni resolver"]}'::jsonb
    else b end order by n)
  from jsonb_array_elements(valor) with ordinality t(b, n))
where actividad = 'satisfaccion' and clave = 'guion';

update public.contenidos set valor = (
  select jsonb_agg(case b ->> 'id'
    when 'negocio' then b || '{
      "decir": ["A: Ahora cambien el bar por su negocio. Esto es lo que acaban de contestar.", "A: No es solo para bares: en un taller o una peluquería lo que se vende es la hora; en el campo cuentan lo producido y lo guardado; en una industria, el pedido que más trabajo da puede no ser el que más deja.", "A: El {no_ganancia} no sabe qué producto le deja más ganancia.", "A: El {no_costo} no revisó en tres meses el costo de lo que más vende, y el {no_parada} no sabe cuánta plata tiene parada.", "A: Hoy lo vieron ordenado en una pantalla. Llegar a verlo así, todos los meses, es la parte difícil.", "A: Escriban una sola cosa que van a cambiar este mes, quién la va a hacer y para cuándo."],
      "hacer": ["Son números de toda la sala: no señalar a nadie", "Dejar las preguntas en el aire: no explicar cómo armar un tablero", "Pasar a la diapositiva Una sola cosa y dar 3 minutos para escribir", "Pedir a uno o dos que la lean, sin corregir ni resolver"]}'::jsonb
    else b end order by n)
  from jsonb_array_elements(valor) with ordinality t(b, n))
where actividad = 'decidir' and clave = 'guion';

update public.contenidos set valor = replace(replace(valor::text,
  'B: Antes de irse, escaneen el código de la pantalla.', 'B: Antes de guardar el teléfono, escaneen el código de la pantalla.'),
  'Anotar notas de seguimiento ese mismo día', 'Anotar notas de seguimiento ese mismo día y contactar dentro de las 48 horas a quien pidió charlar')::jsonb
where clave = 'guion';
