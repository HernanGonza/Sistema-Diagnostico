export type Nps = { valor: number; promotores: number; pasivos: number; detractores: number };
export type Reparto = { promedio: number; bajo: number; medio: number; alto: number };
export type PorRol = {
  rol: string;
  oculto?: boolean;
  n?: number;
  satisfaccion?: number;
  nps?: Nps;
  aspectos?: Record<string, number>;
};

export type Estadisticas = {
  total: number;
  total_sala: number;
  suficiente: boolean;
  grupos: Record<string, number>;
  opciones: { rol?: { valor: string }[] };
  satisfaccion: number;
  conformes: number;
  nps: Nps;
  aspectos: Record<string, Reparto>;
  por_rol: PorRol[];
  comentarios: { id: string; texto: string; rol: string }[];
};

export type Rol = { id: string; nombre: string; historia: string };
export type Aspecto = { id: string; nombre: string; texto: string };

export const decimal = (n: number) => n.toLocaleString("es-AR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** Colores por posición del rol: satisfecho, neutral, insatisfecho. */
export const COLORES = ["bg-accent text-[#14170f]", "bg-[#f2c14e] text-[#14170f]", "bg-tierra text-white"];

export const colorDeNota = (n: number) => (n < 2.8 ? "bg-tierra" : n < 3.8 ? "bg-[#f2c14e]" : "bg-accent");

/** Aspectos del peor al mejor. */
export function peores(datos: Estadisticas, aspectos: Aspecto[]) {
  return aspectos
    .filter((a) => datos.aspectos[a.id])
    .sort((a, b) => datos.aspectos[a.id]!.promedio - datos.aspectos[b.id]!.promedio);
}
