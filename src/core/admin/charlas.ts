// La presentación de cada curso: diapositivas con la actividad en vivo intercalada.
// Cada paso es una diapositiva o una vista del proyector. "nota" es lo que ve el capacitador en su celular.
// Las cifras llevan su fuente: no cambiar un número sin cambiar la fuente.

export type Diapo =
  | { tipo: "portada"; sobre: string; titulo: string; texto?: string }
  | { tipo: "frase"; sobre: string; titulo: string; texto?: string }
  | { tipo: "lista"; sobre: string; titulo: string; puntos: string[]; fuente?: string }
  | { tipo: "tarjetas"; sobre: string; titulo: string; tarjetas: { titulo: string; texto: string }[]; fuente?: string }
  | { tipo: "cifra"; sobre: string; cifra: string; texto: string; fuente: string; grafico?: "anillo" | "cien" }
  // La última: muestra el QR de la pregunta de cierre.
  | { tipo: "despedida"; sobre: string; titulo: string; texto?: string }
  | { tipo: "mito"; sobre: string; mito: string; realidad: string }
  | { tipo: "notas"; sobre: string; titulo: string; grupos: { nombre: string; notas: number[] }[]; texto?: string }
  | { tipo: "dona"; sobre: string; titulo: string; centro: [string, string]; partes: [string, number, string][]; texto?: string }
  // Cada columna: nombre, lo que cuesta y lo que queda.
  | { tipo: "columnas"; sobre: string; titulo: string; columnas: [string, number, number][]; texto?: string };

export type Paso = { id?: string; nota: string[] } & (Diapo | { tipo: "vista"; vista: string; titulo: string });

// Primero el QR, solo; la despedida va en la diapositiva siguiente, cuando ya escanearon.
const escaneo: Paso = {
  id: "valoracion",
  tipo: "despedida",
  sobre: "Antes de guardar el teléfono",
  titulo: "¿Cuánto te sirvió?",
  nota: [
    "Pedir que escaneen: es una sola pregunta sobre la jornada.",
    "Dar un minuto. No despedirse todavía.",
  ],
};

const gracias: Paso = {
  id: "gracias",
  tipo: "frase",
  sobre: "Para terminar",
  titulo: "Gracias",
  texto: "Nos quedamos un rato por si quieren charlar.",
  nota: [
    "No ofrecer servicios ni precios desde el frente.",
    "Dejar el evento abierto hasta que se vaya el último; finalizarlo al terminar el día.",
  ],
};

const corte = (texto: string): Paso => ({
  id: "break",
  tipo: "frase",
  sobre: "Break · 15 minutos",
  titulo: "Cortamos un rato",
  texto,
  nota: ["Conversar de a uno: escuchar, sin ofrecer nada.", "Anotar quién contó un problema concreto."],
});

const unaSolaCosa: Paso = {
  id: "decision",
  tipo: "lista",
  sobre: "Antes de irse",
  titulo: "Una sola cosa, este mes",
  puntos: ["¿Qué voy a cambiar?", "¿Quién lo va a hacer?", "¿Para cuándo?"],
  nota: ["Dar unos minutos para escribir. Sin responsable y fecha, todavía es un deseo.", "Que otro pueda ver si se hizo: «mejorar la atención» no alcanza.", "No corregir ni resolver: cómo hacerlo queda para cada uno."],
};

const diagnostico: Paso[] = [
  {
    id: "inicio",
    tipo: "portada",
    sobre: "Capacitación",
    titulo: "¿Qué tan digital es tu negocio?",
    texto: "Si te encuentran, cómo cobrás y cuánto perdés haciendo todo a mano.",
    nota: [
      "Agradecer y presentarse en dos frases cada uno.",
      "Contar el recorrido: unas ideas, después responden, miramos juntos qué salió y cerramos con un paso concreto.",
      "Aclarar: nadie va a ver en pantalla datos de un negocio en particular.",
    ],
  },
  {
    id: "que-es",
    tipo: "frase",
    sobre: "Transformación digital",
    titulo: "No es comprar un programa",
    texto: "Es que el negocio funcione mejor: que no se escapen clientes, que no se pierdan horas y que las decisiones no se tomen a ojo.",
    nota: [
      "La tecnología es el medio. El fin es vender mejor, trabajar con menos desorden y saber qué pasa.",
      "Un negocio puede tener cinco aplicaciones y seguir igual de desordenado.",
      "Pregunta al aire: ¿qué tarea repiten todos los días y les gustaría no hacer más?",
    ],
  },
  {
    tipo: "tarjetas",
    sobre: "Tres escalones",
    titulo: "No es todo lo mismo",
    tarjetas: [
      { titulo: "1 · Pasar a digital", texto: "Lo que estaba en papel queda en el celular: una foto del cuaderno, una lista de precios en un archivo." },
      { titulo: "2 · Ordenar el proceso", texto: "La venta se registra cuando ocurre y el dato sirve para el stock, la factura y las compras." },
      { titulo: "3 · Decidir distinto", texto: "Se mira qué deja ganancia, quién vuelve y qué conviene dejar de hacer." },
    ],
    nota: [
      "El primer escalón solo cambia el soporte. El valor aparece en el segundo y el tercero.",
      "Ejemplo: sacarle una foto a la libreta de fiados no es lo mismo que saber cuánto le deben hoy.",
      "Nadie salta del papel a la inteligencia artificial: primero se ordena.",
    ],
  },
  {
    id: "cifras",
    tipo: "cifra",
    sobre: "El cliente ya está conectado",
    cifra: "85,6%",
    grafico: "anillo",
    texto: "de los hogares de Misiones tiene celular con internet.",
    fuente: "INDEC, Censo 2022, resultados definitivos. Con internet en la vivienda: 61,4% de los hogares.",
    nota: [
      "La pregunta ya no es si los clientes usan internet, sino qué encuentran cuando buscan.",
      "El dato es de toda la provincia y de 2022: no decir que es de esta localidad ni de este año.",
    ],
  },
  {
    tipo: "cifra",
    sobre: "Antes de ir al local",
    cifra: "85%",
    grafico: "cien",
    texto: "buscó información en internet antes de comprar en una tienda física.",
    fuente: "CACE, Estudio Anual de Comercio Electrónico 2025. Encuesta a compradores online que además compraron en locales.",
    nota: [
      "Vender en el local y estar en internet no compiten: lo digital lleva gente al mostrador.",
      "Ser honestos: la encuesta es a gente que ya compra online, no a toda la población.",
      "Preguntar: ¿quién buscó algo en el celular antes de salir a comprarlo esta semana?",
    ],
  },
  {
    tipo: "cifra",
    sobre: "También cambió cómo se paga",
    cifra: "117 millones",
    texto: "de pagos con QR por transferencia en un solo mes en Argentina: 67,5% más que un año antes.",
    fuente: "Banco Central (BCRA), Informe de Pagos Minoristas, agosto de 2026.",
    nota: [
      "El hábito ya cambió, con o sin nuestro negocio.",
      "No es cuestión de aceptar todo: es mirar comisiones, plazos y qué pide la clientela.",
    ],
  },
  {
    id: "mitos",
    tipo: "mito",
    sobre: "Mito 1",
    mito: "“Esto es para empresas grandes.”",
    realidad: "En un negocio chico cada hora y cada venta pesan más. Y muchas herramientas para empezar son gratuitas.",
    nota: [
      "La ficha de Google, WhatsApp Business y una planilla no tienen costo de licencia.",
      "La ventaja del chico: decide hoy y lo cambia hoy, sin pedir permiso a nadie.",
    ],
  },
  {
    tipo: "mito",
    sobre: "Mito 2",
    mito: "“Acá nos conocemos todos, no hace falta.”",
    realidad: "El que ya los conoce vuelve. El que llega de afuera, el que se mudó o el que busca otra cosa primero mira el celular.",
    nota: [
      "No discutir el valor del trato personal: es una fortaleza.",
      "Lo digital no lo reemplaza; hace que más gente llegue hasta ese trato.",
      "Los más jóvenes buscan antes de preguntar.",
    ],
  },
  {
    tipo: "mito",
    sobre: "Mito 3",
    mito: "“No tengo tiempo.”",
    realidad: "El tiempo ya se está gastando: en repetir precios, buscar papeles y pasar datos dos veces.",
    nota: [
      "Hoy van a ver cuántas horas por semana calcula la sala en tareas repetidas.",
      "Se empieza por una sola cosa, no por todo.",
    ],
  },
  {
    tipo: "mito",
    sobre: "Mito 4",
    mito: "“Ya estoy: tengo Instagram y WhatsApp.”",
    realidad: "Tener la cuenta es abrir la puerta. Falta responder a tiempo, tener la información al día y saber qué resultó.",
    nota: [
      "Preguntar: ¿cuántos mensajes quedaron sin responder esta semana?",
      "Una cuenta abandonada transmite que el negocio está abandonado.",
    ],
  },
  {
    id: "recepcion",
    tipo: "vista",
    vista: "recepcion",
    titulo: "Código QR: responden",
    nota: [
      "Que se busquen por lo que venden, no por el nombre, y vuelvan al formulario.",
      "Responder con lo que pasa hoy, no con lo que quisieran.",
      "Recorrer la sala ayudando. No avanzar hasta que responda la mayoría.",
    ],
  },
  {
    id: "panorama",
    tipo: "vista",
    vista: "panorama",
    titulo: "La foto de la sala",
    nota: [
      "El índice no es una nota: es un punto de partida.",
      "Hacer una pausa después de mostrar el monto. ¿Les sorprende?",
    ],
  },
  {
    tipo: "tarjetas",
    sobre: "Que te encuentren",
    titulo: "Cómo ordena Google los negocios cercanos",
    tarjetas: [
      { titulo: "Relevancia", texto: "Si lo que dice tu ficha coincide con lo que la persona busca." },
      { titulo: "Distancia", texto: "Qué tan cerca está tu negocio de quien busca." },
      { titulo: "Popularidad", texto: "Qué tan conocido es: reseñas, respuestas, menciones." },
    ],
    fuente: "Ayuda de Perfil de Negocio de Google. Google aclara que no se puede pagar por un mejor lugar en estos resultados.",
    nota: [
      "La distancia no se cambia. La información completa y las reseñas sí dependen de cada uno.",
      "Los anuncios pagos son otra cosa y aparecen marcados.",
    ],
  },
  {
    id: "busqueda",
    tipo: "vista",
    vista: "busqueda",
    titulo: "¿Te encuentran?",
    nota: [
      "Quien no aparece no perdió contra la competencia: ni entró en la comparación.",
      "Mostrar Google Maps con un rubro elegido antes. No buscar negocios de la sala sin permiso.",
    ],
  },
  {
    tipo: "cifra",
    sobre: "Lo que dicen de vos",
    cifra: "5 a 9%",
    texto: "más de facturación por cada estrella adicional de puntaje, en restaurantes independientes.",
    fuente: "M. Luca, Harvard Business School: restaurantes del estado de Washington (EE. UU.) en Yelp.",
    nota: [
      "Es un estudio de Estados Unidos y de restaurantes: sirve para mostrar que las reseñas mueven plata, no para prometer ese número.",
      "En cadenas el efecto casi no existió: pesa más en el negocio independiente.",
    ],
  },
  {
    tipo: "mito",
    sobre: "La pregunta de siempre",
    mito: "“¿Cuánto más voy a vender si estoy en internet?”",
    realidad: "No hay un porcentaje honesto que sirva para todos. Lo que sí se puede: medir tu punto de partida y comparar.",
    nota: [
      "Desconfiar de quien promete un porcentaje sin conocer el negocio.",
      "Por eso empezamos midiendo.",
    ],
  },
  {
    id: "cuatro",
    tipo: "tarjetas",
    sobre: "El negocio desde cuatro lados",
    titulo: "Los cuatro frentes",
    tarjetas: [
      { titulo: "Clientes", texto: "Cómo te encuentran, te escriben y te recuerdan." },
      { titulo: "Operación", texto: "Cómo cobrás, facturás y controlás lo que hay." },
      { titulo: "Datos", texto: "Qué se vende, qué opinan y cuánto queda." },
      { titulo: "Personas", texto: "Cómo se organiza el equipo y cómo se cuidan las cuentas." },
    ],
    nota: ["Ninguno funciona solo: cobrar con QR sirve poco si después nadie sabe qué se vendió."],
  },
  {
    id: "frentes",
    tipo: "vista",
    vista: "frentes",
    titulo: "Frentes de la sala",
    nota: ["Abrir el tema más flojo desde la Guía: pregunta primero, después la idea y el ejemplo."],
  },
  corte("Piensen cuál es la tarea que más tiempo les come."),
  {
    id: "datos",
    tipo: "tarjetas",
    sobre: "Para qué sirven los datos",
    titulo: "Tres datos que cambian decisiones",
    tarjetas: [
      { titulo: "Ventas", texto: "Qué sale, cuándo y qué deja. Sirve para comprar y promocionar sin adivinar." },
      { titulo: "Clientes", texto: "Quién vuelve, qué pide y por qué se fue. Sirve para no perderlo." },
      { titulo: "Números del mes", texto: "Cuánto entró, cuánto salió y cuánto quedó. Sirve para saber si crecer o frenar." },
    ],
    nota: [
      "Dato no es un informe complicado: es anotar siempre lo mismo, del mismo modo.",
      "Vender más no es lo mismo que ganar más.",
      "La memoria recuerda lo llamativo, no lo frecuente.",
      "Los datos de clientes son de ellos: se piden con permiso, se cuidan y se borran si lo piden (Ley 25.326).",
    ],
  },
  {
    id: "temas",
    tipo: "vista",
    vista: "frentes",
    titulo: "Los dos temas que siguen",
    nota: ["Seguir el orden de la Guía. Si hay debate, quedarse en un tema y hacerlo bien."],
  },
  {
    id: "costo",
    tipo: "vista",
    vista: "costo",
    titulo: "Lo que cuesta no cambiar",
    nota: [
      "Es una estimación hecha con lo que cada uno cargó.",
      "No todo se recupera ni de golpe. ¿Cuánto de esto quieren seguir pagando?",
    ],
  },
  {
    id: "empezar",
    tipo: "lista",
    sobre: "Por dónde empiezo",
    titulo: "Una sola cosa, este mes",
    puntos: ["¿Qué voy a cambiar?", "¿Quién lo va a hacer?", "¿Para cuándo?", "¿Cómo voy a saber si funcionó?"],
    nota: [
      "Abrir el informe propio y mirar el frente más flojo. Dar 4 minutos para escribir.",
      "Sin responsable y fecha, todavía es un deseo.",
      "Que otro pueda ver si se hizo: «mejorar la atención» no alcanza.",
    ],
  },
  {
    id: "cierre",
    tipo: "lista",
    sobre: "Para llevarse",
    titulo: "Tres ideas",
    puntos: [
      "Primero se ordena, después se suman herramientas.",
      "Lo que no se mide se discute de memoria.",
      "Empezar chico y sostenerlo vale más que arrancar con todo.",
    ],
    nota: [
      "Hoy vieron dónde están. Sin eso no se puede decidir hacia dónde ir.",
      "Cambiarlo lleva orden: decidir por dónde empezar, sostenerlo cuando aparece el día a día y medir.",
      "El informe queda en el enlace del celular.",
    ],
  },
  escaneo,
  gracias,
];

const satisfaccion: Paso[] = [
  {
    id: "inicio",
    tipo: "portada",
    sobre: "Capacitación",
    titulo: "Qué piensan tus clientes",
    texto: "Por qué alguien deja de volver sin quejarse.",
    nota: ["Agradecer y presentarse.", "Pregunta a mano alzada: ¿quién sabe por qué dejó de volver su último cliente perdido?"],
  },
  {
    id: "silencio",
    tipo: "frase",
    sobre: "El problema",
    titulo: "El que se va, casi nunca avisa",
    texto: "No reclama ni discute. Simplemente compra en otro lado.",
    nota: [
      "Pedir que piensen en un lugar al que no volvieron: ¿lo dijeron?",
      "Que no haya quejas no significa que estén conformes.",
    ],
  },
  {
    tipo: "tarjetas",
    sobre: "Por qué preguntar",
    titulo: "Lo que se gana escuchando",
    tarjetas: [
      { titulo: "Corregir a tiempo", texto: "Saber qué falla antes de que se note en las ventas." },
      { titulo: "Invertir donde importa", texto: "Arreglar lo que molesta al cliente, no lo que uno imagina." },
      { titulo: "Cuidar lo que funciona", texto: "Saber qué valoran para no cambiarlo sin querer." },
    ],
    nota: ["Retener a quien ya compra suele ser más accesible que conseguir uno nuevo: decirlo como experiencia, sin cifras."],
  },
  {
    id: "mitos",
    tipo: "mito",
    sobre: "Mito 1",
    mito: "“Si algo anduviera mal, me lo dirían.”",
    realidad: "Decir algo incómodo en la cara cuesta, más todavía cuando se conocen. Por eso hay que dar un modo fácil de hacerlo.",
    nota: ["Preguntar: ¿alguna vez dijeron “todo bien” y no volvieron más?"],
  },
  {
    tipo: "mito",
    sobre: "Mito 2",
    mito: "“Ya sé lo que quieren, hace años que atiendo.”",
    realidad: "La experiencia sirve, pero escucha sobre todo al que habla. El callado queda afuera.",
    nota: ["No desmerecer la experiencia: los datos la ponen a prueba."],
  },
  {
    tipo: "mito",
    sobre: "Mito 3",
    mito: "“Las malas opiniones me perjudican.”",
    realidad: "La opinión existe igual. Una respuesta tranquila y concreta la lee todo el que venga después.",
    nota: [
      "Responder: agradecer, reconocer lo que pasó, decir qué se va a hacer y seguir en privado.",
      "Nunca discutir ni exponer datos del cliente.",
    ],
  },
  {
    id: "resenas",
    tipo: "cifra",
    sobre: "Las reseñas se leen",
    cifra: "97%",
    grafico: "anillo",
    texto: "de los consumidores consultados lee reseñas de negocios locales.",
    fuente: "BrightLocal, Local Consumer Review Survey 2026: encuesta en Estados Unidos.",
    nota: [
      "Es de Estados Unidos: aclararlo. Preguntar a la sala quién las lee acá.",
      "Google dice que responder opiniones muestra que se valora lo que dicen los clientes.",
    ],
  },
  {
    id: "recepcion",
    tipo: "vista",
    vista: "recepcion",
    titulo: "Código QR: hoy son clientes",
    nota: [
      "Leer la historia y responder como esa persona. No contar qué les tocó.",
      "Las tres preguntas finales son sobre el negocio propio y no se proyectan.",
    ],
  },
  {
    id: "panorama",
    tipo: "vista",
    vista: "panorama",
    titulo: "Lo que diría el dueño",
    nota: ["Si vieran solo este número, ¿se preocuparían?", "Todavía no mostrar los grupos."],
  },
  {
    tipo: "tarjetas",
    sobre: "La pregunta de recomendación",
    titulo: "De 0 a 10, ¿nos recomendarías?",
    tarjetas: [
      { titulo: "9 y 10", texto: "Recomiendan con ganas. Suman." },
      { titulo: "7 y 8", texto: "Conformes, sin entusiasmo. Ni suman ni restan." },
      { titulo: "0 a 6", texto: "No recomiendan y pueden hablar mal. Restan." },
    ],
    fuente: "Índice de recomendación neta (NPS), propuesto por F. Reichheld en Harvard Business Review, 2003.",
    nota: ["El resultado es % de 9 y 10 menos % de 0 a 6. Va de −100 a +100.", "Importa más cómo cambia en el tiempo que el número suelto."],
  },
  {
    id: "promedio-idea",
    tipo: "notas",
    sobre: "Un ejemplo",
    titulo: "Dos bares con el mismo promedio",
    grupos: [
      { nombre: "Bar A: todos ponen 3", notas: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3] },
      { nombre: "Bar B: la mitad 5, la mitad 1", notas: [5, 5, 5, 5, 5, 1, 1, 1, 1, 1] },
    ],
    texto: "Los dos promedian 3. En uno nadie se entusiasma; en el otro, la mitad no vuelve.",
    nota: ["Es un ejemplo inventado para explicar.", "El promedio resume; el detalle avisa."],
  },
  {
    id: "clientes",
    tipo: "vista",
    vista: "clientes",
    titulo: "El promedio engaña",
    nota: ["Pedir a uno de cada tipo que cuente su historia.", "¿Qué grupo habla más cuando sale del local?"],
  },
  {
    id: "aspectos",
    tipo: "vista",
    vista: "aspectos",
    titulo: "Dónde está el problema",
    nota: ["No se puede arreglar todo a la vez: esto ordena.", "Abrir el peor y mostrar la diferencia entre grupos."],
  },
  corte("Piensen en la última vez que se fueron molestos de un lugar y no dijeron nada."),
  {
    id: "momento",
    tipo: "tarjetas",
    sobre: "Escuchar bien",
    titulo: "Lo que hace útil una opinión",
    tarjetas: [
      { titulo: "En el momento", texto: "Cuando la experiencia está fresca, no un mes después." },
      { titulo: "Corto", texto: "Pocas preguntas. El tiempo del cliente vale." },
      { titulo: "Con respuesta", texto: "Alguien lee, decide qué hacer y se lo cuenta al cliente." },
      { titulo: "Con permiso", texto: "Se avisa para qué se usan los datos y se borran si lo piden." },
    ],
    nota: [
      "Quedarse en los criterios: no explicar cómo armar la encuesta.",
      "La Ley 25.326 pide informar para qué se juntan datos personales y permitir corregirlos o borrarlos.",
    ],
  },
  {
    id: "comentarios",
    tipo: "vista",
    vista: "comentarios",
    titulo: "Lo que el número no dice",
    nota: ["Revisar antes y ocultar los que no sumen.", "¿Cuál se podía resolver en el momento?"],
  },
  {
    id: "acciones",
    tipo: "vista",
    vista: "acciones",
    titulo: "Qué se pierde con lo peor",
    nota: ["Antes de mostrarlo: ¿qué se pierde ese bar por esto?", "Escuchar sin proponer soluciones."],
  },
  {
    id: "negocio",
    tipo: "lista",
    sobre: "Del bar a su negocio",
    titulo: "Cambien el bar por el suyo",
    puntos: ["¿Qué les preguntarían a sus clientes?", "¿En qué momento?", "¿Quién leería las respuestas?", "¿Qué harían con una mala?"],
    nota: [
      "Dejar las preguntas en el aire.",
      "Hoy pareció fácil porque ya estaba todo armado: las preguntas, a quién y qué mirar. Ahí está la parte difícil.",
    ],
  },
  unaSolaCosa,
  {
    id: "cierre",
    tipo: "frase",
    sobre: "Para llevarse",
    titulo: "El promedio tranquiliza, el detalle avisa",
    texto: "Tus clientes ya tienen una opinión. La diferencia está en si alguien la escucha.",
    nota: ["Cerrar con la idea, sin agregar nada más."],
  },
  escaneo,
  gracias,
];

const decidir: Paso[] = [
  {
    id: "inicio",
    tipo: "portada",
    sobre: "Capacitación",
    titulo: "Qué te deja ganancia",
    texto: "Lo que más vendés no siempre es lo que más te deja.",
    nota: [
      "Todos los días deciden qué comprar, qué ofrecer y qué dejar de lado.",
      "A mano alzada: ¿quién decide de memoria? La experiencia vale; hoy sumamos números.",
    ],
  },
  {
    id: "memoria",
    tipo: "tarjetas",
    sobre: "Por qué la memoria engaña",
    titulo: "Recordamos lo que llama la atención",
    tarjetas: [
      { titulo: "Lo que más sale", texto: "Se ve todo el día, pero puede dejar poco." },
      { titulo: "Lo último que pasó", texto: "Una semana rara parece una tendencia." },
      { titulo: "Lo que costó caro", texto: "Cuesta aceptar que algo comprado no se mueve." },
    ],
    nota: ["Pedir un ejemplo de cada uno, sin apurar."],
  },
  {
    id: "mitos",
    tipo: "mito",
    sobre: "Mito 1",
    mito: "“Lo que más vendo es lo que más me deja.”",
    realidad: "Vender y ganar son cuentas distintas: depende de lo que cuesta cada cosa.",
    nota: ["No dar ejemplos del bar todavía: se ven en la actividad."],
  },
  {
    tipo: "mito",
    sobre: "Mito 2",
    mito: "“Para mirar números necesito un sistema caro.”",
    realidad: "Se empieza anotando siempre lo mismo. Lo difícil es la constancia y saber qué mirar.",
    nota: ["No explicar cómo armar planillas ni tableros."],
  },
  {
    id: "recepcion",
    tipo: "vista",
    vista: "recepcion",
    titulo: "Código QR: primera ronda",
    nota: ["2 que no pueden faltar, 2 para promocionar y 1 para sacar.", "Dejar la pantalla abierta. No habilitar todavía la segunda."],
  },
  {
    id: "ronda1",
    tipo: "vista",
    vista: "ronda1",
    titulo: "Lo que decidieron con las ventas",
    nota: ["Escuchar razones sin corregir.", "Al terminar, tocar Habilitar segunda ronda."],
  },
  {
    tipo: "lista",
    sobre: "Segunda ronda",
    titulo: "Mismo bar, mismo mes, más datos",
    puntos: ["Vuelvan a la pantalla que les quedó abierta.", "Lean el dato de cada producto.", "Pueden mantener o cambiar."],
    nota: ["Verificar que la segunda ronda esté habilitada.", "Si no se abre, recargar o volver a escanear."],
  },
  {
    id: "ronda2",
    tipo: "vista",
    vista: "ronda2",
    titulo: "Segunda ronda",
    nota: ["Esperar a la mayoría."],
  },
  {
    id: "cambios",
    tipo: "vista",
    vista: "cambios",
    titulo: "Quién cambió de opinión",
    nota: ["No es que antes decidieran mal: decidían con menos información.", "¿Cuántas decisiones nunca llegan a la segunda ronda?"],
  },
  corte("Piensen cuál es el producto o servicio que creen que más les deja."),
  {
    id: "ganancia",
    tipo: "dona",
    sobre: "La cuenta que importa",
    titulo: "Precio menos lo que cuesta venderlo",
    centro: ["$1.000", "se vende a"],
    partes: [
      ["Cuesta", 600, "$600"],
      ["Queda", 400, "$400"],
    ],
    texto: "Y de lo que queda todavía salen el alquiler, la luz y los sueldos.",
    nota: [
      "Ejemplo inventado para explicar la cuenta.",
      "Lo que queda por unidad, por la cantidad vendida, es lo que aporta cada producto al mes.",
    ],
  },
  {
    tipo: "columnas",
    sobre: "Cuando suben los costos",
    titulo: "Si no se actualiza el precio",
    columnas: [
      ["Antes", 600, 400],
      ["El costo sube 20%", 720, 280],
    ],
    texto: "El costo subió 20% y la ganancia bajó 30%, vendiendo lo mismo.",
    nota: [
      "Mismo ejemplo: precio $1.000, el costo pasa de $600 a $720.",
      "Con precios que se mueven, revisar costos no puede ser una vez al año.",
    ],
  },
  {
    id: "numeros",
    tipo: "vista",
    vista: "numeros",
    titulo: "Lo que decían los números",
    nota: ["Dar silencio para leer la tabla.", "Comparar la hamburguesa con la pizza."],
  },
  {
    id: "lecturas",
    tipo: "vista",
    vista: "lecturas",
    titulo: "Producto por producto",
    nota: ["Primero café, picada y pizza. Después licuados, vino de alta gama y menú.", "La pregunta a la sala va antes de la respuesta."],
  },
  {
    id: "trampas",
    tipo: "tarjetas",
    sobre: "Antes de sacar o promocionar",
    titulo: "Lo que un número solo no muestra",
    tarjetas: [
      { titulo: "La temporada", texto: "Un mes flojo puede ser normal para esa época." },
      { titulo: "Lo que arrastra", texto: "Algo que deja poco puede traer otras ventas." },
      { titulo: "La plata parada", texto: "Mercadería que no sale ya se pagó y no vuelve sola." },
    ],
    nota: ["Mirar siempre más de un dato y más de un mes."],
  },
  {
    id: "negocio",
    tipo: "vista",
    vista: "negocio",
    titulo: "En tu negocio",
    nota: [
      "Son números de toda la sala: no señalar a nadie.",
      "Verlo así, todos los meses, es la parte difícil. No explicar cómo armar un tablero.",
    ],
  },
  unaSolaCosa,
  {
    id: "cierre",
    tipo: "frase",
    sobre: "Para llevarse",
    titulo: "La intuición propone, los números confirman o discuten",
    texto: "Tu negocio genera datos todos los días. La diferencia está en convertirlos en decisiones.",
    nota: ["Cerrar con la idea, sin agregar nada más."],
  },
  escaneo,
  gracias,
];

export const CHARLAS: Record<string, Paso[]> = { diagnostico, satisfaccion, decidir };

type Cambiar = (c: { paso: number; vista: string; frente: undefined; pregunta: undefined; filtros: {} }) => void;

/** Pone en pantalla el paso pedido de la presentación, si existe. */
export function irAPaso(pasos: Paso[], i: number, cambiar: Cambiar) {
  const p = pasos[i];
  if (!p) return;
  cambiar({ paso: i, vista: p.tipo === "vista" ? p.vista : "diapo", frente: undefined, pregunta: undefined, filtros: {} });
}

export const tituloDe = (p: Paso) =>
  p.tipo === "cifra" ? `${p.sobre}: ${p.cifra}` : p.tipo === "mito" ? `${p.sobre}: ${p.mito}` : p.titulo;
