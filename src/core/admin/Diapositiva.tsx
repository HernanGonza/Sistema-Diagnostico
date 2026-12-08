// Diapositivas del proyector y controles para pasarlas. Los tamaños van en "em", como en las vistas.
import QRCode from "qrcode";
import { Fragment, useEffect, useState, type ReactNode } from "react";

import { atraso, Cien, Cifra, Dona, Leyenda, Numero } from "../marca/animado";
import { Bauhaus, palettes, ShapeStrip } from "../marca/bauhaus";
import { irAPaso, tituloDe, type Paso } from "./charlas";
import type { Estado } from "./presentacion";
import { enlaceCierre, supabase } from "./supabase";

export function Diapositiva({ paso, evento }: { paso: Paso; evento: { id: string; slug: string } }) {
  if (paso.tipo === "vista") return null;
  if (paso.tipo === "despedida") return <Despedida sobre={paso.sobre} titulo={paso.titulo} texto={paso.texto} evento={evento} />;

  if (paso.tipo === "portada" || paso.tipo === "frase") {
    const portada = paso.tipo === "portada";
    return (
      <div className={`aparecer flex h-full flex-col ${portada ? "bg-ink text-background" : ""}`}>
        <div className="flex min-h-0 flex-1 items-center gap-[2em] px-[2.5em] py-[1.5em] chico:flex-col chico:px-4">
          <div className="flex flex-1 flex-col gap-[1em]">
            <div className="entra">
              <Sobre texto={paso.sobre} />
            </div>
            <h1 className="display text-[4.8em] text-balance chico:text-[2.4em]">
              {paso.titulo.split(" ").map((palabra, i) => (
                <Fragment key={i}>
                  <span className="entra inline-block" style={atraso(150 + i * 90)}>
                    {palabra}
                  </span>{" "}
                </Fragment>
              ))}
            </h1>
            {paso.texto && (
              <p className="entra max-w-[24em] text-[1.8em] leading-snug chico:text-[1.2em]" style={atraso(700)}>
                {paso.texto}
              </p>
            )}
          </div>
          <div className="pop h-[70%] max-h-[24em] w-[24%] shrink-0 chico:h-32 chico:w-32" style={atraso(300)}>
            <Bauhaus kind={portada ? "diagnose" : "statement"} palette={portada ? palettes.onInk : palettes.onPaper} className="flota size-full" />
          </div>
        </div>
        {portada && (
          <div className="entra" style={atraso(900)}>
            <ShapeStrip />
          </div>
        )}
      </div>
    );
  }

  if (paso.tipo === "cifra") {
    const valor = Number(paso.cifra.replace("%", "").replace(",", "."));
    return (
      <Marco sobre={paso.sobre} fuente={paso.fuente}>
        <div className="flex items-center justify-between gap-[2em] chico:flex-col chico:items-start">
          <div className="flex flex-col gap-[1em]">
            <p className="pop display origin-left text-[11em] text-impact tabular-nums chico:text-[3.5em]">
              <Cifra texto={paso.cifra} />
            </p>
            <p className="entra max-w-[22em] text-[2.4em] leading-snug font-bold chico:text-[1.3em]" style={atraso(600)}>
              {paso.texto}
            </p>
          </div>
          {paso.grafico === "anillo" && (
            <Dona partes={[{ nombre: paso.cifra, valor, color: "var(--color-accent)" }]} total={100} grosor={16} className="w-[22em] chico:w-48" />
          )}
          {paso.grafico === "cien" && <Cien porcentaje={valor} className="w-[24em] chico:w-48" />}
        </div>
      </Marco>
    );
  }

  if (paso.tipo === "mito")
    return (
      <Marco sobre={paso.sobre}>
        <p className="entra display max-w-[18em] text-[3.4em] text-muted chico:text-[1.8em]">{paso.mito}</p>
        <div className="entra bg-ink px-[1.5em] py-[1.2em] text-background" style={atraso(900)}>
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
            <li key={t} className="entra dashed-b flex items-baseline gap-[1em] pb-[0.5em]" style={atraso(250 + i * 350)}>
              <span className="pop display text-[2.4em] text-impact chico:text-[1.4em]" style={atraso(400 + i * 350)}>
                {i + 1}
              </span>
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
            <div key={t.titulo} className="entra flex flex-col gap-[0.8em] border border-ink p-[1.2em]" style={atraso(250 + i * 300)}>
              <span className="pop block size-[2.4em]" style={atraso(500 + i * 300)} aria-hidden="true">
                <span className={`flota block size-full ${["bg-accent", "bg-tierra", "bg-ink", "bg-impact"][i % 4]} ${i % 2 ? "rounded-full" : ""}`} />
              </span>
              <h2 className="display text-[1.9em] chico:text-[1.3em]">{t.titulo}</h2>
              <p className="text-[1.5em] leading-snug chico:text-[1em]">{t.texto}</p>
            </div>
          ))}
        </div>
      </Marco>
    );

  return (
    <Marco sobre={paso.sobre} titulo={paso.titulo}>
      {paso.tipo === "notas" && <Notas grupos={paso.grupos} />}

      {paso.tipo === "dona" && (
        <div className="flex items-center justify-center gap-[3em] chico:flex-col">
          <Dona
            partes={paso.partes.map(([nombre, valor], i) => ({ nombre, valor, color: DOS[i]! }))}
            grosor={20}
            className="w-[22em] chico:w-56"
          >
            <span className="display text-[3.6em] tabular-nums chico:text-[2em]">
              <Cifra texto={paso.centro[0]} />
            </span>
            <span className="text-[1.4em] chico:text-[1em]">{paso.centro[1]}</span>
          </Dona>
          <div className="text-[2.2em] chico:text-[1.2em]">
            <Leyenda partes={paso.partes.map(([nombre, , texto], i) => ({ nombre, color: DOS[i]!, texto: <Cifra texto={texto} /> }))} />
          </div>
        </div>
      )}

      {paso.tipo === "columnas" && (
        <div className="flex min-h-0 flex-1 items-stretch justify-center gap-[3em] chico:min-h-[18em] chico:gap-4">
          {paso.columnas.map(([nombre, cuesta, queda], i) => (
            <div key={nombre} className="flex w-[14em] flex-col gap-[0.5em] text-center chico:w-32">
              <div className="flex min-h-0 flex-1 flex-col justify-end">
                {[
                  ["Queda", queda],
                  ["Cuesta", cuesta],
                ].map(([que, valor], j) => (
                  <div
                    key={que}
                    className="crece-y flex items-center justify-center overflow-hidden"
                    style={{ height: `${(Number(valor) / (cuesta + queda)) * 100}%`, background: DOS[1 - j], color: j ? "#fff" : "#14170f", ...atraso(300 + i * 900 + (1 - j) * 350) }}
                  >
                    <span className="text-[1.5em] font-extrabold tabular-nums chico:text-[1em]">
                      {que} $<Numero valor={Number(valor)} />
                    </span>
                  </div>
                ))}
              </div>
              <p className="text-[1.6em] font-bold chico:text-[1em]">{nombre}</p>
            </div>
          ))}
        </div>
      )}

      {paso.texto && (
        <p className="entra max-w-[30em] text-[1.8em] leading-snug chico:text-[1.1em]" style={atraso(1800)}>
          {paso.texto}
        </p>
      )}
    </Marco>
  );
}

function Despedida({ sobre, titulo, texto, evento }: { sobre: string; titulo: string; texto?: string; evento: { id: string; slug: string } }) {
  const url = enlaceCierre(evento.slug);
  const [qr, setQr] = useState("");
  const [total, setTotal] = useState(0);
  useEffect(() => {
    QRCode.toDataURL(url, { width: 1200, margin: 2 }).then(setQr);
  }, [url]);
  // Solo la cantidad: el promedio no se proyecta.
  useEffect(() => {
    const contar = () =>
      supabase
        .from("participantes")
        .select("id", { count: "exact", head: true })
        .eq("evento_id", evento.id)
        .not("valoracion", "is", null)
        .then(({ count }) => count !== null && setTotal(count));
    contar();
    const reloj = setInterval(contar, 4000);
    return () => clearInterval(reloj);
  }, [evento.id]);
  return (
    <div className="aparecer flex h-full items-center justify-center gap-[4em] bg-ink px-[2em] py-[1.5em] text-background chico:h-auto chico:flex-col chico:gap-4 chico:text-center">
      <div className="entra flex max-w-[24em] flex-col gap-[1.2em]">
        <Sobre texto={sobre} />
        <h1 className="display text-[4.8em] chico:text-[2.4em]">{titulo}</h1>
        <p className="text-[2em] leading-snug font-bold chico:text-[1.2em]">Escaneá: una sola pregunta sobre la jornada.</p>
        {texto && <p className="text-[1.5em] leading-snug chico:text-[1em]">{texto}</p>}
        <p className="text-[1.2em] font-bold break-all">{url.replace(/^https?:\/\//, "")}</p>
        <p className="mono-label !text-[1em] text-accent" aria-live="polite">
          {total} {total === 1 ? "respuesta" : "respuestas"}
        </p>
      </div>
      {qr && <img src={qr} alt={`Código QR para entrar a ${url}`} className="pop aspect-square h-[80%] min-h-0 object-contain chico:h-auto chico:w-full chico:max-w-72" />}
    </div>
  );
}

/** Colores de "cuesta" y "queda". */
const DOS = ["var(--color-tierra)", "var(--color-accent)"];

const NOTA = ["bg-tierra text-white", "bg-tierra text-white", "bg-warm", "bg-accent text-[#14170f]", "bg-accent text-[#14170f]"];

/** Una ficha por cliente con la nota que puso, y el promedio de cada grupo. */
function Notas({ grupos }: { grupos: { nombre: string; notas: number[] }[] }) {
  return (
    <div className="flex flex-col gap-[1.6em]">
      {grupos.map((g, j) => (
        <div key={g.nombre} className="flex items-center gap-[2em] chico:flex-col chico:items-start chico:gap-2">
          <div className="flex flex-1 flex-col gap-[0.6em]">
            <p className="text-[1.7em] font-bold chico:text-[1em]">{g.nombre}</p>
            <div className="flex flex-wrap gap-[0.7em]">
              {g.notas.map((n, i) => (
                <span
                  key={i}
                  className={`pop flex size-[4em] items-center justify-center rounded-full font-extrabold chico:size-[2em] ${NOTA[n - 1]}`}
                  style={atraso(200 + j * 800 + i * 70)}
                >
                  <span className="text-[1.6em] chico:text-[1em]">{n}</span>
                </span>
              ))}
            </div>
          </div>
          <p className="entra text-center" style={atraso(1100 + j * 800)}>
            <span className="display block text-[5em] tabular-nums chico:text-[2em]">
              <Numero valor={g.notas.reduce((a, b) => a + b, 0) / g.notas.length} />
            </span>
            <span className="text-[1.2em]">promedio</span>
          </p>
        </div>
      ))}
    </div>
  );
}

function Sobre({ texto }: { texto: string }) {
  return <p className="mono-label !text-[1.2em] text-accent">{texto}</p>;
}

function Marco({ sobre, titulo, fuente, children }: { sobre: string; titulo?: string; fuente?: string; children: ReactNode }) {
  return (
    <div className="aparecer flex h-full flex-col gap-[1.2em] px-[2.5em] py-[1em] chico:h-auto chico:px-1">
      <div className="entra">
        <Sobre texto={sobre} />
      </div>
      {titulo && (
        <h1 className="entra display text-[3.4em] text-balance chico:text-[1.8em]" style={atraso(100)}>
          {titulo}
        </h1>
      )}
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
