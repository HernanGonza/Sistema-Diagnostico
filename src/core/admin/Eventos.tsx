import { useCallback, useEffect, useState, type FormEvent } from "react";
import QRCode from "qrcode";
import { Link } from "react-router";

import { Confirmacion, Dialogo, type Pedido } from "./Dialogo";
import { paneles } from "./panel";
import { enlaceEvento, leerContenidos, supabase, type EventoAdmin } from "./supabase";

type Fila = EventoAdmin & { respuestas: { count: number }[]; participantes: { count: number }[] };

const aSlug = (t: string) =>
  t
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);

/** Por localidad, en orden alfabético; los que no tienen, al final. */
function agrupar(filas: Fila[]): [string, Fila[]][] {
  const grupos = new Map<string, Fila[]>();
  for (const f of filas) {
    const clave = f.localidad?.trim() || "Sin localidad";
    grupos.set(clave, [...(grupos.get(clave) ?? []), f]);
  }
  return [...grupos].sort(
    ([a], [b]) => Number(a === "Sin localidad") - Number(b === "Sin localidad") || a.localeCompare(b, "es"),
  );
}

export function Eventos() {
  const [filas, setFilas] = useState<Fila[]>();
  const [editando, setEditando] = useState<Partial<EventoAdmin>>();
  const [qr, setQr] = useState<{ titulo: string; url: string }>();
  const [pedido, setPedido] = useState<Pedido>();
  const [error, setError] = useState("");

  const cargar = useCallback(async () => {
    const { data, error } = await supabase
      .from("eventos")
      .select("*, respuestas(count), participantes(count)")
      .order("created_at", { ascending: false });
    if (error) setError("No se pudieron cargar los eventos.");
    else setFilas(data as Fila[]);
  }, []);
  useEffect(() => {
    cargar();
  }, [cargar]);

  const cambiarAbierto = async (e: Fila) => {
    const { error } = await supabase.from("eventos").update({ abierto: !e.abierto }).eq("id", e.id);
    if (error) setError("No se pudo cambiar el estado.");
    cargar();
  };

  const cuenta = (e: Fila) => `${e.respuestas[0]?.count ?? 0} respuestas y ${e.participantes[0]?.count ?? 0} contactos`;

  // Solo eventos de prueba: sirve para limpiar después de usar el simulador.
  const vaciar = (e: Fila) =>
    setPedido({
      titulo: `Vaciar "${e.nombre}"`,
      texto: <p>Se borran sus {cuenta(e)}. El evento y su QR siguen funcionando.</p>,
      accion: "Vaciar",
      hacer: async () => {
        const { error } = await supabase.from("participantes").delete().eq("evento_id", e.id);
        const otra = await supabase.from("respuestas").delete().eq("evento_id", e.id);
        // También se reinicia lo marcado en la guía y el guion, para volver a ensayar.
        const estado = await supabase
          .from("eventos")
          .update({ estado_presentacion: {}, finalizado_at: null, asistentes: null, nota_reporte: null })
          .eq("id", e.id);
        await cargar();
        if (error || otra.error || estado.error) return "No se pudo borrar. Probá de nuevo.";
      },
    });

  const marcar = async (e: Fila, cambio: Partial<EventoAdmin>) => {
    const { error } = await supabase.from("eventos").update(cambio).eq("id", e.id);
    if (error) return "No se pudo guardar. Probá de nuevo.";
    await cargar();
  };

  const finalizar = (e: Fila) =>
    setPedido({
      titulo: `Finalizar "${e.nombre}"`,
      texto: <p>El evento deja de recibir respuestas y queda listo para descargar su reporte. Tiene {cuenta(e)}.</p>,
      accion: "Finalizar evento",
      reversible: true,
      hacer: () => marcar(e, { abierto: false, finalizado_at: new Date().toISOString() }),
    });

  const reabrir = (e: Fila) =>
    setPedido({
      titulo: `Reabrir "${e.nombre}"`,
      texto: <p>Vuelve a recibir respuestas.</p>,
      accion: "Reabrir evento",
      reversible: true,
      hacer: () => marcar(e, { abierto: true, finalizado_at: null }),
    });

  // Al borrar el evento, la base borra en cascada sus contactos y respuestas.
  const borrar = (e: Fila) =>
    setPedido({
      titulo: `Borrar "${e.nombre}"`,
      texto: (
        <>
          <p>
            Se borra el evento con sus {cuenta(e)}. El QR y el link /{e.slug} dejan de funcionar.
          </p>
          {!e.es_prueba && !!e.participantes[0]?.count && (
            <p className="font-bold text-error">
              No es un evento de prueba. Si querés conservar los contactos, exportá antes el CSV desde Participantes.
            </p>
          )}
        </>
      ),
      accion: "Borrar evento",
      hacer: async () => {
        const { data, error } = await supabase.from("eventos").delete().eq("id", e.id).select("id");
        if (error || !data?.length) return "No se pudo borrar. Probá de nuevo.";
        await cargar();
      },
    });

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="display text-4xl">Eventos</h1>
        <button className="btn-solid" onClick={() => setEditando({ abierto: true, es_prueba: false })}>
          Nuevo evento
        </button>
      </div>
      {error && <p className="mt-3 font-semibold text-error">{error}</p>}
      {!filas && <p className="mono-label mt-6">Cargando…</p>}
      {agrupar(filas ?? []).map(([localidad, eventos]) => (
      <section key={localidad} className="mt-8">
        <h2 className="mono-label border-b border-ink pb-1">
          {localidad} · {eventos.length === 1 ? "1 evento" : `${eventos.length} eventos`}
        </h2>
        <ul className="flex flex-col">
        {eventos.map((e) => (
          <li key={e.id} className="dashed-b flex flex-wrap items-center gap-4 py-4">
            <div className="min-w-56 flex-1">
              <span className={`mono-label inline-block px-2 py-0.5 ${paneles[e.actividad]?.color}`}>
                {paneles[e.actividad]?.nombre}
              </span>
              <h3 className="mt-1 text-xl font-extrabold">{e.nombre}</h3>
              <p className="mono-label text-muted">
                /{e.slug}
                {e.fecha && ` · ${e.fecha.split("-").reverse().join("/")}`}
                {e.es_prueba && " · de prueba"}
              </p>
              <p className="text-sm">
                {e.respuestas[0]?.count ?? 0} respuestas · {e.participantes[0]?.count ?? 0} contactos
              </p>
            </div>
            {e.finalizado_at ? (
              <>
                <span className="mono-label bg-ink px-3 py-2 text-background">Finalizado</span>
              </>
            ) : (
              <button
                className={`mono-label border px-3 py-2 ${e.abierto ? "border-accent bg-warm" : "border-dashed text-muted"}`}
                onClick={() => cambiarAbierto(e)}
                title="Cambiar estado"
              >
                {e.abierto ? "Abierto" : "Cerrado"}
              </button>
            )}
            <Link className="btn-solid" to={`/admin/eventos/${e.id}/presentar`}>
              Presentar
            </Link>
            <button className="btn-dashed" onClick={() => setQr({ titulo: e.nombre, url: enlaceEvento(e.slug) })}>
              QR
            </button>
            <button
              className="btn-dashed"
              onClick={() => setQr({ titulo: "Guía del capacitador", url: `${location.origin}/admin/eventos/${e.id}/guia` })}
            >
              Guía
            </button>
            <Link className="btn-dashed" to={`/admin/eventos/${e.id}/guion`}>
              Guion
            </Link>
            <Link className={e.finalizado_at ? "btn-solid" : "btn-dashed"} to={`/admin/eventos/${e.id}/reporte`}>
              Reporte
            </Link>
            <button className="btn-dashed" onClick={() => setEditando(e)}>
              Editar
            </button>
            {e.finalizado_at ? (
              <button className="mono-label underline" onClick={() => reabrir(e)}>
                Reabrir
              </button>
            ) : (
              <button className="btn-dashed" onClick={() => finalizar(e)}>
                Finalizar
              </button>
            )}
            {e.es_prueba && (
              <button className="mono-label underline" onClick={() => vaciar(e)}>
                Vaciar
              </button>
            )}
            <button className="mono-label text-error underline" onClick={() => borrar(e)}>
              Borrar
            </button>
          </li>
        ))}
        </ul>
      </section>
      ))}
      {editando && (
        <Edicion
          evento={editando}
          cerrar={() => setEditando(undefined)}
          listo={() => {
            setEditando(undefined);
            cargar();
          }}
        />
      )}
      {qr && <Qr {...qr} cerrar={() => setQr(undefined)} />}
      {pedido && <Confirmacion {...pedido} cerrar={() => setPedido(undefined)} />}
    </>
  );
}

function Edicion({ evento, cerrar, listo }: { evento: Partial<EventoAdmin>; cerrar: () => void; listo: () => void }) {
  const [localidades, setLocalidades] = useState<string[]>([]);
  const [slug, setSlug] = useState(evento.slug ?? "");
  const [error, setError] = useState("");
  const nuevo = !evento.id;

  useEffect(() => {
    leerContenidos("diagnostico").then((c) => setLocalidades(c.localidades ?? []), () => {});
  }, []);

  const guardar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const texto = (k: string) => String(f.get(k) ?? "").trim() || null;
    const datos = {
      nombre: texto("nombre"),
      slug,
      // El tipo se elige al crear y no cambia: las respuestas quedarían sin sentido.
      ...(nuevo ? { actividad: texto("actividad") } : {}),
      fecha: texto("fecha"),
      lugar: texto("lugar"),
      localidad: texto("localidad"),
      abierto: !evento.finalizado_at && f.has("abierto"),
      es_prueba: f.has("es_prueba"),
    };
    const { error } = nuevo
      ? await supabase.from("eventos").insert(datos)
      : await supabase.from("eventos").update(datos).eq("id", evento.id!);
    if (!error) return listo();
    setError(
      error.code === "23505"
        ? "Ya hay un evento con ese link."
        : error.code === "23514"
          ? "El link lleva entre 2 y 40 letras minúsculas, números o guiones."
          : "No se pudo guardar.",
    );
  };

  const campo = (nombre: keyof EventoAdmin, etiqueta: string, extra: object = {}) => (
    <label className="field-label">
      {etiqueta}
      <input name={nombre} defaultValue={String(evento[nombre] ?? "")} className="field-input" {...extra} />
    </label>
  );

  return (
    <Dialogo cerrar={cerrar}>
      <form onSubmit={guardar} className="flex flex-col gap-4">
        <h2 className="display text-2xl">{nuevo ? "Nuevo evento" : "Editar evento"}</h2>
        <label className="field-label">
          Tipo de evento
          <select name="actividad" className="field-input" defaultValue={evento.actividad ?? ""} disabled={!nuevo} required>
            <option value="" disabled>
              Elegí uno
            </option>
            {Object.entries(paneles).map(([valor, p]) => (
              <option key={valor} value={valor}>
                {p.nombre}
              </option>
            ))}
          </select>
        </label>
        {campo("nombre", "Nombre", {
          required: true,
          maxLength: 80,
          onChange: (e: React.ChangeEvent<HTMLInputElement>) => nuevo && setSlug(aSlug(e.target.value)),
        })}
        <label className="field-label">
          Link (/e/…)
          <input className="field-input" value={slug} required onChange={(e) => setSlug(e.target.value.toLowerCase())} />
        </label>
        {!nuevo && slug !== evento.slug && (
          <p className="text-sm text-error">Si cambiás el link, los QR ya impresos dejan de funcionar.</p>
        )}
        {campo("fecha", "Fecha", { type: "date" })}
        {campo("lugar", "Lugar", { maxLength: 120 })}
        {campo("localidad", "Localidad", { list: "localidades-admin" })}
        <datalist id="localidades-admin">
          {localidades.map((l) => (
            <option key={l} value={l} />
          ))}
        </datalist>
        {evento.finalizado_at ? (
          <p className="text-sm text-muted">Evento finalizado: no recibe respuestas. Para volver a abrirlo, usá "Reabrir".</p>
        ) : (
          <label className="flex items-center gap-3">
            <input type="checkbox" name="abierto" defaultChecked={evento.abierto} className="size-5" />
            Abierto (recibe respuestas)
          </label>
        )}
        <label className="flex items-center gap-3">
          <input type="checkbox" name="es_prueba" defaultChecked={evento.es_prueba} className="size-5" />
          De prueba (no entra en los promedios)
        </label>
        {error && <p className="font-semibold text-error">{error}</p>}
        <div className="flex justify-end gap-3">
          <button type="button" className="btn-dashed" onClick={cerrar}>
            Cancelar
          </button>
          <button className="btn-solid">Guardar</button>
        </div>
      </form>
    </Dialogo>
  );
}

function Qr({ titulo, url, cerrar }: { titulo: string; url: string; cerrar: () => void }) {
  const [svg, setSvg] = useState("");
  const [png, setPng] = useState("");
  const [aviso, setAviso] = useState("");

  useEffect(() => {
    QRCode.toString(url, { type: "svg", margin: 2 }).then(setSvg);
    QRCode.toDataURL(url, { width: 1200, margin: 2 }).then(setPng);
  }, [url]);

  const archivo = aSlug(titulo) || "qr";
  const copiar = () =>
    navigator.clipboard.writeText(url).then(
      () => setAviso("Link copiado."),
      () => setAviso("Seleccioná y copiá el link."),
    );

  return (
    <Dialogo cerrar={cerrar}>
      <h2 className="display text-2xl">{titulo}</h2>
      {png && <img src={png} alt={`Código QR de ${url}`} className="mx-auto my-3 w-72" />}
      <p className="text-center text-sm break-all">{url}</p>
      {/\/\/(localhost|127\.)/.test(url) && (
        <p className="mt-2 text-sm text-error">
          Este QR apunta a tu computadora y no abre desde un celular. Funciona al publicar la app.
        </p>
      )}
      <div className="mt-4 flex flex-wrap justify-center gap-3">
        <a className="btn-dashed" href={png} download={`${archivo}.png`}>
          PNG
        </a>
        <a className="btn-dashed" href={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`} download={`${archivo}.svg`}>
          SVG
        </a>
        <button className="btn-dashed" onClick={copiar}>
          Copiar link
        </button>
        <button className="btn-solid" onClick={cerrar}>
          Cerrar
        </button>
      </div>
      {aviso && <p className="mt-2 text-center text-sm">{aviso}</p>}
    </Dialogo>
  );
}
