-- Textos del reporte para el municipio: interpretación, acciones y propuesta por rubro. Editables en Contenidos → Reporte.
update public.contenidos set valor = (valor - 'seguimiento') || $json${
  "jornada": "Cada participante revisó su propio negocio: se buscó en Google como lo haría un cliente, respondió sobre doce prácticas cotidianas y estimó cuánto le cuesta lo que todavía hace a mano. Este informe resume lo que apareció, sin identificar a nadie.",
  "significa": {
    "p1": "Quien busca desde afuera, un vecino nuevo o un turista, no encuentra el comercio o encuentra datos viejos, y la venta se va a otro lado.",
    "p2": "Las consultas llegan por WhatsApp pero se atienden a mano, una por una, y muchas quedan sin respuesta.",
    "p3": "La oferta local circula poco: los vecinos compran lo que ven.",
    "p4": "Se pierden ventas de quienes no llevan efectivo, en especial visitantes.",
    "p5": "Se dedica tiempo a trámites que podrían resolverse en minutos desde el celular.",
    "p6": "Faltantes y sobrantes se descubren tarde, con plata inmovilizada en mercadería.",
    "p7": "Se compra y se promociona por intuición, no por lo que realmente se vende.",
    "p8": "Los problemas se conocen cuando el cliente ya no vuelve.",
    "p9": "Sin revisar números, un negocio puede vender mucho y ganar poco sin advertirlo.",
    "p10": "El negocio depende de la memoria del dueño y cuesta sumar o delegar personal.",
    "p11": "Una cuenta robada puede dejar al comercio sin su WhatsApp o sus redes de un día para otro.",
    "p12": "Hay herramientas gratuitas que ahorran horas y todavía no se están aprovechando."
  },
  "cortas": {
    "p1": "Completar la ficha en Google Maps",
    "p2": "Configurar WhatsApp Business",
    "p3": "Armar un calendario de publicaciones",
    "p4": "Habilitar cobros con QR y tarjeta",
    "p5": "Pasar a facturación electrónica",
    "p6": "Llevar stock y pedidos en planilla",
    "p7": "Identificar lo que más se vende",
    "p8": "Preguntar a los clientes con una encuesta",
    "p9": "Revisar ventas, gastos y margen cada mes",
    "p10": "Ordenar tareas del equipo",
    "p11": "Activar la verificación en dos pasos",
    "p12": "Usar inteligencia artificial en tareas concretas"
  },
  "rubros": {
    "comercio": "Jornada de vidriera digital: ficha en el mapa, catálogo en WhatsApp y control de los productos que más rotan, antes de las fechas fuertes de venta.",
    "gastronomia": "Trabajar con bares y restaurantes la carta digital con precios al día, las reseñas, los pedidos por WhatsApp y el costo de cada plato.",
    "turismo": "Revisar con alojamientos y prestadores cómo aparecen para quien planifica un viaje: mapa, fotos, reseñas, reservas y medios de pago.",
    "profesionales": "Encuentros sobre agenda de turnos, respuesta de consultas, presencia en buscadores y resguardo de la información de clientes.",
    "oficios": "Ayudar a que quienes ofrecen oficios se encuentren fácil, presupuesten por WhatsApp, cobren sin efectivo y registren sus trabajos.",
    "salud": "Trabajar turnos y recordatorios, ficha en el mapa, reseñas y cuidado de los datos de quienes se atienden.",
    "industria": "Acompañar el registro de producción, stock de insumos y costos, y la presencia ante compradores de otras localidades.",
    "agro": "Encuentros sobre registro de costos y producción, venta directa por WhatsApp y cobros digitales.",
    "otro": "Relevar en un encuentro corto qué necesita este grupo y sumarlo a las actividades comunes de mapa, cobros y números.",
    "_resto": "Sumar a estos comercios a las actividades comunes: mapa, WhatsApp, cobros y números básicos."
  },
  "lecturas": {
    "sala": "De las personas que se sumaron, el {finalizacion} completó la actividad.",
    "perfil": "El rubro con más presencia fue {rubro_principal}. En conjunto, los negocios presentes representan al menos {puestos} puestos de trabajo.",
    "niveles": "El índice promedio fue {indice} sobre 100, que corresponde al nivel {nivel}. Hay lo básico para avanzar, con diferencias grandes entre un negocio y otro.",
    "frentes": "El frente con más margen de mejora es {frente}; el más desarrollado es {frente_fuerte}.",
    "practicas": "La práctica más extendida es “{practica_mas}” y la menos extendida, “{practica_menos}”. Las de abajo son las que más rinde trabajar en conjunto.",
    "busqueda": "Al buscarse por lo que vende, el {no_aparecen} no apareció. Cada negocio que no aparece es una compra que puede irse de la localidad.",
    "quienes": "Las diferencias por tamaño y localidad ayudan a decidir dónde y para quién organizar cada actividad.",
    "costos": "Entre tareas hechas a mano y consultas sin responder, los negocios presentes estiman {costo} por mes. Es plata y tiempo que hoy no vuelven a la economía local.",
    "dispersion": "Cada punto es un negocio, sin identificar: hacia la derecha, mayor índice; hacia arriba, mayor costo mensual estimado.",
    "comparacion": "El índice de este grupo fue {indice}; el promedio de todos los diagnósticos realizados es {promedio_general}.",
    "rubro_plan": "Cada rubro necesita cosas distintas. Estas son sus tres faltas principales y qué hacer con ellas.",
    "plan": "Las acciones se ordenan por la cantidad de negocios que alcanzan. Repetir la medición al año permite mostrar cuánto se avanzó.",
    "recorrido": "En {localidad} ya participaron {personas_localidad} personas en {eventos_localidad} jornadas."
  }
}$json$::jsonb
where actividad = 'diagnostico' and clave = 'reporte';

update public.contenidos set valor = (valor - 'seguimiento') || $json${
  "jornada": "Con un caso de práctica, cada participante vivió una visita como cliente y vio cuánto cambia la opinión según la experiencia. Después respondió sobre su propio negocio: eso es lo que resume este informe, sin identificar a nadie.",
  "nombres": {
    "preguntan": "Les pregunta a sus clientes qué opinan",
    "resenas": "Lee y responde las reseñas",
    "cambios": "Hizo cambios por lo que dijo un cliente"
  },
  "significa": {
    "preguntan": "Los problemas se conocen tarde: el cliente que se va rara vez avisa por qué.",
    "resenas": "Quien busca desde afuera lee opiniones sin respuesta y elige otro lugar.",
    "cambios": "La opinión de los clientes no está llegando a las decisiones del negocio."
  },
  "cortas": {
    "preguntan": "Empezar con una encuesta corta a clientes",
    "resenas": "Pedir y responder reseñas",
    "cambios": "Elegir una mejora por mes a partir de lo que dicen"
  },
  "acciones": {
    "preguntan": "Ofrecer a los comercios un modelo de encuesta corta y un encuentro para ponerlo en marcha con un código QR en el mostrador.",
    "resenas": "Organizar un encuentro sobre reseñas en Google: cómo pedirlas, cómo responderlas y cómo usar lo que dicen.",
    "cambios": "Acompañar a los comercios para que revisen cada mes lo que dijeron sus clientes y elijan una mejora concreta."
  },
  "rubros": {
    "comercio": "Encuesta en el mostrador con código QR y seguimiento de lo que el cliente pidió y no encontró.",
    "gastronomia": "Trabajar tiempos de espera, atención y reseñas: es el rubro donde la opinión pública pesa más.",
    "turismo": "Programa de reseñas y respuesta a visitantes, que deciden a la distancia según lo que otros contaron.",
    "profesionales": "Encuesta breve después de cada atención y pedido de reseña a quienes quedaron conformes.",
    "oficios": "Pedir la opinión al terminar cada trabajo y mostrarla: la recomendación es su principal publicidad.",
    "salud": "Consulta anónima sobre turnos, espera y trato, y respuesta cuidada a las reseñas.",
    "industria": "Consulta periódica a compradores y distribuidores sobre plazos, calidad y entrega.",
    "agro": "Registrar qué piden quienes compran en forma directa y qué los hace volver.",
    "otro": "Sumarlos a una encuesta común y revisar juntos los resultados.",
    "_resto": "Sumar a estos comercios a las actividades comunes de encuestas y reseñas."
  },
  "lecturas": {
    "sala": "De las personas que se sumaron, el {finalizacion} completó la actividad.",
    "perfil": "El rubro con más presencia fue {rubro_principal}.",
    "situacion": "Escuchar al cliente es gratis y es la forma más rápida de saber qué corregir. Lo que falta no es dinero sino método.",
    "previo": "{previo_n} de los participantes ya habían hecho el diagnóstico digital, con un índice promedio de {previo_indice} sobre 100.",
    "rubro_plan": "Cada rubro escucha de manera distinta. Esto es lo que falta en cada uno y qué hacer.",
    "plan": "Las acciones se ordenan por la cantidad de negocios que alcanzan. Una nueva medición muestra cuánto se avanzó.",
    "recorrido": "En {localidad} ya participaron {personas_localidad} personas en {eventos_localidad} jornadas."
  }
}$json$::jsonb
where actividad = 'satisfaccion' and clave = 'reporte';

update public.contenidos set valor = (valor - 'seguimiento') || $json${
  "jornada": "Con un caso de práctica, cada participante tomó decisiones primero solo con las ventas y después con más información, y comprobó cuánto cambian. Después respondió sobre su propio negocio: eso es lo que resume este informe, sin identificar a nadie.",
  "nombres": {
    "ganancia": "Sabe qué producto le deja más ganancia",
    "costo": "Revisó el costo de lo que más vende",
    "parada": "Sabe cuánta plata tiene en mercadería parada"
  },
  "significa": {
    "ganancia": "Se puede estar empujando lo que más sale y menos deja, y trabajar más para ganar lo mismo.",
    "costo": "Con costos que se mueven, un precio sin revisar puede estar perdiendo plata en cada venta.",
    "parada": "Hay capital quieto en estantes y depósitos que podría estar moviendo el negocio."
  },
  "cortas": {
    "ganancia": "Calcular cuánto deja cada producto",
    "costo": "Revisar costos y precios cada mes",
    "parada": "Controlar el stock que casi no sale"
  },
  "acciones": {
    "ganancia": "Ofrecer talleres para calcular cuánto deja cada producto o servicio, no solo cuánto se vende.",
    "costo": "Promover una revisión periódica de costos y precios, con encuentros prácticos en los momentos de mayor variación.",
    "parada": "Trabajar con los comercios el control de stock, para detectar la mercadería que casi no sale y liberar esa plata."
  },
  "rubros": {
    "comercio": "Taller de rotación y margen por producto, y plan para sacar la mercadería parada antes de cada temporada.",
    "gastronomia": "Costear los platos de la carta y revisar qué se promociona según lo que deja, no solo lo que sale.",
    "turismo": "Calcular el costo por noche o por servicio y definir precios por temporada.",
    "profesionales": "Calcular cuánto deja cada servicio según el tiempo que lleva y revisar honorarios.",
    "oficios": "Armar presupuestos con costo de materiales y horas, y registrar cada trabajo.",
    "salud": "Revisar rentabilidad por servicio y control de insumos y vencimientos.",
    "industria": "Costeo de producción, control de insumos y detección de stock sin salida.",
    "agro": "Registro de costos por producto y campaña, para decidir qué conviene producir y vender.",
    "otro": "Un encuentro sobre números básicos con ejemplos de sus propios negocios.",
    "_resto": "Sumar a estos comercios a los talleres comunes de costos y stock."
  },
  "lecturas": {
    "sala": "De las personas que se sumaron, el {finalizacion} completó la actividad.",
    "perfil": "El rubro con más presencia fue {rubro_principal}.",
    "situacion": "En la práctica, el {cambiaron} cambió al menos una decisión al tener más información. En el negocio propio, decidir sin esos datos tiene el mismo efecto.",
    "previo": "{previo_n} de los participantes ya habían hecho el diagnóstico digital, con un índice promedio de {previo_indice} sobre 100.",
    "rubro_plan": "Cada rubro tiene sus propios puntos ciegos. Esto es lo que falta en cada uno y qué hacer.",
    "plan": "Las acciones se ordenan por la cantidad de negocios que alcanzan. Una nueva medición muestra cuánto se avanzó.",
    "recorrido": "En {localidad} ya participaron {personas_localidad} personas en {eventos_localidad} jornadas."
  }
}$json$::jsonb
where actividad = 'decidir' and clave = 'reporte';
