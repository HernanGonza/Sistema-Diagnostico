export type Frente = "clientes" | "operacion" | "datos" | "personas";
export type Dimension = "rubro" | "empleados" | "localidad";
export type Segmento = { valor: string; oculto?: boolean; n?: number; indice?: number; costo?: number };
export type Reparto = { no: number; parcial: number; si: number };

export type ResumenBusqueda = {
  total: number;
  rubro: { si: number; abajo: number; no: number };
  con_ficha: number;
  incompletas: number;
  faltan: Record<string, number>;
};

export type Estadisticas = {
  busqueda?: ResumenBusqueda | null;
  total: number;
  total_sala: number;
  suficiente: boolean;
  opciones: Partial<Record<Dimension, { valor: string; n: number }[]>>;
  indice: number;
  niveles: number[];
  frentes: Record<Frente, number>;
  costos: { total: number; tiempo: number; ventas: number; promedio: number; horas: number };
  segmentos: Record<Dimension, Segmento[]>;
  preguntas: Record<string, Reparto & { promedio: number }>;
  desglose: Record<string, Record<Dimension, (Partial<Reparto> & { valor: string; n?: number; oculto?: boolean })[]>>;
};

export type Pregunta = { id: string; frente: Frente; texto: string };

export const FRENTES: Frente[] = ["clientes", "operacion", "datos", "personas"];
export const DIMENSIONES: [Dimension, string][] = [
  ["rubro", "Rubro"],
  ["empleados", "Tamaño"],
  ["localidad", "Localidad"],
];

/** Nombre visible de un valor de segmento (rubro y tamaño se guardan como código). */
export function nombreDe(contenidos: Record<string, any>, dimension: Dimension, valor: string): string {
  const lista = dimension === "rubro" ? contenidos.rubros : dimension === "empleados" ? contenidos.empleados : null;
  return lista?.find((o: { valor: string }) => o.valor === valor)?.nombre ?? valor;
}

export const porcentaje = (parte: number, total: number) => (total ? Math.round((parte / total) * 100) : 0);

/** Orden de los filtros: tamaño de menor a mayor; el resto alfabético, con "Otro" al final. */
export function ordenar(contenidos: Record<string, any>, dimension: Dimension, valores: string[]): string[] {
  if (dimension === "empleados") {
    const orden: string[] = (contenidos.empleados ?? []).map((o: { valor: string }) => o.valor);
    return [...valores].sort((a, b) => orden.indexOf(a) - orden.indexOf(b));
  }
  const nombre = (v: string) => nombreDe(contenidos, dimension, v);
  return [...valores].sort(
    (a, b) => Number(a === "otro") - Number(b === "otro") || nombre(a).localeCompare(nombre(b), "es"),
  );
}

/** Lo que más falta en lo que muestra Google, de mayor a menor. */
export function masFaltan(b: ResumenBusqueda, textos: { faltan: { id: string; nombre: string }[] }) {
  return textos.faltan
    .map((f) => ({ ...f, n: b.faltan[f.id] ?? 0 }))
    .sort((a, c) => c.n - a.n);
}
