// Cliente mínimo de las funciones RPC: el participante no necesita cargar supabase-js.
const URL_BASE = import.meta.env.VITE_SUPABASE_URL;
const CLAVE = import.meta.env.VITE_SUPABASE_ANON_KEY;

export class ErrorApi extends Error {
  constructor(
    mensaje: string,
    readonly campo = "",
    /** true: no es culpa de los datos, se puede reintentar. */
    readonly reintentable = false,
  ) {
    super(mensaje);
  }
}

export async function rpc<T>(funcion: string, args: Record<string, unknown>, espera = 15000): Promise<T> {
  let respuesta: Response;
  let texto: string;
  try {
    const control = new AbortController();
    const reloj = setTimeout(() => control.abort(), espera);
    respuesta = await fetch(`${URL_BASE}/rest/v1/rpc/${funcion}`, {
      method: "POST",
      headers: { apikey: CLAVE, "content-type": "application/json" },
      body: JSON.stringify(args),
      signal: control.signal,
    });
    texto = await respuesta.text();
    clearTimeout(reloj);
  } catch {
    throw new ErrorApi("Sin conexión.", "", true);
  }
  if (respuesta.ok) return (texto ? JSON.parse(texto) : null) as T;

  let error: { code?: string; message?: string; details?: string } = {};
  try {
    error = JSON.parse(texto);
  } catch {
    /* respuesta sin JSON */
  }
  // P0001: validación nuestra, con mensaje para mostrar.
  if (error.code === "P0001") throw new ErrorApi(error.message ?? "Revisá los datos.", error.details ?? "");
  const reintentable = respuesta.status >= 500 || respuesta.status === 429;
  throw new ErrorApi("Algo salió mal. Probá de nuevo.", "", reintentable);
}
