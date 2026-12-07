import { useEffect, useMemo, useState } from "react";

import { ordenar } from "../../actividades/diagnostico/estadisticas";
import { guardar, leer } from "../almacen";
import { aCsv, descargar } from "./csv";
import { leerContenidos, pesos, supabase, type Opcion } from "./supabase";

const ESTADOS: [string, string][] = [
  ["nuevo", "Nuevo"],
  ["contactado", "Contactado"],
  ["diagnostico_agendado", "Diagnóstico agendado"],
  ["propuesta_enviada", "Propuesta enviada"],
  ["cliente", "Cliente"],
  ["descartado", "Descartado"],
];

const MENSAJE =
  "Hola {nombre}, soy de Tacuara. Vimos juntos el diagnóstico digital de {negocio}. ¿Te quedó alguna duda sobre el resultado?";

type Fila = {
  id: string;
  evento_id: string;
  nombre: string;
  negocio: string;
  rubro: string;
  empleados: string;
  localidad: string;
  whatsapp: string;
  email: string | null;
  estado_seguimiento: string;
  notas: string;
  created_at: string;
  eventos: { nombre: string };
  respuestas: { resultado: { indice: number; nivel: number; frente_debil: string; costo_total: number }; token: string }[];
};

/** Prioridad de seguimiento: mayor costo primero; a igual costo, menor índice. Sin terminar, al final. */
function porPrioridad(a: Fila, b: Fila) {
  const x = a.respuestas[0]?.resultado;
  const y = b.respuestas[0]?.resultado;
  if (!x || !y) return Number(!x) - Number(!y) || b.created_at.localeCompare(a.created_at);
  return y.costo_total - x.costo_total || x.indice - y.indice;
}

export function Participantes() {
  const [filas, setFilas] = useState<Fila[]>();
  const [contenidos, setContenidos] = useState<Record<string, any>>({});
  const [filtros, setFiltros] = useState({ evento: "", rubro: "", localidad: "", nivel: "" });
  const [mensaje, setMensaje] = useState(() => leer<string>("tacuara:mensaje") ?? MENSAJE);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      const todas: Fila[] = [];
      for (let desde = 0; ; desde += 1000) {
        const { data, error } = await supabase
          .from("participantes")
          .select("*, eventos(nombre), respuestas(resultado, token)")
          .order("created_at")
          .range(desde, desde + 999);
        if (error) return setError("No se pudieron cargar los participantes.");
        todas.push(...(data as Fila[]));
        if (data.length < 1000) break;
      }
      setFilas(todas.sort(porPrioridad));
    })();
    leerContenidos("diagnostico").then(setContenidos, () => {});
  }, []);

  const rubro = (v: string) => (contenidos.rubros as Opcion[] | undefined)?.find((o) => o.valor === v)?.nombre ?? v;
  const nivel = (n?: number) => (n ? (contenidos.niveles?.[n - 1]?.nombre ?? n) : "");
  const frente = (f?: string) => (f ? (contenidos.frentes?.[f] ?? f) : "");

  const visibles = useMemo(
    () =>
      (filas ?? []).filter((f) => {
        const r = f.respuestas[0]?.resultado;
        return (
          (!filtros.evento || f.evento_id === filtros.evento) &&
          (!filtros.rubro || f.rubro === filtros.rubro) &&
          (!filtros.localidad || f.localidad === filtros.localidad) &&
          (!filtros.nivel || String(r?.nivel ?? "sin") === filtros.nivel)
        );
      }),
    [filas, filtros],
  );

  const actualizar = async (id: string, cambio: Partial<Pick<Fila, "estado_seguimiento" | "notas">>) => {
    setError("");
    const { error } = await supabase.from("participantes").update(cambio).eq("id", id);
    if (error) return setError("No se pudo guardar el cambio.");
    setFilas((fs) => fs?.map((f) => (f.id === id ? { ...f, ...cambio } : f)));
  };

  const enlaceWhatsapp = (f: Fila) => {
    const r = f.respuestas[0]?.resultado;
    const valores: Record<string, string> = {
      nombre: f.nombre.split(" ")[0]!,
      negocio: f.negocio,
      frente: frente(r?.frente_debil).toLowerCase(),
      costo: r ? pesos.format(r.costo_total) : "",
    };
    const texto = mensaje.replace(/\{(\w+)\}/g, (todo, k) => valores[k] ?? todo);
    return `https://wa.me/${f.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(texto)}`;
  };

  const exportar = () =>
    descargar(
      "participantes-tacuara.csv",
      aCsv([
        ["Fecha", "Evento", "Nombre", "Negocio", "Rubro", "Personas", "Localidad", "WhatsApp", "Email", "Índice", "Nivel",
          "Frente más flojo", "Costo mensual", "Estado", "Notas", "Informe"],
        ...visibles.map((f) => {
          const x = f.respuestas[0];
          return [
            new Date(f.created_at).toLocaleDateString("es-AR"),
            f.eventos.nombre,
            f.nombre,
            f.negocio,
            rubro(f.rubro),
            f.empleados,
            f.localidad,
            f.whatsapp.replace(/\D/g, ""),
            f.email,
            x?.resultado.indice ?? "",
            x ? nivel(x.resultado.nivel) : "Sin terminar",
            frente(x?.resultado.frente_debil),
            x?.resultado.costo_total ?? "",
            ESTADOS.find(([v]) => v === f.estado_seguimiento)?.[1] ?? "",
            f.notas,
            x ? `${location.origin}/r/${x.token}` : "",
          ];
        }),
      ]),
    );

  const opciones = (clave: "evento" | "rubro" | "localidad" | "nivel", etiqueta: string, lista: [string, string][]) => (
    <select
      aria-label={etiqueta}
      className="min-h-11 border border-dashed bg-background px-3"
      value={filtros[clave]}
      onChange={(e) => setFiltros((f) => ({ ...f, [clave]: e.target.value }))}
    >
      <option value="">{etiqueta}</option>
      {lista.map(([v, n]) => (
        <option key={v} value={v}>
          {n}
        </option>
      ))}
    </select>
  );
  const unicos = (par: (f: Fila) => [string, string]) =>
    [...new Map((filas ?? []).map(par))].sort((a, b) => a[1].localeCompare(b[1]));

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="display text-4xl">Participantes</h1>
        <button className="btn-solid" onClick={exportar} disabled={!visibles.length}>
          Exportar CSV ({visibles.length})
        </button>
      </div>
      <div className="mt-4 flex flex-wrap gap-3">
        {opciones("evento", "Todos los eventos", unicos((f) => [f.evento_id, f.eventos.nombre]))}
        {opciones(
          "rubro",
          "Todos los rubros",
          ordenar(contenidos, "rubro", [...new Set((filas ?? []).map((f) => f.rubro))]).map((v) => [v, rubro(v)]),
        )}
        {opciones("localidad", "Todas las localidades", unicos((f) => [f.localidad, f.localidad]))}
        {opciones("nivel", "Todos los niveles", [
          ...[1, 2, 3, 4, 5].map((n): [string, string] => [String(n), String(nivel(n))]),
          ["sin", "Sin terminar"],
        ])}
      </div>
      <details className="mt-4">
        <summary className="mono-label cursor-pointer">Mensaje de WhatsApp</summary>
        <textarea
          className="mt-2 w-full max-w-3xl border border-dashed p-3"
          rows={3}
          value={mensaje}
          onChange={(e) => {
            setMensaje(e.target.value);
            guardar("tacuara:mensaje", e.target.value);
          }}
        />
        <p className="text-sm text-muted">Se reemplazan {"{nombre}, {negocio}, {frente} y {costo}"}.</p>
      </details>
      {error && <p className="mt-3 font-semibold text-error">{error}</p>}
      {!filas && !error && <p className="mono-label mt-6">Cargando…</p>}
      {filas && (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[72rem] text-left text-sm">
            <thead>
              <tr className="mono-label dashed-b">
                {["Nombre", "Negocio", "Rubro", "WhatsApp", "Índice", "Nivel", "Frente flojo", "Costo/mes", "Estado", "Notas"].map(
                  (t) => (
                    <th key={t} className="p-2 font-medium">
                      {t}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {visibles.map((f) => {
                const x = f.respuestas[0];
                return (
                  <tr key={f.id} className="dashed-b align-top">
                    <td className="p-2 font-bold">
                      {f.nombre}
                      <span className="block font-normal text-muted">{f.eventos.nombre}</span>
                    </td>
                    <td className="p-2">
                      {x ? (
                        <a className="underline" href={`/r/${x.token}`} target="_blank" rel="noreferrer">
                          {f.negocio}
                        </a>
                      ) : (
                        f.negocio
                      )}
                      <span className="block text-muted">{f.localidad}</span>
                    </td>
                    <td className="p-2">{rubro(f.rubro)}</td>
                    <td className="p-2">
                      <a className="btn-dashed !min-h-9 !px-3" href={enlaceWhatsapp(f)} target="_blank" rel="noreferrer">
                        WhatsApp
                      </a>
                      <span className="block text-muted">{f.whatsapp}</span>
                    </td>
                    <td className="p-2 text-lg font-extrabold tabular-nums">{x?.resultado.indice ?? "—"}</td>
                    <td className="p-2">{x ? nivel(x.resultado.nivel) : <span className="text-tierra">Sin terminar</span>}</td>
                    <td className="p-2">{frente(x?.resultado.frente_debil)}</td>
                    <td className="p-2 tabular-nums">{x ? pesos.format(x.resultado.costo_total) : ""}</td>
                    <td className="p-2">
                      <select
                        aria-label="Estado de seguimiento"
                        className="min-h-9 border border-dashed bg-background"
                        value={f.estado_seguimiento}
                        onChange={(e) => actualizar(f.id, { estado_seguimiento: e.target.value })}
                      >
                        {ESTADOS.map(([v, n]) => (
                          <option key={v} value={v}>
                            {n}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="p-2">
                      <textarea
                        aria-label="Notas"
                        className="w-56 border border-dashed p-1"
                        rows={2}
                        defaultValue={f.notas}
                        maxLength={2000}
                        onBlur={(e) => e.target.value !== f.notas && actualizar(f.id, { notas: e.target.value })}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!visibles.length && <p className="p-4 text-muted">No hay participantes con esos filtros.</p>}
        </div>
      )}
    </>
  );
}
