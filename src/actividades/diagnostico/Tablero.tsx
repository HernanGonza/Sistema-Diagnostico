// Vistas que se proyectan. Los tamaños van en "em": la pantalla del presentador escala la letra base.
import { useEffect, useRef, useState, type ReactNode } from "react";

import type { Estado } from "../../core/admin/presentacion";
import { pesos } from "../../core/admin/supabase";
import { DemoMapa } from "./DemoMapa";
import {
  DIMENSIONES,
  FRENTES,
  masFaltan,
  nombreDe,
  porcentaje,
  type Dimension,
  type Estadisticas,
  type Reparto,
} from "./estadisticas";

export type PropsVista = {
  datos: Estadisticas;
  contenidos: Record<string, any>;
  estado: Estado;
  cambiar: (c: Partial<Estado>) => void;
};

function Panorama({ datos, contenidos }: PropsVista) {
  const flojo = [...FRENTES].sort((a, b) => datos.frentes[a] - datos.frentes[b])[0]!;
  const maximo = Math.max(1, ...datos.niveles);
  const total = useAnimado(datos.costos.total);
  return (
    <div className="grid h-full grid-rows-[1fr_auto] gap-[1em] chico:flex chico:h-auto chico:flex-col">
      <div className="grid min-h-0 grid-cols-3 gap-[1em] chico:grid-cols-1">
        <Tarjeta titulo="Índice promedio">
          <svg viewBox="0 0 220 125" className="h-full w-full chico:h-auto" role="img" aria-label={`Índice ${datos.indice} de 100`}>
            <path d="M20 110A90 90 0 0 1 200 110" fill="none" stroke="var(--color-warm)" strokeWidth="24" />
            <path
              d="M20 110A90 90 0 0 1 200 110"
              fill="none"
              stroke="var(--color-accent)"
              strokeWidth="24"
              pathLength={100}
              className="transition-[stroke-dasharray] duration-700"
              strokeDasharray={`${datos.indice} 100`}
            />
            <text x="110" y="105" textAnchor="middle" fontSize="56" fontWeight="800" fill="var(--color-ink)">
              {datos.indice}
            </text>
          </svg>
        </Tarjeta>
        <Tarjeta titulo="Negocios por nivel">
          <div className="flex h-full flex-col justify-around chico:gap-3">
            {datos.niveles.map((n, i) => (
              <Barra key={i} etiqueta={contenidos.niveles[i].nombre} valor={n} ancho={(n / maximo) * 100} />
            ))}
          </div>
        </Tarjeta>
        <Tarjeta titulo={`El más flojo: ${contenidos.frentes[flojo]}`}>
          <Radar datos={datos} contenidos={contenidos} flojo={flojo} />
        </Tarjeta>
      </div>
      <div className="bg-ink px-[1.5em] py-[0.8em] text-background">
        <p className="text-[1.2em]">Entre todos los negocios presentes se pierden por mes</p>
        <p className="display text-[4.2em] text-accent tabular-nums chico:text-[2.4em]">{pesos.format(total)}</p>
      </div>
    </div>
  );
}

function Radar({ datos, contenidos, flojo }: Pick<PropsVista, "datos" | "contenidos"> & { flojo: string }) {
  const ejes = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ];
  const punto = (i: number, v: number) => `${150 + ejes[i]![0]! * v},${130 + ejes[i]![1]! * v}`;
  return (
    <svg viewBox="-45 0 390 260" className="h-full w-full chico:h-auto">
      {[25, 50, 75, 100].map((r) => (
        <polygon key={r} points={ejes.map((_, i) => punto(i, r * 0.85)).join(" ")} fill="none" stroke="var(--color-muted)" strokeOpacity="0.35" />
      ))}
      <polygon
        points={FRENTES.map((f, i) => punto(i, datos.frentes[f] * 0.85)).join(" ")}
        fill="var(--color-accent)"
        fillOpacity="0.35"
        stroke="var(--color-accent)"
        strokeWidth="3"
      />
      {FRENTES.map((f, i) => {
        const [x, y] = [150 + ejes[i]![0]! * 118, 130 + ejes[i]![1]! * 108];
        return (
          <text
            key={f}
            x={x}
            y={y}
            textAnchor="middle"
            fontSize="15"
            fontWeight={f === flojo ? 800 : 500}
            fill={f === flojo ? "var(--color-tierra)" : "var(--color-ink)"}
          >
            {contenidos.frentes[f]} {datos.frentes[f]}
          </text>
        );
      })}
    </svg>
  );
}

function Frentes({ datos, contenidos, estado, cambiar }: PropsVista) {
  const preguntas: { id: string; frente: string; texto: string }[] = contenidos.preguntas;
  const pregunta = preguntas.find((p) => p.id === estado.pregunta);
  const frente = pregunta?.frente ?? estado.frente;
  const titulo = (p: { id: string; texto: string }) => contenidos[`tema.${p.id}`]?.titulo ?? p.texto;

  return (
    <div className="flex h-full flex-col gap-[0.8em] chico:h-auto">
      <nav className="mono-label !text-[1em]" aria-label="Migas de pan">
        <button className="underline" onClick={() => cambiar({ frente: undefined, pregunta: undefined })}>
          Frentes
        </button>
        {frente && (
          <>
            {" › "}
            <button className="underline" onClick={() => cambiar({ frente, pregunta: undefined })}>
              {contenidos.frentes[frente]}
            </button>
          </>
        )}
        {pregunta && ` › ${titulo(pregunta)}`}
      </nav>

      {!frente && (
        <div className="flex flex-1 flex-col justify-around chico:gap-5">
          {FRENTES.map((f) => (
            <button key={f} className="text-left" onClick={() => cambiar({ frente: f })}>
              <span className="flex justify-between text-[2em] font-extrabold">
                {contenidos.frentes[f]} <span className="tabular-nums">{datos.frentes[f]}</span>
              </span>
              <span className="block h-[2.4em] bg-warm">
                <span className="block h-full bg-accent transition-[width] duration-700" style={{ width: `${datos.frentes[f]}%` }} />
              </span>
            </button>
          ))}
        </div>
      )}

      {frente && !pregunta && (
        <div className="flex flex-1 flex-col justify-around chico:gap-5">
          {preguntas
            .filter((p) => p.frente === frente)
            .map((p) => (
              <button key={p.id} className="text-left" onClick={() => cambiar({ frente, pregunta: p.id })}>
                <span className="mb-[0.3em] block text-[1.6em] font-bold leading-tight">{p.texto}</span>
                <Apilada reparto={datos.preguntas[p.id]!} alto="3em" />
              </button>
            ))}
          <Leyenda />
        </div>
      )}

      {pregunta && (
        <>
          <h2 className="text-[1.9em] font-extrabold leading-tight">{pregunta.texto}</h2>
          <Apilada reparto={datos.preguntas[pregunta.id]!} alto="2.8em" />
          <div className="grid min-h-0 flex-1 grid-cols-3 gap-[1.2em] chico:grid-cols-1">
            {DIMENSIONES.map(([dim, nombre]) => {
              const filas = datos.desglose[pregunta.id]![dim];
              const visibles = filas.filter((s) => !s.oculto).slice(0, 6);
              return (
                <Tarjeta key={dim} titulo={`Por ${nombre.toLowerCase()}`}>
                  <div className="flex flex-col gap-[0.5em]">
                    {visibles.map((s) => (
                      <div key={s.valor}>
                        <p className="truncate">
                          {nombreDe(contenidos, dim, s.valor)} ({s.n})
                        </p>
                        <Apilada reparto={s as Reparto} alto="1.5em" />
                      </div>
                    ))}
                    <Pocas filas={filas} />
                  </div>
                </Tarjeta>
              );
            })}
          </div>
          <Leyenda />
        </>
      )}
    </div>
  );
}

function Quienes({ datos, contenidos, estado, cambiar }: PropsVista) {
  const alternar = (dim: Dimension, valor: string) =>
    cambiar({ filtros: { ...estado.filtros, [dim]: estado.filtros[dim] === valor ? undefined : valor } });
  return (
    <div className="flex h-full flex-col gap-[0.6em] chico:h-auto">
      <p className="text-[1.2em]">Índice promedio. Tocá una barra para filtrar todo el tablero.</p>
      <div className="grid min-h-0 flex-1 grid-cols-3 gap-[1.2em] chico:grid-cols-1">
        {DIMENSIONES.map(([dim, nombre]) => (
          <Tarjeta key={dim} titulo={`Por ${nombre.toLowerCase()}`}>
            <div className="flex flex-col gap-[0.5em]">
              {datos.segmentos[dim]
                .filter((s) => !s.oculto)
                .slice(0, 9)
                .map((s) => (
                  <button key={s.valor} className="text-left" onClick={() => alternar(dim, s.valor)}>
                    <Barra etiqueta={`${nombreDe(contenidos, dim, s.valor)} (${s.n})`} valor={s.indice!} ancho={s.indice!} />
                  </button>
                ))}
              <Pocas filas={datos.segmentos[dim]} />
            </div>
          </Tarjeta>
        ))}
      </div>
    </div>
  );
}

function Costo({ datos, contenidos }: PropsVista) {
  const total = useAnimado(datos.costos.total);
  const rubros = datos.segmentos.rubro.filter((s) => !s.oculto).sort((a, b) => b.costo! - a.costo!);
  const maximo = Math.max(1, ...rubros.map((s) => s.costo!));
  return (
    <div className="grid h-full grid-cols-2 gap-[1.5em] chico:h-auto chico:grid-cols-1">
      <div className="flex flex-col justify-around bg-ink p-[1.5em] text-background">
        <div>
          <p className="text-[1.3em]">La sala pierde por mes</p>
          <p className="display text-[4em] text-accent tabular-nums chico:text-[2.4em]">{pesos.format(total)}</p>
        </div>
        <Dato etiqueta="Tiempo en tareas manuales" valor={pesos.format(datos.costos.tiempo)} />
        <Dato etiqueta="Ventas que se escapan" valor={pesos.format(datos.costos.ventas)} />
        <Dato etiqueta="Promedio por negocio" valor={pesos.format(datos.costos.promedio)} />
        <Dato etiqueta="Horas por semana en tareas manuales (promedio)" valor={datos.costos.horas.toLocaleString("es-AR")} />
      </div>
      <Tarjeta titulo="Costo por rubro">
        <div className="flex flex-col gap-[0.6em]">
          {rubros.map((s) => (
            <Barra
              key={s.valor}
              etiqueta={nombreDe(contenidos, "rubro", s.valor)}
              valor={pesos.format(s.costo!)}
              ancho={(s.costo! / maximo) * 100}
            />
          ))}
          <Pocas filas={datos.segmentos.rubro} />
        </div>
      </Tarjeta>
    </div>
  );
}

function TeEncuentran({ datos, contenidos }: PropsVista) {
  const b = datos.busqueda;
  if (!b) return <p className="display flex h-full items-center justify-center text-center text-[2.4em]">Esperando al menos 3 búsquedas</p>;
  const faltan = masFaltan(b, contenidos.busqueda);
  return (
    <div className="grid h-full grid-cols-3 gap-[1em] chico:h-auto chico:grid-cols-1">
      <Tarjeta titulo="Buscando por lo que venden">
        <div className="flex h-full flex-col justify-center gap-[1.5em]">
          <div className="text-center">
            <p className="display text-[7em] leading-[1.15]! text-tierra tabular-nums">{porcentaje(b.rubro.no, b.total)}%</p>
            <p className="text-[1.4em] font-bold">no apareció</p>
          </div>
          {(contenidos.busqueda.rubro as { valor: "si" | "abajo" | "no"; nombre: string }[]).map((o) => (
            <Barra key={o.valor} etiqueta={o.nombre} valor={b.rubro[o.valor]} ancho={porcentaje(b.rubro[o.valor], b.total)} />
          ))}
        </div>
      </Tarjeta>
      <Tarjeta titulo="Buscando por el nombre">
        <div className="flex h-full flex-col items-center justify-center gap-[1.5em] text-center">
          <div>
            <p className="display text-[5em] leading-[1.15]! tabular-nums">{porcentaje(b.total - b.con_ficha, b.total)}%</p>
            <p className="text-[1.4em]">no aparece en Google</p>
          </div>
          {b.con_ficha > 0 && (
            <div>
              <p className="display text-[5em] leading-[1.15]! tabular-nums">{porcentaje(b.incompletas, b.con_ficha)}%</p>
              <p className="text-[1.4em]">de los que aparecen tiene algo incompleto</p>
            </div>
          )}
        </div>
      </Tarjeta>
      <Tarjeta titulo="Lo que más falta">
        <div className="flex h-full flex-col justify-around chico:gap-3">
          {faltan.map((f) => (
            <Barra key={f.id} etiqueta={f.nombre} valor={f.n} ancho={porcentaje(f.n, b.con_ficha)} />
          ))}
        </div>
      </Tarjeta>
    </div>
  );
}

// ---------- piezas ----------

export function Tarjeta({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="flex min-h-0 flex-col border border-dashed border-muted p-[0.8em]">
      <h3 className="mb-[0.5em] text-[1.2em] font-extrabold uppercase tracking-tight">{titulo}</h3>
      <div className="min-h-0 flex-1 overflow-hidden chico:flex-none">{children}</div>
    </section>
  );
}

export function Barra({ etiqueta, valor, ancho }: { etiqueta: string; valor: ReactNode; ancho: number }) {
  return (
    <span className="block">
      <span className="flex justify-between gap-[0.5em]">
        <span className="truncate">{etiqueta}</span>
        <strong className="tabular-nums">{valor}</strong>
      </span>
      <span className="block h-[0.9em] bg-warm">
        <span className="block h-full bg-accent transition-[width] duration-700" style={{ width: `${ancho}%` }} />
      </span>
    </span>
  );
}

const PARTES = [
  ["no", "No", "bg-tierra text-white"],
  ["parcial", "A veces", "bg-[#f2c14e] text-[#14170f]"],
  ["si", "Sí", "bg-accent text-[#14170f]"],
] as const;

function Apilada({ reparto, alto }: { reparto: Reparto; alto: string }) {
  const total = reparto.no + reparto.parcial + reparto.si;
  return (
    <span className="flex w-full overflow-hidden bg-warm" style={{ height: alto }}>
      {PARTES.map(([clave, nombre, color]) => {
        const p = porcentaje(reparto[clave], total);
        return (
          <span
            key={clave}
            title={`${nombre}: ${p}% (${reparto[clave]})`}
            className={`flex items-center justify-center overflow-hidden font-extrabold whitespace-nowrap transition-[width] duration-700 ${color}`}
            style={{ width: `${total ? (reparto[clave] / total) * 100 : 0}%` }}
          >
            {p >= 12 && `${p}%`}
          </span>
        );
      })}
    </span>
  );
}

function Leyenda() {
  return (
    <ul className="flex flex-wrap gap-[1.5em]">
      {PARTES.map(([clave, nombre, color]) => (
        <li key={clave} className="flex items-center gap-[0.4em]">
          <span className={`size-[1em] ${color}`} /> {nombre}
        </li>
      ))}
    </ul>
  );
}

function Pocas({ filas }: { filas: { oculto?: boolean }[] }) {
  const n = filas.filter((f) => f.oculto).length;
  if (!n) return null;
  return (
    <p className="text-muted">
      {n === 1 ? "1 grupo con pocas respuestas" : `${n} grupos con pocas respuestas`}
    </p>
  );
}

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <div>
      <p className="opacity-75">{etiqueta}</p>
      <p className="text-[2em] font-extrabold tabular-nums">{valor}</p>
    </div>
  );
}

/** Número que cuenta hasta el valor nuevo sin volver a cero. */
function useAnimado(destino: number) {
  const [valor, setValor] = useState(destino);
  const desde = useRef(destino);
  useEffect(() => {
    const origen = desde.current;
    if (origen === destino || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      desde.current = destino;
      setValor(destino);
      return;
    }
    const inicio = performance.now();
    let cuadro = requestAnimationFrame(function paso(t) {
      const k = Math.min(1, (t - inicio) / 800);
      desde.current = Math.round(origen + (destino - origen) * (1 - (1 - k) ** 3));
      setValor(desde.current);
      if (k < 1) cuadro = requestAnimationFrame(paso);
    });
    return () => cancelAnimationFrame(cuadro);
  }, [destino]);
  return valor;
}

export const VISTAS = [
  { id: "panorama", nombre: "Panorama", Vista: Panorama },
  { id: "busqueda", nombre: "Te encuentran", Vista: TeEncuentran, Demo: DemoMapa },
  { id: "frentes", nombre: "Frentes", Vista: Frentes },
  { id: "quienes", nombre: "Quiénes están", Vista: Quienes },
  { id: "costo", nombre: "Lo que cuesta", Vista: Costo },
];
