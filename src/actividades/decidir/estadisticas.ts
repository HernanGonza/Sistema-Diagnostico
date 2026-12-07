export type Categoria = "falta" | "promocionar" | "sacar";
export type Eleccion = Record<Categoria, string[]>;
export type Producto = { id: string; nombre: string; vendidos: number; ganancia: number; dato: string; arrastra?: number };
export type Votos = Partial<Record<Categoria, Record<string, number>>>;

export type Estadisticas = {
  total: number;
  total_sala: number;
  /** Cuántos completaron la segunda ronda. r2, cambiaron y cambios llegan con 3 o más. */
  total2: number;
  suficiente: boolean;
  r1: Votos;
  r2?: Votos;
  cambiaron?: number;
  cambios?: number;
  /** Respuestas sobre el negocio propio. Llegan con 3 o más. */
  propio?: Record<string, Record<Nivel, number>>;
  total_propio?: number;
};

export type Nivel = "si" | "medio" | "no";
export const NIVELES: { id: Nivel; nombre: string }[] = [
  { id: "si", nombre: "Sí" },
  { id: "medio", nombre: "Más o menos" },
  { id: "no", nombre: "No" },
];
export type PreguntaPropia = { id: string; texto: string; corto: string };
export type Propio = { titulo: string; preguntas: PreguntaPropia[] };

export const CATEGORIAS: { id: Categoria; nombre: string; titulo: string; cupo: number; color: string }[] = [
  { id: "falta", nombre: "No puede faltar", titulo: "No pueden faltar", cupo: 2, color: "bg-accent text-[#14170f]" },
  { id: "promocionar", nombre: "Promocionar", titulo: "Para promocionar", cupo: 2, color: "bg-[#f2c14e] text-[#14170f]" },
  { id: "sacar", nombre: "Sacar", titulo: "Para sacar de la carta", cupo: 1, color: "bg-tierra text-white" },
];

export const VACIA: Eleccion = { falta: [], promocionar: [], sacar: [] };
export const completa = (e: Eleccion) => CATEGORIAS.every((c) => e[c.id].length === c.cupo);
export const total = (p: Producto) => p.vendidos * p.ganancia;

/** El producto más votado de una categoría, o undefined si nadie votó. */
export function masVotado(votos: Votos | undefined, categoria: Categoria, productos: Producto[]) {
  const v = votos?.[categoria] ?? {};
  return [...productos].filter((p) => v[p.id]).sort((a, b) => v[b.id]! - v[a.id]!)[0];
}
