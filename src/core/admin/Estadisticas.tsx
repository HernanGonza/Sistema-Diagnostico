// Promedios sobre todos los eventos: la base de un futuro "Índice de madurez digital de Misiones".
import { useEffect, useState } from "react";

import { FRENTES, nombreDe, type Dimension, type Frente } from "../../actividades/diagnostico/estadisticas";
import { aCsv, descargar } from "./csv";
import { leerContenidos, pesos, supabase } from "./supabase";

type Fila = {
  segmentos: Record<Dimension, string>;
  resultado: { indice: number; costo_total: number; puntajes: Record<Frente, number> };
  eventos: { es_prueba: boolean };
};

const promedio = (v: number[]) => (v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : 0);

function agrupar(filas: Fila[], dim: Dimension) {
  const grupos = new Map<string, Fila[]>();
  for (const f of filas) grupos.set(f.segmentos[dim], [...(grupos.get(f.segmentos[dim]) ?? []), f]);
  return [...grupos]
    .map(([valor, g]) => ({
      valor,
      n: g.length,
      indice: promedio(g.map((f) => f.resultado.indice)),
      costo: Math.round(promedio(g.map((f) => f.resultado.costo_total)) / 1000) * 1000,
      frentes: FRENTES.map((k) => promedio(g.map((f) => f.resultado.puntajes[k]))),
    }))
    .sort((a, b) => b.n - a.n || a.valor.localeCompare(b.valor, "es"));
}

export function Estadisticas() {
  const [filas, setFilas] = useState<Fila[]>();
  const [contenidos, setContenidos] = useState<Record<string, any>>();
  const [conPrueba, setConPrueba] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      const todas: Fila[] = [];
      for (let desde = 0; ; desde += 1000) {
        const { data, error } = await supabase
          .from("respuestas")
          .select("segmentos, resultado, eventos!inner(es_prueba, actividad)")
          .eq("eventos.actividad", "diagnostico")
          .order("created_at")
          .range(desde, desde + 999);
        if (error) return setError("No se pudieron cargar las estadísticas.");
        todas.push(...(data as unknown as Fila[]));
        if (data.length < 1000) break;
      }
      setFilas(todas);
    })();
    leerContenidos("diagnostico").then(setContenidos, () => setError("No se pudieron cargar las estadísticas."));
  }, []);

  if (error) return <p className="font-semibold text-error">{error}</p>;
  if (!filas || !contenidos) return <p className="mono-label">Cargando…</p>;

  const usadas = filas.filter((f) => conPrueba || !f.eventos.es_prueba);
  const tablas: [string, Dimension][] = [
    ["Por rubro", "rubro"],
    ["Por localidad", "localidad"],
  ];
  const columnas = ["Negocios", "Índice", ...FRENTES.map((f) => contenidos.frentes[f] as string), "Costo promedio"];

  const exportar = () =>
    descargar(
      "estadisticas-tacuara.csv",
      aCsv([
        ["Grupo", "Valor", ...columnas],
        ...tablas.flatMap(([titulo, dim]) =>
          agrupar(usadas, dim).map((g) => [titulo, nombreDe(contenidos, dim, g.valor), g.n, g.indice, ...g.frentes, g.costo]),
        ),
      ]),
    );

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="display text-4xl">Estadísticas</h1>
        <button className="btn-solid" onClick={exportar} disabled={!usadas.length}>
          Exportar CSV
        </button>
      </div>
      <label className="mt-3 flex items-center gap-2">
        <input type="checkbox" className="size-5" checked={conPrueba} onChange={(e) => setConPrueba(e.target.checked)} />
        Incluir eventos de prueba
      </label>
      <p className="mt-4 text-xl font-bold">
        {usadas.length} diagnósticos · índice promedio {usadas.length ? promedio(usadas.map((f) => f.resultado.indice)) : "—"}
      </p>
      {tablas.map(([titulo, dim]) => (
        <section key={dim} className="mt-8 overflow-x-auto">
          <h2 className="mono-label mb-2">{titulo}</h2>
          <table className="w-full min-w-[48rem] text-left text-sm">
            <thead>
              <tr className="dashed-b">
                <th className="p-2" />
                {columnas.map((c) => (
                  <th key={c} className="mono-label p-2 text-right font-medium">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {agrupar(usadas, dim).map((g) => (
                <tr key={g.valor} className="dashed-b">
                  <th className="p-2">{nombreDe(contenidos, dim, g.valor)}</th>
                  {[g.n, g.indice, ...g.frentes, pesos.format(g.costo)].map((v, i) => (
                    <td key={i} className={`p-2 text-right tabular-nums ${i === 1 ? "text-lg font-extrabold" : ""}`}>
                      {v}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
      {!usadas.length && <p className="mt-4 text-muted">Todavía no hay diagnósticos de eventos reales.</p>}
      <p className="mt-6 text-sm text-muted">Con pocos casos, un promedio no representa al rubro ni a la localidad.</p>
    </>
  );
}
