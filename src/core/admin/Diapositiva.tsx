// Diapositivas del proyector y controles para pasarlas. Los tamaños van en "em", como en las vistas.
import type { ReactNode } from "react";

import { Bauhaus, palettes, ShapeStrip } from "../marca/bauhaus";
import { irAPaso, tituloDe, type Paso } from "./charlas";
import type { Estado } from "./presentacion";

export function Diapositiva({ paso }: { paso: Paso }) {
  if (paso.tipo === "vista") return null;

  if (paso.tipo === "portada" || paso.tipo === "frase") {
    const portada = paso.tipo === "portada";
    return (
      <div className={`aparecer flex h-full flex-col ${portada ? "bg-ink text-background" : ""}`}>
        <div className="flex min-h-0 flex-1 items-center gap-[2em] px-[2.5em] py-[1.5em] chico:flex-col chico:px-4">
          <div className="flex flex-1 flex-col gap-[1em]">
            <Sobre texto={paso.sobre} />
            <h1 className="display text-[4.8em] text-balance chico:text-[2.4em]">{paso.titulo}</h1>
            {paso.texto && <p className="max-w-[24em] text-[1.8em] leading-snug chico:text-[1.2em]">{paso.texto}</p>}
          </div>
          <Bauhaus
            kind={portada ? "diagnose" : "statement"}
            palette={portada ? palettes.onInk : palettes.onPaper}
            className="h-[70%] max-h-[24em] w-[24%] shrink-0 chico:h-32 chico:w-32"
          />
        </div>
        {portada && <ShapeStrip />}
      </div>
    );
  }

  if (paso.tipo === "cifra")
    return (
      <Marco sobre={paso.sobre} fuente={paso.fuente}>
        <p className="display text-[11em] text-impact tabular-nums chico:text-[3.5em]">{paso.cifra}</p>
        <p className="max-w-[22em] text-[2.4em] leading-snug font-bold chico:text-[1.3em]">{paso.texto}</p>
      </Marco>
    );

  if (paso.tipo === "mito")
    return (
      <Marco sobre={paso.sobre}>
        <p className="display max-w-[18em] text-[3.4em] text-muted chico:text-[1.8em]">{paso.mito}</p>
        <div className="bg-ink px-[1.5em] py-[1.2em] text-background">
          <p className="mono-label !text-[1em] text-accent">En realidad</p>
          <p className="mt-[0.3em] max-w-[28em] text-[2em] leading-snug font-bold chico:text-[1.2em]">{paso.realidad}</p>
        </div>
      </Marco>
    );

  if (paso.tipo === "lista")
    return (
      <Marco sobre={paso.sobre} titulo={paso.titulo} fuente={paso.fuente}>
        <ol className="flex flex-col gap-[0.5em]">
          {paso.puntos.map((t, i) => (
            <li key={t} className="dashed-b flex items-baseline gap-[1em] pb-[0.5em]">
              <span className="display text-[2.4em] text-impact chico:text-[1.4em]">{i + 1}</span>
              <span className="text-[2.1em] leading-snug font-bold chico:text-[1.15em]">{t}</span>
            </li>
          ))}
        </ol>
      </Marco>
    );

  if (paso.tipo === "tarjetas")
    return (
      <Marco sobre={paso.sobre} titulo={paso.titulo} fuente={paso.fuente}>
        <div
          className="grid gap-[1em] chico:!grid-cols-1"
          style={{ gridTemplateColumns: `repeat(${paso.tarjetas.length}, minmax(0, 1fr))` }}
        >
          {paso.tarjetas.map((t, i) => (
            <div key={t.titulo} className="flex flex-col gap-[0.8em] border border-ink p-[1.2em]">
              <span className={`block size-[2.4em] ${["bg-accent", "bg-tierra", "bg-ink", "bg-impact"][i % 4]} ${i % 2 ? "rounded-full" : ""}`} aria-hidden="true" />
              <h2 className="display text-[1.9em] chico:text-[1.3em]">{t.titulo}</h2>
              <p className="text-[1.5em] leading-snug chico:text-[1em]">{t.texto}</p>
            </div>
          ))}
        </div>
      </Marco>
    );

  const maximo = Math.max(...paso.barras.map((b) => b[1]));
  return (
    <Marco sobre={paso.sobre} titulo={paso.titulo}>
      <div className="flex flex-col gap-[1em]">
        {paso.barras.map(([nombre, valor, texto]) => (
          <div key={nombre}>
            <p className="flex justify-between gap-4 text-[1.6em] font-bold chico:text-[1em]">
              <span>{nombre}</span>
              <span className="tabular-nums">{texto}</span>
            </p>
            <div className="h-[2em] bg-warm">
              <div className="h-full bg-accent" style={{ width: `${(valor / maximo) * 100}%` }} />
            </div>
          </div>
        ))}
      </div>
      {paso.texto && <p className="max-w-[30em] text-[1.8em] leading-snug chico:text-[1.1em]">{paso.texto}</p>}
    </Marco>
  );
}

function Sobre({ texto }: { texto: string }) {
  return <p className="mono-label !text-[1.2em] text-accent">{texto}</p>;
}

function Marco({ sobre, titulo, fuente, children }: { sobre: string; titulo?: string; fuente?: string; children: ReactNode }) {
  return (
    <div className="aparecer flex h-full flex-col gap-[1.2em] px-[2.5em] py-[1em] chico:h-auto chico:px-1">
      <Sobre texto={sobre} />
      {titulo && <h1 className="display text-[3.4em] text-balance chico:text-[1.8em]">{titulo}</h1>}
      <div className="flex min-h-0 flex-1 flex-col justify-center gap-[1.4em]">{children}</div>
      {fuente && <p className="dashed-t pt-[0.5em] text-[1em] text-muted">Fuente: {fuente}</p>}
    </div>
  );
}

type Controles = { pasos: Paso[]; estado: Estado; cambiar: (c: Partial<Estado>) => void };

/** Anterior y siguiente. Sirve en el proyector y como control remoto en el celular. */
export function Pasador({ pasos, estado, cambiar, notas = false }: Controles & { notas?: boolean }) {
  const i = Math.min(estado.paso ?? 0, pasos.length - 1);
  const paso = pasos[i];
  if (!paso) return null;
  // Si se miró otra pestaña, el primer toque vuelve a la presentación.
  const fuera = estado.vista !== (paso.tipo === "vista" ? paso.vista : "diapo");
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <button className="btn-dashed !min-h-11" disabled={i === 0} onClick={() => irAPaso(pasos, i - 1, cambiar)} aria-label="Paso anterior">
          ‹
        </button>
        <p className="min-w-0 flex-1 text-center text-sm leading-tight font-bold">
          {i + 1} de {pasos.length} · {tituloDe(paso)}
        </p>
        {fuera && (
          <button className="text-sm underline" onClick={() => irAPaso(pasos, i, cambiar)}>
            Volver acá
          </button>
        )}
        <button className="btn-solid !min-h-11" disabled={i === pasos.length - 1} onClick={() => irAPaso(pasos, i + 1, cambiar)} aria-label="Paso siguiente">
          ›
        </button>
      </div>
      {notas && (
        <ul className="list-disc pl-5 text-sm leading-snug">
          {paso.nota.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
