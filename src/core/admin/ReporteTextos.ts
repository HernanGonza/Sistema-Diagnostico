// Títulos y frases del reporte. Estos son los iniciales; lo que se escriba en Contenidos → Reporte los reemplaza.

/** Grupos más chicos no se muestran en el reporte. La base usa el mismo mínimo; el proyector, 3. */
export const MINIMO = 5;

/** Por sección: [etiqueta chica, título]. */
export const SECCIONES_REPORTE: Record<string, [string, string]> = {
  resumen: ["Resumen", "Lo que el municipio tiene que saber"],
  sala: ["La jornada", "Participación"],
  perfil: ["Perfil", "Quiénes participaron"],
  niveles: ["Niveles", "Dónde está cada negocio"],
  frentes: ["Frentes", "Los cuatro frentes, por rubro"],
  practicas: ["Herramientas", "Qué prácticas ya están instaladas"],
  indice: ["Índice", "Cuánto saben de su propio negocio"],
  situacion: ["Situación", "Práctica por práctica"],
  mapa: ["Mapa", "Qué tiene resuelto cada rubro"],
  busqueda: ["Google", "¿Los encuentran?"],
  costos: ["Costo", "Lo que cuesta no resolverlo"],
  quienes: ["Tamaño y localidad", "Quiénes necesitan más apoyo"],
  dispersion: ["Dispersión", "Índice y costo, negocio por negocio"],
  comparacion: ["Comparación", "Frente a otros diagnósticos"],
  digital: ["Punto de partida", "Cómo están en lo digital"],
  "rubros-plan": ["Rubro por rubro", "Qué trabajar con cada grupo de comerciantes"],
  plan: ["Plan de trabajo", "Doce meses, en orden de impacto"],
  recorrido: ["En la localidad", "El recorrido en {localidad}"],
  nota: ["Observaciones", "De los capacitadores"],
  anexo: ["Anexo", "Las doce preguntas, una por una"],
};

/** Frases sueltas: [dónde aparece, texto inicial]. Entre llaves va el dato. */
export const FRASES_REPORTE: Record<string, [string, string]> = {
  pendiente: ["Resumen: título de cada falta ({practica})", "Pendiente: “{practica}”"],
  pendiente_dato: ["Resumen: dato de cada falta ({faltan}, {total})", "{faltan} de {total} negocios no lo hacen o lo hacen a medias."],
  costo_titulo: ["Resumen del diagnóstico: título del costo ({costo})", "{costo} por mes que hoy se van en tareas manuales y consultas sin responder"],
  costo_texto: ["Resumen del diagnóstico: texto del costo ({costo_anual})", "Es una estimación hecha con lo que cargó cada participante: unos {costo_anual} al año."],
  sin_datos: ["Resumen sin datos suficientes", "Todavía no hay 5 respuestas sobre los negocios propios, así que no se muestran."],
  sin_respuestas: ["Portada de un evento sin datos suficientes", "Todavía no hay 5 respuestas completas. Para proteger la identidad de quienes participan, los resultados no se muestran."],
  escenarios: ["Diagnóstico: subtítulo de los escenarios", "Si se recuperara una parte de ese costo, por año"],
  estimacion: ["Diagnóstico: aclaración del costo", "Son estimaciones y escenarios hechos con lo que cada participante cargó. Los valores muy alejados del resto se recortan para no distorsionar el total."],
  alcance: ["Plan de trabajo: alcance de cada acción ({faltan})", "Alcanza a {faltan} negocios de los que participaron."],
  plazo1: ["Plan de trabajo: primer plazo", "0 a 3 meses"],
  plazo2: ["Plan de trabajo: segundo plazo", "3 a 6 meses"],
  plazo3: ["Plan de trabajo: tercer plazo", "6 a 12 meses"],
  nivel_bajo: ["Índice del negocio propio: nivel más bajo", "Sin esa información"],
  nivel_medio: ["Índice del negocio propio: nivel medio", "A medias"],
  nivel_alto: ["Índice del negocio propio: nivel más alto", "Encaminados"],
  otros_rubros: ["Nombre del grupo de rubros chicos", "Otros rubros"],
  valoracion: ["Portada: valoración de la jornada ({valoracion}, {cuantos}; con 5 o más)", "{cuantos} participantes valoraron la jornada con {valoracion} sobre 5."],
  representa: ["Resumen: a quiénes describe el reporte", "Estos resultados describen a quienes participaron de la jornada, no a todos los comercios de la localidad. Los índices son una medida propia y orientativa."],
  indice_titulo: ["Portada: título de la lista de secciones", "En este reporte"],
  proxima: ["Cierre del reporte ({proxima}: mes y año, 12 meses después del evento)", "Próxima medición sugerida: {proxima}."],
};

export const completar = (texto: string, valores: Record<string, string | number>) =>
  texto.replace(/\{(\w+)\}/g, (_, k) => String(valores[k] ?? "…"));

/** La frase escrita en el panel o, si está vacía, la inicial. */
export const frase = (marca: Record<string, any>, clave: string, valores: Record<string, string | number> = {}) =>
  completar(marca.frases?.[clave]?.trim() || FRASES_REPORTE[clave]![1], valores);
