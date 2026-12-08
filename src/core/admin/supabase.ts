import { createClient } from "@supabase/supabase-js";

export const supabase = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY);

export type EventoAdmin = {
  id: string;
  slug: string;
  actividad: string;
  nombre: string;
  fecha: string | null;
  lugar: string | null;
  localidad: string | null;
  abierto: boolean;
  es_prueba: boolean;
  finalizado_at: string | null;
  asistentes: number | null;
  nota_reporte: string | null;
};

export type Opcion = { valor: string; nombre: string };

/** Contenidos de una actividad como objeto clave → valor. */
export async function leerContenidos(actividad: string): Promise<Record<string, any>> {
  const { data, error } = await supabase.from("contenidos").select("clave, valor").eq("actividad", actividad);
  if (error) throw error;
  return Object.fromEntries(data.map((c) => [c.clave, c.valor]));
}

export const pesos = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });

const base = () => (import.meta.env.VITE_URL_PUBLICA || location.origin).replace(/\/$/, "");
export const enlaceEvento = (slug: string) => `${base()}/e/${slug}`;
/** Pregunta de cierre de la jornada. */
export const enlaceCierre = (slug: string) => `${base()}/c/${slug}`;
