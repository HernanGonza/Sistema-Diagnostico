import { useRef, useState, type ReactNode } from "react";

import { Bauhaus, palettes } from "../../core/marca/bauhaus";
import { Logo, Pagina } from "../../core/marca/Pagina";

type Frente = "clientes" | "operacion" | "datos" | "personas";
type Datos = {
  negocio: string | null;
  rubro_nombre: string;
  indice: number;
  nivel: number;
  niveles: { nivel: number; nombre: string; texto: string }[];
  frentes: Record<Frente, string>;
  puntajes: Record<Frente, number>;
  frente_debil: Frente;
  costo_total: number;
  costo_tiempo: number;
  costo_ventas: number;
  comparacion: { tipo: "rubro" | "general"; promedio: number } | null;
  comparacion_localidad: { nombre: string; promedio: number } | null;
  texto_resultado: string;
  caso: string | null;
  proximo_paso: string;
  busqueda: { rubro: string; nombre: string; faltan: string[] } | null;
  busqueda_textos: { faltan: { id: string; nombre: string }[] };
};

const pesos = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });
const ORDEN: Frente[] = ["clientes", "operacion", "datos", "personas"];

function diferencia(indice: number, promedio: number) {
  const d = indice - promedio;
  if (d === 0) return "en el mismo nivel que el";
  return `${Math.abs(d)} ${Math.abs(d) === 1 ? "punto" : "puntos"} por ${d > 0 ? "encima" : "debajo"} del`;
}

export default function Informe({ datos }: { datos: Datos }) {
  const hoja = useRef<HTMLDivElement>(null);
  const [aviso, setAviso] = useState("");
  const nivel = datos.niveles.find((n) => n.nivel === datos.nivel)!;
  const titulo = datos.negocio ?? "Tu negocio";

  const guardarImagen = async () => {
    const nodo = hoja.current;
    if (!nodo) return;
    setAviso("Generando imagen…");
    try {
      const { toBlob } = await import("html-to-image");
      // 1080 px de ancho para que se lea bien en el chat de WhatsApp.
      const opciones = { pixelRatio: 1080 / nodo.offsetWidth, backgroundColor: "#ffffff" };
      await toBlob(nodo, opciones); // Safari: la primera pasada puede salir sin fuentes
      const blob = await toBlob(nodo, opciones);
      if (!blob) throw new Error("sin imagen");
      const archivo = new File([blob], "diagnostico-tacuara.png", { type: "image/png" });
      const iOS = /iP(hone|ad|od)/.test(navigator.userAgent);
      if (iOS && navigator.canShare?.({ files: [archivo] })) {
        await navigator.share({ files: [archivo] });
      } else {
        const enlace = document.createElement("a");
        enlace.href = URL.createObjectURL(blob);
        enlace.download = archivo.name;
        enlace.click();
        setTimeout(() => URL.revokeObjectURL(enlace.href), 1000);
      }
      setAviso("");
    } catch (error) {
      const cancelado = error instanceof Error && error.name === "AbortError";
      setAviso(cancelado ? "" : "No se pudo generar la imagen. Podés sacar una captura de pantalla.");
    }
  };

  const compartir = async () => {
    const url = location.href;
    try {
      if (navigator.share) return await navigator.share({ title: "Mi diagnóstico digital", url });
      await navigator.clipboard.writeText(url);
      setAviso("Link copiado.");
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError")) setAviso(`Copiá este link: ${url}`);
    }
  };

  return (
    <Pagina pie>
      <div ref={hoja} className="bg-background">
        <Seccion etiqueta={`Diagnóstico de ${titulo}`}>
          <Medidor valor={datos.indice} />
          <h1 className="display mt-3 text-center text-[clamp(2rem,11vw,3rem)] text-impact">{nivel.nombre}</h1>
          <p className="mono-label mt-1 text-center">
            Nivel {datos.nivel} de {datos.niveles.length}
          </p>
          <p className="mt-3 text-center leading-snug">{nivel.texto}</p>
          <ol className="mt-5 grid grid-cols-5 gap-1" aria-label="Escala de niveles">
            {datos.niveles.map((n) => {
              const actual = n.nivel === datos.nivel;
              return (
                <li key={n.nivel} aria-current={actual || undefined} className="text-center">
                  <span className={`block h-3 ${actual ? "bg-ink" : n.nivel < datos.nivel ? "bg-accent" : "bg-warm"}`} />
                  <span className={`mt-1 block text-[0.65rem] leading-tight ${actual ? "font-extrabold" : "text-muted"}`}>
                    {actual && "▲ "}
                    {n.nombre}
                  </span>
                </li>
              );
            })}
          </ol>
        </Seccion>

        <Seccion etiqueta="Tus cuatro frentes">
          <ul className="flex flex-col gap-4">
            {ORDEN.map((f) => {
              // Con todo en 100 no hay frente flojo que señalar.
              const flojo = f === datos.frente_debil && datos.puntajes[f] < 100;
              return (
                <li key={f}>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-bold">
                      {datos.frentes[f]}
                      {flojo && <span className="mono-label ml-2 text-tierra">el más flojo</span>}
                    </span>
                    <span className="font-extrabold tabular-nums">{datos.puntajes[f]}</span>
                  </div>
                  <div className="mt-1 h-4 bg-warm">
                    <div className={`h-full ${flojo ? "bg-tierra" : "bg-accent"}`} style={{ width: `${datos.puntajes[f]}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </Seccion>

        {datos.busqueda && (
          <Seccion etiqueta="Cómo te ven en Google">
            <p className="text-xl font-bold leading-snug">
              {datos.busqueda.rubro === "si"
                ? "Apareciste entre los primeros al buscar lo que vendés."
                : datos.busqueda.rubro === "abajo"
                  ? "Aparecés al buscar lo que vendés, pero después de otros."
                  : "No apareciste al buscar lo que vendés."}
            </p>
            <p className="mt-2 leading-snug">
              {datos.busqueda.nombre === "no"
                ? "No encontraste tu negocio en Google buscando por el nombre."
                : datos.busqueda.faltan.length
                  ? `En lo que Google muestra de tu negocio falta o está desactualizado: ${datos.busqueda_textos.faltan
                      .filter((f) => datos.busqueda!.faltan.includes(f.id))
                      .map((f) => f.nombre.toLowerCase())
                      .join(", ")}.`
                  : "La información de tu negocio en Google está completa y al día."}
            </p>
          </Seccion>
        )}

        {datos.comparacion && (
          <Seccion etiqueta="Cómo estás frente a otros">
            <p className="text-xl font-bold leading-snug">
              Tu negocio está {diferencia(datos.indice, datos.comparacion.promedio)} promedio
              {datos.comparacion.tipo === "rubro" ? ` de ${datos.rubro_nombre.toLowerCase()}` : " general"} en Misiones (
              {datos.comparacion.promedio}).
            </p>
            {datos.comparacion_localidad && (
              <p className="mt-2 text-muted">
                En {datos.comparacion_localidad.nombre}, el promedio es {datos.comparacion_localidad.promedio}.
              </p>
            )}
          </Seccion>
        )}

        <section className="dashed-t bg-ink px-5 py-8 text-white">
          <h2 className="mono-label text-white/75">Lo que te cuesta por mes</h2>
          <p className="display mt-3 text-[clamp(2.2rem,12vw,3.4rem)] text-accent">{pesos.format(datos.costo_total)}</p>
          <dl className="mt-4 grid grid-cols-2 gap-4">
            <div>
              <dt className="text-sm text-white/75">Tiempo en tareas manuales</dt>
              <dd className="text-xl font-extrabold">{pesos.format(datos.costo_tiempo)}</dd>
            </div>
            <div>
              <dt className="text-sm text-white/75">Ventas que se escapan</dt>
              <dd className="text-xl font-extrabold">{pesos.format(datos.costo_ventas)}</dd>
            </div>
          </dl>
          <p className="mt-4 text-sm leading-snug text-white/75">
            Estimación a partir de tus respuestas. Contamos que se pierde la mitad de las consultas sin responder o
            demoradas.
          </p>
        </section>

        <Seccion etiqueta="Tu resultado">
          <p className="whitespace-pre-line text-lg leading-snug">{datos.texto_resultado}</p>
        </Seccion>

        {datos.caso && (
          <Seccion etiqueta="Qué es posible">
            <p className="text-lg leading-snug">{datos.caso}</p>
          </Seccion>
        )}

        <section className="dashed-t bg-accent px-5 py-8">
          <h2 className="mono-label">Próximo paso recomendado</h2>
          <p className="mt-3 text-2xl font-extrabold leading-tight tracking-tight">{datos.proximo_paso}</p>
          <Bauhaus kind="build" palette={palettes.onLime} className="mt-4 ml-auto w-24" />
        </section>

        <div className="dashed-t flex items-center justify-between px-5 py-4">
          <Logo />
          <span className="mono-label">tacuara.com.ar</span>
        </div>
      </div>

      <div className="no-print dashed-t flex flex-col gap-3 px-5 py-6">
        <button className="btn-solid" onClick={compartir}>
          Compartir
        </button>
        <button className="btn-dashed" onClick={guardarImagen}>
          Guardar como imagen
        </button>
        <button className="btn-dashed" onClick={() => window.print()}>
          Descargar PDF
        </button>
        {aviso && (
          <p className="text-center text-sm break-all" role="status">
            {aviso}
          </p>
        )}
      </div>
    </Pagina>
  );
}

function Seccion({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <section className="dashed-t px-5 py-7 first:border-t-0">
      <h2 className="mono-label mb-4 text-ink/70">{etiqueta}</h2>
      {children}
    </section>
  );
}

/** Medidor semicircular de 0 a 100. */
function Medidor({ valor }: { valor: number }) {
  const arco = "M 20 110 A 90 90 0 0 1 200 110";
  return (
    <svg viewBox="0 0 220 120" className="mx-auto block w-full max-w-80" role="img" aria-label={`Índice de madurez: ${valor} de 100`}>
      <path d={arco} fill="none" stroke="var(--color-warm)" strokeWidth="22" />
      {valor > 0 && (
        <path d={arco} fill="none" stroke="var(--color-accent)" strokeWidth="22" pathLength={100} strokeDasharray={`${valor} 100`} />
      )}
      <text x="110" y="100" textAnchor="middle" fontSize="54" fontWeight="800" letterSpacing="-2" fill="var(--color-ink)">
        {valor}
      </text>
      <text x="110" y="116" textAnchor="middle" fontSize="10" fill="var(--color-muted)" fontFamily="var(--font-mono)">
        DE 100
      </text>
    </svg>
  );
}
