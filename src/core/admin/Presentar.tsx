import QRCode from "qrcode";
import { useEffect, useState, type ReactNode } from "react";
import { Link, useParams } from "react-router";

import { Numero } from "../marca/animado";
import { Aviso, Cargando, Logo } from "../marca/Pagina";
import { CHARLAS, irAPaso } from "./charlas";
import { Diapositiva, Pasador } from "./Diapositiva";
import { paneles } from "./panel";
import { useEstadisticas, usePresentacion } from "./presentacion";
import { enlaceEvento } from "./supabase";

export function Presentar() {
  const { id = "" } = useParams();
  const { evento, contenidos, estado, cambiar } = usePresentacion(id);
  const { datos, reconectando } = useEstadisticas<any>(id, estado.filtros);
  const panel = paneles[evento?.actividad ?? ""];
  const pasos = CHARLAS[evento?.actividad ?? ""] ?? [];
  const numero = Math.min(estado.paso ?? 0, Math.max(0, pasos.length - 1));
  const pestanas = [{ id: "diapo", nombre: "Charla" }, { id: "recepcion", nombre: "QR" }, ...(panel?.vistas ?? [])];
  const [oscuro, setOscuro] = useState(false);
  const [guia, setGuia] = useState(false);

  const pantallaCompleta = () =>
    document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof Element && e.target.closest("input, select, textarea")) return;
      // Espacio y Enter sobre un botón ya lo accionan: no avanzar además.
      if ((e.key === " " || e.key === "Enter") && e.target instanceof Element && e.target.closest("button, a")) return;
      // Flechas, espacio y las teclas de los controles de presentación pasan de paso.
      if (/^[1-9]$/.test(e.key)) {
        const destino = pestanas[Number(e.key) - 1];
        if (destino) cambiar({ vista: destino.id });
      } else if (["ArrowRight", "PageDown", " "].includes(e.key)) {
        e.preventDefault();
        irAPaso(pasos, numero + 1, cambiar);
      } else if (["ArrowLeft", "PageUp"].includes(e.key)) {
        e.preventDefault();
        irAPaso(pasos, numero - 1, cambiar);
      } else if (e.key === "Escape") {
        if (estado.pregunta) cambiar({ pregunta: undefined });
        else if (estado.frente) cambiar({ frente: undefined });
      } else if (e.key.toLowerCase() === "f") pantallaCompleta();
      else if (e.key.toLowerCase() === "g") setGuia((g) => !g);
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [estado, cambiar, panel]);

  if (evento === null) return <Aviso titulo="No existe" texto="Ese evento no está en la base." />;
  if (!evento || !contenidos || !panel) return <Cargando />;

  const vista = panel.vistas.find((v) => v.id === estado.vista);
  const hayFiltros = Object.values(estado.filtros).some(Boolean);

  return (
    <div
      className={`proyeccion flex flex-col bg-background text-ink ${oscuro ? "oscuro" : ""}`}
    >
      <header className="dashed-b flex items-center gap-[1em] px-[1.2em] py-[0.5em] chico:flex-wrap chico:px-3">
        <Link to="/admin" aria-label="Volver al panel" className="shrink-0">
          <Logo />
        </Link>
        <nav className="flex min-w-0 flex-wrap gap-[0.4em] chico:order-last chico:w-full">
          {pestanas.map((p, i) => (
            <button
              key={p.id}
              aria-current={estado.vista === p.id || undefined}
              onClick={() => cambiar({ vista: p.id })}
              className={`border px-[0.8em] py-[0.3em] font-extrabold whitespace-nowrap chico:min-h-11 ${pestanas.length > 5 ? "px-[0.6em]!" : "text-[1.15em]"} ${
                estado.vista === p.id ? "border-accent bg-accent text-[#14170f]" : "border-dashed border-muted"
              }`}
            >
              <span className="mono-label mr-[0.5em] opacity-60">{i + 1}</span>
              {p.nombre}
            </button>
          ))}
        </nav>
        <div className="ml-auto flex shrink-0 items-center gap-[0.8em] whitespace-nowrap">
          {reconectando && (
            <span className="mono-label text-tierra" role="status">
              <span title="Reconectando">●</span> <span className={pestanas.length > 5 ? "sr-only" : ""}>reconectando</span>
            </span>
          )}
          <button className="mono-label underline" onClick={() => setOscuro(!oscuro)}>
            {oscuro ? "Claro" : "Oscuro"}
          </button>
          <button className="mono-label underline chico:hidden" onClick={pantallaCompleta}>
            {pestanas.length > 5 ? "Completa (F)" : "Pantalla completa (F)"}
          </button>
          <button className="mono-label underline" onClick={() => setGuia(!guia)}>
            Guía (G)
          </button>
        </div>
      </header>

      {vista && datos && (
        <div className="dashed-b flex items-center gap-[0.8em] px-[1.2em] py-[0.4em] chico:flex-wrap chico:px-3">
          {panel.filtros.map(({ id: dim, nombre, opciones }) => (
            <select
              key={dim}
              aria-label={nombre}
              value={estado.filtros[dim] ?? ""}
              onChange={(e) => {
                cambiar({ filtros: { ...estado.filtros, [dim]: e.target.value || undefined } });
                e.target.blur();
              }}
              className={`max-w-full rounded-full border bg-background px-[0.8em] py-[0.2em] chico:min-h-11 ${
                estado.filtros[dim] ? "border-accent font-extrabold" : "border-muted"
              }`}
            >
              <option value="">{nombre}: todos</option>
              {opciones(contenidos, (datos.opciones[dim] ?? []).map((o: { valor: string }) => o.valor)).map(([valor, texto]) => (
                <option key={valor} value={valor}>
                  {texto}
                </option>
              ))}
            </select>
          ))}
          {hayFiltros && (
            <button className="underline" onClick={() => cambiar({ filtros: {} })}>
              Limpiar
            </button>
          )}
          <span className="mono-label ml-auto !text-[1em]">
            {datos.total} de {datos.total_sala} respuestas
          </span>
        </div>
      )}

      <div className="flex min-h-0 flex-1 chico:flex-col">
        <main className="flex min-w-0 flex-1 flex-col gap-[0.8em] p-[1.2em] chico:flex-none chico:p-3">
          {vista?.Demo && <vista.Demo localidad={evento.localidad} />}
          <div key={`${estado.vista}-${numero}`} className="min-h-0 flex-1 chico:flex-none">
          {estado.vista === "diapo" && pasos[numero] && pasos[numero].tipo !== "vista" ? (
            <Diapositiva paso={pasos[numero]} evento={evento} />
          ) : estado.vista === "recepcion" || !vista ? (
            <Recepcion
              slug={evento.slug}
              nombre={evento.nombre}
              total={datos?.total_sala ?? 0}
              contador={panel.contador}
              detalle={panel.Recepcion && datos && <panel.Recepcion datos={datos} contenidos={contenidos} />}
            />
          ) : !datos ? (
            <p className="mono-label">Cargando…</p>
          ) : !datos.suficiente ? (
            <p className="display flex h-full items-center justify-center text-center text-[2.4em]">
              {hayFiltros ? "Pocas respuestas en este grupo" : "Esperando al menos 3 respuestas"}
            </p>
          ) : (
            <vista.Vista datos={datos} contenidos={contenidos} estado={estado} cambiar={cambiar} />
          )}
          </div>
          <div className="dashed-t pt-[0.5em] print:hidden">
            <Pasador pasos={pasos} estado={estado} cambiar={cambiar} />
          </div>
        </main>
        {guia && datos && (
          <aside className="w-[26rem] shrink-0 overflow-y-auto border-l border-ink chico:w-full chico:border-t chico:border-l-0">
            <panel.Temario datos={datos} contenidos={contenidos} estado={estado} cambiar={cambiar} />
          </aside>
        )}
      </div>
    </div>
  );
}

function Recepcion({
  slug,
  nombre,
  total,
  contador,
  detalle,
}: {
  slug: string;
  nombre: string;
  total: number;
  contador: [string, string];
  detalle?: ReactNode;
}) {
  const url = enlaceEvento(slug);
  const [qr, setQr] = useState("");
  useEffect(() => {
    QRCode.toDataURL(url, { width: 1200, margin: 2 }).then(setQr);
  }, [url]);
  return (
    <div className="flex h-full items-center justify-center gap-[4em] chico:h-auto chico:flex-col chico:gap-4 chico:text-center">
      {qr && <img src={qr} alt={`Código QR para entrar a ${url}`} className="pop aspect-square h-full max-h-full min-h-0 object-contain chico:h-auto chico:w-full chico:max-w-72" />}
      <div className="entra flex max-w-[26em] flex-col gap-[1.2em]">
        <p className="mono-label !text-[1em]">{nombre}</p>
        <h1 className="display text-[3.6em]">Escaneá y respondé</h1>
        <p className="text-[1.5em] font-bold break-all">{url.replace(/^https?:\/\//, "")}</p>
        <p aria-live="polite">
          <span className={`display block text-impact tabular-nums ${detalle ? "text-[5em]" : "text-[8em]"}`}>
            <Numero valor={total} />
          </span>
          <span className="text-[1.6em]">{contador[total === 1 ? 0 : 1]}</span>
        </p>
        {detalle}
      </div>
    </div>
  );
}
