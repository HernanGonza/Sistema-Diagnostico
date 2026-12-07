-- 20 textos de resultado y casos de ejemplo (inventados y rotulados como tales).
update public.contenidos c set valor = to_jsonb(v.texto), updated_at = now()
from (values
('resultado.n1.clientes', $t$Hoy tus clientes llegan sobre todo porque ya te conocen o porque pasan por la puerta. Quien te busca desde el celular probablemente no encuentra tu horario, tus fotos ni lo que ofrecés, y termina eligiendo al que sí aparece.

Para empezar no hace falta invertir en publicidad. Una ficha de Google Maps completa, un WhatsApp Business con catálogo y una publicación por semana ya cambian cómo te ven. Son cosas que se hacen desde el teléfono y no tienen costo.$t$),
('resultado.n1.operacion', $t$Gran parte del trabajo diario se resuelve a mano: cobrar, anotar pedidos, controlar lo que queda, hacer las facturas. Funciona, pero depende de que alguien se acuerde de todo y le quita horas a atender y vender.

El primer salto es chico y se nota rápido: aceptar pagos con QR o link, facturar desde el celular y pasar los pedidos del cuaderno a una planilla simple. Conviene ordenar una cosa por vez y sostenerla antes de sumar otra.$t$),
('resultado.n1.datos', $t$Muchas decisiones se toman por intuición: qué comprar, qué precio poner, qué conviene ofrecer. La experiencia vale mucho, pero sin números a mano es difícil saber qué deja ganancia y qué solo da trabajo.

Alcanza con empezar a registrar lo básico: cuánto entra, cuánto sale y qué se vende más. Con un mes de anotaciones ordenadas ya aparecen respuestas. Preguntarles a tus clientes qué opinan completa lo que los números no muestran.$t$),
('resultado.n1.personas', $t$El negocio depende mucho de lo que cada uno recuerda y de los mensajes que van y vienen por el teléfono personal. Además, si las cuentas importantes tienen solo una contraseña, un robo o un olvido puede dejarte sin WhatsApp o sin redes justo cuando más los necesitás.

Empezá por proteger: activá la verificación en dos pasos hoy mismo. Después acordá un lugar único donde anotar tareas y pedidos, aunque sea una lista compartida. Con eso se pierden menos cosas en el camino.$t$),
('resultado.n2.clientes', $t$Tu negocio ya usa algunas herramientas, pero tus clientes todavía no te encuentran ni te contactan con facilidad. Puede que tengas redes o WhatsApp, y que estén desactualizados, incompletos o respondidos cuando se puede.

Ahí hay una oportunidad concreta: que la información esté al día en todos lados, que el catálogo evite repetir lo mismo diez veces y que las respuestas rápidas sostengan la atención cuando estás ocupado. Cada consulta que se responde a tiempo es una venta que no se enfría.$t$),
('resultado.n2.operacion', $t$Ya diste algunos pasos digitales, pero la operación diaria todavía se apoya en tareas que se repiten: pasar datos de un lado a otro, revisar el stock a ojo, armar comprobantes al final del día.

Cuando cobros, facturación y pedidos quedan registrados en el momento, se reducen los errores y deja de hacer falta reconstruir todo después. Mirá cuál de esas tareas te lleva más tiempo y empezá por esa.$t$),
('resultado.n2.datos', $t$Tenés herramientas en marcha y cada una guarda información, pero casi no se usa para decidir. Es común saber cuánto se vendió y no saber cuánto quedó, o qué producto sostiene el negocio.

Una revisión mensual de ventas, gastos y margen, aunque sea en una planilla, cambia la conversación. Sumá una encuesta corta a tus clientes y vas a tener dos miradas: qué pasa con tus números y por qué.$t$),
('resultado.n2.personas', $t$Hay herramientas dando vueltas, pero cada persona las usa a su manera. Lo importante termina en chats personales y, cuando alguien falta, cuesta saber en qué quedó cada cosa.

Conviene acordar reglas simples: dónde se anota un pedido, quién responde y cómo se avisa que está listo. Sumá la verificación en dos pasos en las cuentas del negocio. Con ese orden, incorporar herramientas nuevas después es mucho más fácil.$t$),
('resultado.n3.clientes', $t$Tu negocio tiene una base digital que ya rinde. Lo que más puede mejorar es el camino del cliente: cómo te descubre, cómo pregunta y cuánto tarda en recibir respuesta.

Revisá ese recorrido como si fueras un cliente nuevo. Buscate en Google, escribí a tu propio WhatsApp fuera de horario, mirá tu última publicación. Los huecos que encuentres son ventas que hoy dependen de la paciencia del otro. Con respuestas automáticas, catálogo al día y presencia constante se cubren en buena parte.$t$),
('resultado.n3.operacion', $t$Lo básico está en marcha y lo digital ya forma parte del día a día. La traba suele estar en la operación: sistemas que no se hablan, datos que se cargan dos veces y controles que todavía se hacen a mano.

El paso siguiente no es sumar más aplicaciones, sino conectar lo que ya tenés. Dibujá en una hoja el recorrido de un pedido, desde que entra hasta que se cobra. Donde haya que copiar, preguntar o buscar, ahí se está yendo tiempo.$t$),
('resultado.n3.datos', $t$Tu negocio funciona con herramientas digitales y genera información todos los días. Falta aprovecharla: elegir pocos números que importen y mirarlos siempre en la misma fecha.

Podés arrancar con cuatro: ventas del mes, margen, productos más vendidos y consultas que terminan en compra. Con eso se decide mejor qué reponer, qué promocionar y qué dejar de ofrecer. Escuchar a tus clientes de forma ordenada te muestra además lo que todavía no estás viendo.$t$),
('resultado.n3.personas', $t$Las herramientas están y el negocio responde, pero mucho conocimiento sigue en la cabeza de pocas personas. Eso hace difícil delegar, tomarse unos días o sumar a alguien nuevo.

Escribir cómo se hacen las tareas frecuentes, usar un tablero compartido y cuidar los accesos da tranquilidad y margen para crecer. La inteligencia artificial puede ayudar a redactar respuestas, publicaciones o instructivos, una vez que está claro cómo se trabaja.$t$),
('resultado.n4.clientes', $t$Tu negocio está bien organizado puertas adentro. Donde hay más para ganar es hacia afuera: que lo que hacés bien se note y que cada consulta tenga seguimiento.

Pensá en el cliente que preguntó y no compró, o en el que compró una vez y no volvió. Registrar esas consultas, volver a escribir con un motivo concreto y pedir reseñas a quienes quedaron conformes suele rendir más que publicar más seguido.$t$),
('resultado.n4.operacion', $t$Tenés buena parte del negocio ordenada y con registro. Lo que queda por pulir está en la operación: los últimos pasos manuales, las excepciones y las tareas que solo una persona sabe resolver.

Buscá lo que se repite todas las semanas siguiendo siempre la misma regla, como avisos, reposición o conciliación de cobros. Son buenos candidatos para automatizar. Antes de automatizar, simplificá: un proceso confuso, hecho más rápido, sigue siendo confuso.$t$),
('resultado.n4.datos', $t$Tu negocio trabaja con orden y deja datos en cada paso. El siguiente salto es pasar de mirar lo que pasó a anticiparse: qué se va a vender, cuándo conviene comprar y qué clientes se están alejando.

Para eso sirve reunir la información en un solo tablero, compararla mes contra mes y definir de antemano qué vas a hacer cuando un número cambie. Un dato que no modifica ninguna decisión es solo un adorno.$t$),
('resultado.n4.personas', $t$Los procesos principales están encaminados. Lo que puede frenar el próximo crecimiento es cómo se coordina el equipo: quién decide qué, cómo se transmite lo aprendido y qué tan protegidos están los accesos.

Revisá quién tiene cada contraseña, qué pasa si alguien se va y cuánto tarda en rendir una persona nueva. Instructivos cortos, roles claros y un uso acordado de la inteligencia artificial hacen que el negocio dependa menos de que estés en todo.$t$),
('resultado.n5.clientes', $t$Tu negocio está entre los más avanzados en lo digital. Dentro de ese nivel, el frente con más margen es la relación con tus clientes.

Ya no se trata de estar presente sino de conocerlos mejor: qué compran juntos, cada cuánto vuelven, por dónde prefieren que los contactes. Con esa información podés hablarle distinto a cada grupo y medir qué acciones traen ventas y cuáles solo traen visitas.$t$),
('resultado.n5.operacion', $t$Tu negocio está entre los más avanzados en lo digital. Si algo queda por ganar, está en la operación: integraciones que todavía requieren una mano y controles que podrían avisar solos.

Conviene medir tiempos de punta a punta, no tarea por tarea, y revisar qué pasa cuando un sistema falla o se corta internet. La robustez, con respaldos y un plan simple para seguir atendiendo, vale tanto como la velocidad.$t$),
('resultado.n5.datos', $t$Tu negocio está entre los más avanzados en lo digital. El desafío ahora es que los datos sostengan decisiones cada vez más finas.

Podés probar cambios de a uno y comparar resultados, proyectar la demanda según la temporada y cruzar lo que dicen los números con lo que dicen tus clientes. También vale revisar la calidad de lo que se carga: un buen análisis sobre datos incompletos lleva a conclusiones equivocadas.$t$),
('resultado.n5.personas', $t$Tu negocio está entre los más avanzados en lo digital. Lo que sostiene ese nivel en el tiempo son las personas: que el equipo entienda las herramientas, proponga mejoras y pueda trabajar sin depender de uno solo.

Reservá un momento fijo para aprender y revisar cómo se usa la inteligencia artificial: qué datos se pueden compartir, quién verifica lo que produce y en qué tareas ahorra tiempo de verdad. Mantené al día los accesos y los permisos de cada uno.$t$),
('caso.clientes', $t$Ejemplo ilustrativo: una rotisería respondía los pedidos por WhatsApp cuando podía. Armó un catálogo con precios, sumó respuestas rápidas y completó su ficha de Google Maps. En dos meses dejó de repetir el menú a mano y las consultas sin responder bajaron de 20 a 4 por semana.$t$),
('caso.operacion', $t$Ejemplo ilustrativo: una ferretería anotaba el stock en un cuaderno y hacía las facturas al cierre. Pasó a registrar cada venta en el momento, con una planilla y facturación desde el celular. El cierre del día pasó de una hora y media a veinte minutos.$t$),
('caso.datos', $t$Ejemplo ilustrativo: una tienda de ropa compraba según lo que recordaba haber vendido. Empezó a anotar ventas por producto y a revisarlas una vez por mes. Descubrió que cinco artículos explicaban la mitad de la facturación y dejó de reponer los que casi no salían.$t$),
('caso.personas', $t$Ejemplo ilustrativo: en un centro de estética los turnos vivían en el teléfono personal de la dueña. Pasaron a una agenda compartida y activaron la verificación en dos pasos. El equipo confirma turnos sin consultarla y las cuentas del negocio quedaron protegidas.$t$)
) as v (clave, texto)
where c.actividad = 'diagnostico' and c.clave = v.clave;
