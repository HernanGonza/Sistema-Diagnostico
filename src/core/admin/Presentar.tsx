import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";

import { DIMENSIONES, nombreDe, ordenar, type Estadisticas } from "../../actividades/diagnostico/estadisticas";
import { VISTAS } from "../../actividades/diagnostico/Tablero";
import { Temario } from "../../actividades/diagnostico/Temario";
import { Aviso, Cargando, Logo } from "../marca/Pagina";
import { useEstadisticas, usePresentacion } from "./presentacion";
import { enlaceEvento } from "./supabase";

// Con una segunda actividad, VISTAS y Temario se eligen según evento.actividad.
const PESTANAS = [{ id: "recepcion", nombre: "Recepción" }, ...VISTAS];

export function Presentar() {
  const { id = "" } = useParams();
  const { evento, contenidos, estado, cambiar } = usePresentacion(id);
  const { datos, reconectando } = useEstadisticas<Estadisticas>(id, estado.filtros);
  const [oscuro, setOscuro] = useState(false);
  const [guia, setGuia] = useState(false);

  const pantallaCompleta = () =>
    document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof Element && e.target.closest("input, select, textarea")) return;
      const actual = PESTANAS.findIndex((p) => p.id === estado.vista);
      const irA = (i: number) => PESTANAS[i] && cambiar({ vista: PESTANAS[i].id });
      if (/^[1-5]$/.test(e.key)) irA(Number(e.key) - 1);
      else if (e.key === "ArrowRight") irA(actual + 1);
      else if (e.key === "ArrowLeft") irA(actual - 1);
      else if (e.key === "Escape") {
        if (estado.pregunta) cambiar({ pregunta: undefined });
        else if (estado.frente) cambiar({ frente: undefined });
      } else if (e.key.toLowerCase() === "f") pantallaCompleta();
      else if (e.key.toLowerCase() === "g") setGuia((g) => !g);
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [estado, cambiar]);

  if (evento === null) return <Aviso titulo="No existe" texto="Ese evento no está en la base." />;
  if (!evento || !contenidos) return <Cargando />;

  const vista = VISTAS.find((v) => v.id === estado.vista);
  const hayFiltros = Object.values(estado.filtros).some(Boolean);

  return (
    <div
      className={`proyeccion flex flex-col bg-background text-ink ${oscuro ? "oscuro" : ""}`}
    >
      <header className="dashed-b flex items-center gap-[1.2em] px-[1.2em] py-[0.5em] chico:flex-wrap chico:px-3">
        <Link to="/admin" aria-label="Volver al panel">
          <Logo />
        </Link>
        <nav className="flex gap-[0.4em] chico:order-last chico:w-full chico:flex-wrap">
          {PESTANAS.map((p, i) => (
            <button
              key={p.id}
              aria-current={estado.vista === p.id || undefined}
              onClick={() => cambiar({ vista: p.id })}
              className={`border px-[0.8em] py-[0.3em] text-[1.15em] font-extrabold whitespace-nowrap chico:min-h-11 ${
                estado.vista === p.id ? "border-accent bg-accent text-[#14170f]" : "border-dashed border-muted"
              }`}
            >
              <span className="mono-label mr-[0.5em] opacity-60">{i + 1}</span>
              {p.nombre}
            </button>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-[1em]">
          {reconectando && (
            <span className="mono-label text-tierra" role="status">
              ● reconectando
            </span>
          )}
          <button className="mono-label underline" onClick={() => setOscuro(!oscuro)}>
            {oscuro ? "Claro" : "Oscuro"}
          </button>
          <button className="mono-label underline chico:hidden" onClick={pantallaCompleta}>
            Pantalla completa (F)
          </button>
          <button className="mono-label underline" onClick={() => setGuia(!guia)}>
            Guía (G)
          </button>
        </div>
      </header>

      {vista && datos && (
        <div className="dashed-b flex items-center gap-[0.8em] px-[1.2em] py-[0.4em] chico:flex-wrap chico:px-3">
          {DIMENSIONES.map(([dim, nombre]) => (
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
              {ordenar(contenidos, dim, datos.opciones[dim]?.map((o) => o.valor) ?? []).map((valor) => (
                <option key={valor} value={valor}>
                  {nombreDe(contenidos, dim, valor)}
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
        <main className="min-w-0 flex-1 p-[1.2em] chico:flex-none chico:p-3">
          {estado.vista === "recepcion" || !vista ? (
            <Recepcion slug={evento.slug} nombre={evento.nombre} total={datos?.total_sala ?? 0} />
          ) : !datos ? (
            <p className="mono-label">Cargando…</p>
          ) : !datos.suficiente ? (
            <p className="display flex h-full items-center justify-center text-center text-[2.4em]">
              {hayFiltros ? "Pocas respuestas en este grupo" : "Esperando al menos 3 respuestas"}
            </p>
          ) : (
            <vista.Vista datos={datos} contenidos={contenidos} estado={estado} cambiar={cambiar} />
          )}
        </main>
        {guia && datos && (
          <aside className="w-[26rem] shrink-0 overflow-y-auto border-l border-ink chico:w-full chico:border-t chico:border-l-0">
            <Temario datos={datos} contenidos={contenidos} estado={estado} cambiar={cambiar} />
          </aside>
        )}
      </div>
    </div>
  );
}

function Recepcion({ slug, nombre, total }: { slug: string; nombre: string; total: number }) {
  const url = enlaceEvento(slug);
  const [qr, setQr] = useState("");
  useEffect(() => {
    QRCode.toDataURL(url, { width: 1200, margin: 2 }).then(setQr);
  }, [url]);
  return (
    <div className="flex h-full items-center justify-center gap-[4em] chico:h-auto chico:flex-col chico:gap-4 chico:text-center">
      {qr && <img src={qr} alt={`Código QR para entrar a ${url}`} className="aspect-square h-full max-h-full min-h-0 object-contain chico:h-auto chico:w-full chico:max-w-72" />}
      <div className="flex max-w-[26em] flex-col gap-[1.2em]">
        <p className="mono-label !text-[1em]">{nombre}</p>
        <h1 className="display text-[3.6em]">Escaneá y respondé</h1>
        <p className="text-[1.5em] font-bold break-all">{url.replace(/^https?:\/\//, "")}</p>
        <p aria-live="polite">
          <span className="display block text-[8em] text-impact tabular-nums">{total}</span>
          <span className="text-[1.6em]">{total === 1 ? "negocio ya respondió" : "negocios ya respondieron"}</span>
        </p>
      </div>
    </div>
  );
}
