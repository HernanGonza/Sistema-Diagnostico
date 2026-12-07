// Con la clave pública no se puede leer ninguna tabla y un token inventado no devuelve nada.
const url = process.env.VITE_SUPABASE_URL;
const key = process.env.VITE_SUPABASE_ANON_KEY;
const headers = { apikey: key, "content-type": "application/json" };
let fallas = 0;
const revisar = (nombre, ok, detalle) => {
  console.log(`${ok ? "OK  " : "MAL "} ${nombre} ${detalle}`);
  if (!ok) fallas++;
};

for (const tabla of ["admins", "eventos", "participantes", "respuestas", "contenidos"]) {
  const r = await fetch(`${url}/rest/v1/${tabla}?select=*&limit=1`, { headers });
  revisar(`leer ${tabla}`, r.status === 401 || r.status === 403, `HTTP ${r.status}`);
}
const rpc = (fn, args) => fetch(`${url}/rest/v1/rpc/${fn}`, { method: "POST", headers, body: JSON.stringify(args) });
const informe = await rpc("obtener_informe", { p_token: "token-inventado" });
const cuerpo = await informe.text();
revisar("informe con token inválido", informe.ok && (cuerpo === "null" || cuerpo === ""), `HTTP ${informe.status} ${cuerpo}`);
const admin = await rpc("es_admin", {});
revisar("función de admin", !admin.ok, `HTTP ${admin.status}`);

const stats = await rpc("estadisticas_evento", { p_evento_id: "00000000-0000-0000-0000-000000000000" });
revisar("estadísticas sin ser admin", !stats.ok, `HTTP ${stats.status}`);

const reporte = await rpc("reporte_evento", { p_evento_id: "00000000-0000-0000-0000-000000000000" });
revisar("reporte sin ser admin", !reporte.ok, `HTTP ${reporte.status}`);

process.exit(fallas ? 1 : 0);
