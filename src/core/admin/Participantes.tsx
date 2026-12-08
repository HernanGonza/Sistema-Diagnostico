import { useEffect, useMemo, useState } from "react";

import { ordenar } from "../../actividades/diagnostico/estadisticas";
import { guardar, leer } from "../almacen";
import { aCsv, descargar } from "./csv";
import { Confirmacion, type Pedido } from "./Dialogo";
import { leerContenidos, pesos, supabase, type Opcion } from "./supabase";

const ESTADOS: [string, string][] = [
  ["nuevo", "Nuevo"],
  ["contactado", "Contactado"],
  ["diagnostico_agendado", "Diagnóstico agendado"],
  ["propuesta_enviada", "Propuesta enviada"],
  ["cliente", "Cliente"],
  ["descartado", "Descartado"],
];

const MENSAJES: Record<string, string> = {
  diagnostico:
    "Hola {nombre}, soy de Tacuara. Vimos juntos el diagnóstico digital de {negocio}. ¿Te quedó alguna duda sobre el resultado?",
  satisfaccion:
    'Hola {nombre}, soy de Tacuara. Compartimos la capacitación "Qué piensan tus clientes". En {negocio}, ¿ya pudiste empezar a {no_sabe}?',
  decidir:
    'Hola {nombre}, soy de Tacuara. Compartimos la capacitación "Qué te deja ganancia". En {negocio}, ¿ya pudiste ver {no_sabe}?',
};

/** El mensaje inicial anterior de satisfacción: si quedó guardado sin cambios, se reemplaza por el nuevo. */
const MENSAJE_ANTERIOR =
  "Hola {nombre}, soy de Tacuara. Compartimos la capacitación sobre conocer al cliente. ¿Cómo lo estás viendo en {negocio}?";

function mensajesGuardados() {
  const guardados = { ...leer<Record<string, string>>("tacuara:mensajes") };
  if (guardados.satisfaccion === MENSAJE_ANTERIOR) delete guardados.satisfaccion;
  return guardados;
}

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
  /** Lo pidió en la pantalla de cierre de la jornada. */
  quiere_charla: boolean;
  created_at: string;
  eventos: { nombre: string; actividad: string };
  respuestas: {
    resultado: {
      indice: number;
      nivel: number;
      frente_debil: string;
      costo_total: number;
      /** "decidir" y "satisfaccion": respuestas sobre el negocio propio. */
      propio?: Record<string, unknown>;
    };
    busqueda: { rubro: string; nombre: string; faltan: string[] } | null;
    token: string;
  }[];
};

/** Resultado del diagnóstico, si esa fila tiene uno. */
const diagnostico = (f: Fila) => (f.eventos.actividad === "diagnostico" ? f.respuestas[0]?.resultado : undefined);

/** Dato para el seguimiento: cómo le fue al buscarse en Google. */
function enElMapa(f: Fila) {
  const b = f.respuestas[0]?.busqueda;
  if (!b) return "";
  if (b.nombre === "no") return "No aparece en Google";
  if (b.rubro === "no") return "No aparece por lo que vende";
  return b.faltan.length ? "En Google: incompleto" : "En Google: al día";
}

type Propio = { puntos: number; respuestas: Record<string, unknown> };

/** Respuestas sobre el negocio propio y puntaje de 0 a 6: sí vale 2 y más o menos, 1. */
function propio(f: Fila): Propio | undefined {
  const r = f.eventos.actividad === "diagnostico" ? undefined : f.respuestas[0]?.resultado.propio;
  if (!r) return undefined;
  const puntos = Object.entries(r)
    .filter(([k]) => k !== "puntos")
    .reduce((s, [, v]) => s + (v === "si" ? 2 : v === "medio" ? 1 : 0), 0);
  return { puntos, respuestas: r };
}

/** Por actividad: nombre del nivel con 0 a 2, 3 y 4, y 5 y 6 puntos. */
const NIVELES_PROPIO: Record<string, [string, string, string]> = {
  decidir: ["Decide sin números", "Números a medias", "Sigue sus números"],
  satisfaccion: ["Escucha poco", "Escucha a medias", "Escucha y actúa"],
};

function nivelPropio(f: Fila) {
  const p = propio(f);
  return p ? NIVELES_PROPIO[f.eventos.actividad]![p.puntos <= 2 ? 0 : p.puntos <= 4 ? 1 : 2] : "";
}

/** Qué decir en {no_sabe} si contestó que sí a las tres, o si no llegó a responderlas. */
const SIN_FALTAS: Record<string, [string, string]> = {
  decidir: ["qué decisión cambiarías mirando esos números", "con qué datos estás decidiendo"],
  satisfaccion: ["sumar otra forma de escuchar a tus clientes", "preguntarles a tus clientes qué opinan"],
};

/** Primero quien pidió charlar; después, la prioridad por resultado. */
const porSeguimiento = (a: Fila, b: Fila) => Number(b.quiere_charla) - Number(a.quiere_charla) || porPrioridad(a, b);

/**
 * Prioridad de seguimiento. Diagnóstico: mayor costo primero y, a igual costo, menor índice.
 * Después "decidir" y "satisfacción", de menos a más puntos. El resto, al final por fecha.
 */
function porPrioridad(a: Fila, b: Fila) {
  const x = diagnostico(a);
  const y = diagnostico(b);
  if (!x || !y)
    return (
      Number(!x) - Number(!y) || (propio(a)?.puntos ?? 7) - (propio(b)?.puntos ?? 7) || b.created_at.localeCompare(a.created_at)
    );
  return y.costo_total - x.costo_total || x.indice - y.indice;
}

export function Participantes() {
  const [filas, setFilas] = useState<Fila[]>();
  const [contenidos, setContenidos] = useState<Record<string, any>>({});
  const [propios, setPropios] = useState<Record<string, Record<string, any>>>({});
  const [pedido, setPedido] = useState<Pedido>();
  const [filtros, setFiltros] = useState({ evento: "", rubro: "", localidad: "", nivel: "", charla: "" });
  const [mensajes, setMensajes] = useState<Record<string, string>>(() => ({
    ...MENSAJES,
    ...(leer<string>("tacuara:mensaje") ? { diagnostico: leer<string>("tacuara:mensaje")! } : {}),
    ...mensajesGuardados(),
  }));
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      const todas: Fila[] = [];
      for (let desde = 0; ; desde += 1000) {
        const { data, error } = await supabase
          .from("participantes")
          .select("*, eventos(nombre, actividad), respuestas(resultado, token, busqueda:datos->busqueda)")
          .order("created_at")
          .range(desde, desde + 999);
        if (error) return setError("No se pudieron cargar los participantes.");
        todas.push(...(data as Fila[]));
        if (data.length < 1000) break;
      }
      setFilas(todas.sort(porSeguimiento));
    })();
    leerContenidos("diagnostico").then(setContenidos, () => {});
    for (const actividad of ["decidir", "satisfaccion"])
      leerContenidos(actividad).then((c) => setPropios((p) => ({ ...p, [actividad]: c })), () => {});
  }, []);

  const rubro = (v: string) => (contenidos.rubros as Opcion[] | undefined)?.find((o) => o.valor === v)?.nombre ?? v;
  const nivel = (n?: number) => (n ? (contenidos.niveles?.[n - 1]?.nombre ?? n) : "");
  const frente = (f?: string) => (f ? (contenidos.frentes?.[f] ?? f) : "");

  const visibles = useMemo(
    () =>
      (filas ?? []).filter((f) => {
        const r = diagnostico(f);
        return (
          (!filtros.evento || f.evento_id === filtros.evento) &&
          (!filtros.rubro || f.rubro === filtros.rubro) &&
          (!filtros.charla || f.quiere_charla) &&
          (!filtros.localidad || f.localidad === filtros.localidad) &&
          (!filtros.nivel || (filtros.nivel === "sin" ? !f.respuestas[0] : String(r?.nivel) === filtros.nivel))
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

  // Al borrar el contacto, la base borra en cascada sus respuestas.
  const borrar = (f: Fila) => {
    const antes = otros(f);
    setPedido({
      titulo: `Borrar a ${f.nombre}`,
      texto: (
        <>
          <p>
            Se borran los datos de {f.negocio} y sus respuestas en "{f.eventos.nombre}". Dejan de contar en la pantalla, el
            reporte y las estadísticas.
          </p>
          {antes.length > 0 && <p className="font-bold">También está en: {antes.join(", ")}. Eso no se borra acá.</p>}
        </>
      ),
      accion: "Borrar contacto",
      hacer: async () => {
        const { data, error } = await supabase.from("participantes").delete().eq("id", f.id).select("id");
        if (error || !data?.length) return "No se pudo borrar. Probá de nuevo.";
        setFilas((fs) => fs?.filter((x) => x.id !== f.id));
      },
    });
  };

  // Mismo WhatsApp en otro evento: ya vino antes.
  const otros = (f: Fila) => [
    ...new Set((filas ?? []).filter((x) => x.whatsapp === f.whatsapp && x.evento_id !== f.evento_id).map((x) => x.eventos.nombre)),
  ];

  /** Lo primero que dijo no saber; si no, lo que sabe a medias. */
  const noSabe = (f: Fila) => {
    const p = propio(f);
    const preguntas: { id: string; corto: string }[] = propios[f.eventos.actividad]?.propio?.preguntas ?? [];
    const falta =
      preguntas.find((q) => p?.respuestas[q.id] === "no") ?? preguntas.find((q) => p?.respuestas[q.id] === "medio");
    if (falta) return falta.corto;
    // Contestó que sí a las tres, o no llegó a responderlas.
    return SIN_FALTAS[f.eventos.actividad]?.[p ? 0 : 1] ?? "";
  };

  const enlaceWhatsapp = (f: Fila) => {
    const r = diagnostico(f);
    const valores: Record<string, string> = {
      nombre: f.nombre.split(" ")[0]!,
      negocio: f.negocio,
      frente: frente(r?.frente_debil).toLowerCase(),
      costo: r ? pesos.format(r.costo_total) : "",
      no_sabe: noSabe(f),
    };
    const texto = (mensajes[f.eventos.actividad] ?? "").replace(/\{(\w+)\}/g, (todo, k) => valores[k] ?? todo);
    return `https://wa.me/${f.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(texto)}`;
  };

  const exportar = () =>
    descargar(
      "participantes-tacuara.csv",
      aCsv([
        ["Fecha", "Evento", "También en", "Nombre", "Negocio", "Rubro", "Personas", "Localidad", "WhatsApp", "Email", "Índice", "Nivel",
          "Frente más flojo", "Costo mensual", "En Google", "Quiere charlar", "Estado", "Notas", "Informe"],
        ...visibles.map((f) => {
          const x = f.respuestas[0];
          const d = diagnostico(f);
          return [
            new Date(f.created_at).toLocaleDateString("es-AR"),
            f.eventos.nombre,
            otros(f).join(", "),
            f.nombre,
            f.negocio,
            rubro(f.rubro),
            f.empleados,
            f.localidad,
            f.whatsapp.replace(/\D/g, ""),
            f.email,
            d?.indice ?? "",
            !x ? "Sin terminar" : d ? nivel(d.nivel) : nivelPropio(f) || "Respondió",
            frente(d?.frente_debil),
            d?.costo_total ?? "",
            enElMapa(f),
            f.quiere_charla ? "Sí" : "",
            ESTADOS.find(([v]) => v === f.estado_seguimiento)?.[1] ?? "",
            f.notas,
            d ? `${location.origin}/r/${x!.token}` : "",
          ];
        }),
      ]),
    );

  const opciones = (clave: "evento" | "rubro" | "localidad" | "nivel" | "charla", etiqueta: string, lista: [string, string][]) => (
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
          ordenar(contenidos, "rubro", [...new Set((filas ?? []).map((f) => f.rubro).filter(Boolean))]).map((v) => [v, rubro(v)]),
        )}
        {opciones("localidad", "Todas las localidades", unicos((f) => [f.localidad ?? "", f.localidad ?? ""]).filter(([v]) => v))}
        {opciones("nivel", "Todos los niveles", [
          ...[1, 2, 3, 4, 5].map((n): [string, string] => [String(n), String(nivel(n))]),
          ["sin", "Sin terminar"],
        ])}
        {opciones("charla", "Todos los contactos", [["si", "Quieren charlar"]])}
      </div>
      <details className="mt-4">
        <summary className="mono-label cursor-pointer">Mensaje de WhatsApp</summary>
        {(
          [
            ["diagnostico", "Después de ¿Qué tan digital es tu negocio?"],
            ["satisfaccion", "Después de Qué piensan tus clientes"],
            ["decidir", "Después de Qué te deja ganancia"],
          ] as const
        ).map(([actividad, etiqueta]) => (
          <label key={actividad} className="mt-2 block max-w-3xl text-sm font-semibold">
            {etiqueta}
            <textarea
              className="mt-1 w-full border border-dashed p-3 font-normal"
              rows={3}
              value={mensajes[actividad]}
              onChange={(e) => {
                const nuevos = { ...mensajes, [actividad]: e.target.value };
                setMensajes(nuevos);
                guardar("tacuara:mensajes", nuevos);
              }}
            />
          </label>
        ))}
        <p className="text-sm text-muted">Se reemplazan {"{nombre} y {negocio}"}. En el diagnóstico también {"{frente} y {costo}"}; en satisfacción y decidir con datos, {"{no_sabe}"}.</p>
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
                const d = diagnostico(f);
                const antes = otros(f);
                return (
                  <tr key={f.id} className="dashed-b align-top">
                    <td className="p-2 font-bold">
                      {f.nombre}
                      {f.quiere_charla && <span className="mono-label ml-2 bg-accent px-2 text-[#14170f]">Quiere charlar</span>}
                      <span className="block font-normal text-muted">{f.eventos.nombre}</span>
                      {antes.length > 0 && <span className="block font-normal text-impact">También en: {antes.join(", ")}</span>}
                      <button className="mono-label mt-1 text-error underline" onClick={() => borrar(f)}>
                        Borrar
                      </button>
                    </td>
                    <td className="p-2">
                      {d ? (
                        <a className="underline" href={`/r/${x!.token}`} target="_blank" rel="noreferrer">
                          {f.negocio}
                        </a>
                      ) : (
                        f.negocio
                      )}
                      <span className="block text-muted">{f.localidad}</span>
                    </td>
                    <td className="p-2">{f.rubro && rubro(f.rubro)}</td>
                    <td className="p-2">
                      <a className="btn-dashed !min-h-9 !px-3" href={enlaceWhatsapp(f)} target="_blank" rel="noreferrer">
                        WhatsApp
                      </a>
                      <span className="block text-muted">{f.whatsapp}</span>
                      {f.email && (
                        <a className="block underline" href={`mailto:${f.email}`}>
                          {f.email}
                        </a>
                      )}
                    </td>
                    <td className="p-2 text-lg font-extrabold tabular-nums">{d?.indice ?? "—"}</td>
                    <td className="p-2">{!x ? <span className="text-tierra">Sin terminar</span> : d ? nivel(d.nivel) : nivelPropio(f) || "Respondió"}</td>
                    <td className="p-2">
                      {frente(d?.frente_debil)}
                      <span className="block text-muted">{enElMapa(f)}</span>
                    </td>
                    <td className="p-2 tabular-nums">{d ? pesos.format(d.costo_total) : ""}</td>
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
      {pedido && <Confirmacion {...pedido} cerrar={() => setPedido(undefined)} />}
    </>
  );
}
