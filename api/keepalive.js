// Cron diario de Vercel: una consulta a la base para que el plan gratuito no pause el proyecto.
export default async function handler(_req, res) {
  const respuesta = await fetch(`${process.env.VITE_SUPABASE_URL}/rest/v1/rpc/ping`, {
    method: "POST",
    headers: { apikey: process.env.VITE_SUPABASE_ANON_KEY, "content-type": "application/json" },
    body: "{}",
  });
  res.status(respuesta.ok ? 200 : 502).json({ ok: respuesta.ok });
}
