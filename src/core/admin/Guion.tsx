// Guion de los presentadores. No se proyecta. Los dos celulares comparten qué se hizo y cuándo empezaron.
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";

import { BotonRonda2 } from "../../actividades/decidir/Tablero";
import { Aviso, Cargando } from "../marca/Pagina";
import { CHARLAS, irAPaso, tituloDe } from "./charlas";
import { Pasador } from "./Diapositiva";
import { paneles } from "./panel";
import { useEstadisticas, usePresentacion } from "./presentacion";

export type Bloque = {
  id: string;
  titulo: string;
  minutos: number;
  quien: string;
  vista: string;
  opcional: boolean;
  /** Botón propio del bloque: habilitar la segunda ronda. */
  accion?: "ronda2";
  decir: string[];
  hacer: string[];
};

const SIN_FILTROS = {};

export function Guion() {
  const { id = "" } = useParams();
  const { evento, contenidos, estado, cambiar } = usePresentacion(id);
  // Siempre sobre toda la sala, aunque el proyector esté filtrado.
  const { datos } = useEstadisticas<any>(id, SIN_FILTROS);
  const [ahora, setAhora] = useState(Date.now);
  const [todo, setTodo] = useState(false);

  useEffect(() => {
    setAhora(Date.now()); // al arrancar el reloj no se usa una hora vieja
    const reloj = setInterval(() => setAhora(Date.now()), 15000);
    return () => clearInterval(reloj);
  }, [estado.inicio]);

  if (evento === null) return <Aviso titulo="No existe" texto="Ese evento no está en la base." />;
  const panel = paneles[evento?.actividad ?? ""];
  if (!evento || !contenidos || !panel) return <Cargando />;
  const bloques: Bloque[] = contenidos.guion ?? [];
  const pasos = CHARLAS[evento.actividad] ?? [];

  const valores = datos?.suficiente ? panel.datosGuion(datos, contenidos) : {};
  valores.respuestas = String(datos?.total_sala ?? 0);
  const completar = (t: string) => t.replace(/\{(\w+)\}/g, (_, k) => valores[k] ?? "…");

  const hecho = (b: Bloque) => estado.vistos.includes(`g:${b.id}`);
  const actual = bloques.find((b) => !hecho(b));
  const total = bloques.reduce((s, b) => s + b.minutos, 0);
  // Según el plan, al terminar el bloque actual deberían haber pasado estos minutos.
  const previsto = actual ? bloques.slice(0, bloques.indexOf(actual) + 1).reduce((s, b) => s + b.minutos, 0) : total;
  // El otro celular puede tener la hora corrida unos segundos: nunca menos que cero.
  const pasados = estado.inicio ? Math.max(0, Math.floor((ahora - estado.inicio) / 60000)) : 0;
  const atraso = pasados - previsto;

  const marcar = (b: Bloque) =>
    cambiar({ vistos: hecho(b) ? estado.vistos.filter((v) => v !== `g:${b.id}`) : [...estado.vistos, `g:${b.id}`] });

  return (
    <div className="mx-auto min-h-dvh max-w-[44rem] pb-[env(safe-area-inset-bottom)]">
      <header className="sticky top-0 z-10 border-b border-ink bg-background p-3 print:static">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="mono-label">{evento.nombre} · Guion</p>
          <nav className="flex gap-4 text-sm font-bold print:hidden">
            <Link className="underline" to="/admin">
              Panel
            </Link>
            <Link className="underline" to={`/admin/eventos/${id}/guia`}>
              Guía y pantalla
            </Link>
          </nav>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-3 print:hidden">
          {estado.inicio ? (
            <>
              <p role="status" className={`font-extrabold ${atraso > 0 ? "text-tierra" : "text-impact"}`}>
                Van {pasados} de {total} min{atraso > 0 ? ` · ${atraso} de atraso` : ""}
              </p>
              <button className="text-sm underline" onClick={() => cambiar({ inicio: undefined })}>
                Reiniciar reloj
              </button>
            </>
          ) : (
            <button className="btn-solid !min-h-10 !text-sm" onClick={() => cambiar({ inicio: Date.now() })}>
              Empezar el reloj
            </button>
          )}
          <span className="ml-auto flex gap-3 text-sm">
            <button className="underline" onClick={() => setTodo(!todo)}>
              {todo ? "Plegar" : "Ver todo"}
            </button>
            <button
              className="underline"
              onClick={() => {
                setTodo(true);
                setTimeout(() => window.print(), 100);
              }}
            >
              Imprimir
            </button>
          </span>
        </div>
        <div className="mt-2 print:hidden">
          <Pasador pasos={pasos} estado={estado} cambiar={cambiar} />
        </div>
      </header>

      <p className="px-3 pt-3 text-sm text-muted">
        <strong>A</strong> conduce. <strong>B</strong> maneja la pantalla y atiende la sala. Los bloques "si hay tiempo" se
        pueden saltear. Lo que está entre puntos suspensivos se completa solo cuando hay respuestas.
      </p>
      <ol className="flex flex-col gap-3 p-3">
        {bloques.map((b, i) => {
          const abierto = todo || b === actual;
          const desde = bloques.slice(0, i).reduce((s, x) => s + x.minutos, 0);
          // "vista" puede nombrar un paso de la presentación o una vista del proyector.
          const n = pasos.findIndex((p) => p.id === b.vista);
          const paso = pasos[n];
          const puesto = paso ? estado.paso === n && estado.vista === (paso.tipo === "vista" ? paso.vista : "diapo") : estado.vista === b.vista;
          return (
            <li
              key={b.id}
              className={`break-inside-avoid border ${b === actual ? "border-2 border-ink" : "border-dashed border-muted"} ${hecho(b) && !todo ? "opacity-55" : ""}`}
            >
              <details open={abierto} key={String(abierto)}>
                <summary className="cursor-pointer p-3">
                  <span className="mono-label block text-muted">
                    min {desde}–{desde + b.minutos} · {b.quien}
                    {b.opcional && " · si hay tiempo"}
                    {hecho(b) && " · hecho"}
                  </span>
                  <span className="text-lg font-extrabold">{b.titulo}</span>
                </summary>
                <div className="flex flex-col gap-3 px-3 pb-3">
                  <div>
                    <p className="mono-label text-muted">Decir</p>
                    {b.decir.map((t) => (
                      <p key={t} className="mt-1 leading-snug">
                        {completar(t)}
                      </p>
                    ))}
                  </div>
                  <div>
                    <p className="mono-label text-muted">Hacer</p>
                    <ul className="list-disc pl-5">
                      {b.hacer.map((t) => (
                        <li key={t}>{completar(t)}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </details>
              {b.accion === "ronda2" && (
                <div className="px-3 pb-3 print:hidden">
                  <BotonRonda2 estado={estado} cambiar={cambiar} />
                </div>
              )}
              <div className="flex gap-2 px-3 pb-3 print:hidden">
                {b.vista && (
                  <button
                    className="btn-solid flex-1 !text-sm"
                    onClick={() =>
                      paso ? irAPaso(pasos, n, cambiar) : cambiar({ vista: b.vista, frente: undefined, pregunta: undefined, filtros: {} })
                    }
                  >
                    {puesto ? "En pantalla: " : "Poner en pantalla: "}
                    {b.vista === "recepcion" ? "QR" : paso ? tituloDe(paso) : panel.vistas.find((v) => v.id === b.vista)?.nombre}
                  </button>
                )}
                <button className="btn-dashed !text-sm" onClick={() => marcar(b)}>
                  {hecho(b) ? "Deshacer" : "Hecho"}
                </button>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
