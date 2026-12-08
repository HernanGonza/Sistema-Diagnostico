// Vistas que se proyectan. Los tamaños van en "em": la pantalla del presentador escala la letra base.
import type { ReactNode } from "react";

import type { Estado } from "../../core/admin/presentacion";
import { pesos } from "../../core/admin/supabase";
import { atraso, Cifra, Columnas, Dona, Leyenda as Referencias, Numero, useCuenta } from "../../core/marca/animado";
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
  const total = useCuenta(datos.costos.total, 2200);
  const indice = Math.round(useCuenta(datos.indice));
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
              className="dibuja"
              strokeDasharray={`${datos.indice} 100`}
            />
            <text x="110" y="105" textAnchor="middle" fontSize="56" fontWeight="800" fill="var(--color-ink)">
              {indice}
            </text>
          </svg>
        </Tarjeta>
        <Tarjeta titulo="Negocios por nivel">
          <Columnas
            columnas={datos.niveles.map((n, i) => ({
              id: String(i),
              etiqueta: contenidos.niveles[i].nombre,
              texto: <Numero valor={n} />,
              alto: (n / maximo) * 100,
            }))}
          />
        </Tarjeta>
        <Tarjeta titulo={`El más flojo: ${contenidos.frentes[flojo]}`}>
          <Radar datos={datos} contenidos={contenidos} flojo={flojo} />
        </Tarjeta>
      </div>
      <div className="entra bg-ink px-[1.5em] py-[0.8em] text-background" style={atraso(600)}>
        <p className="text-[1.2em]">Entre todos los negocios presentes se pierden por mes</p>
        <p className="display text-[4.2em] text-accent tabular-nums chico:text-[2.4em]">{pesos.format(Math.round(total))}</p>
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
        className="pop"
        style={{ transformBox: "fill-box", transformOrigin: "center", ...atraso(300) }}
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
        <div className="grid flex-1 grid-cols-4 items-center gap-[1.5em] chico:grid-cols-2">
          {FRENTES.map((f, i) => (
            <button key={f} className="entra flex flex-col items-center gap-[0.8em]" style={atraso(i * 180)} onClick={() => cambiar({ frente: f })}>
              <Dona partes={[{ nombre: contenidos.frentes[f], valor: datos.frentes[f], color: "var(--color-accent)" }]} total={100} grosor={14} className="w-full max-w-[16em]">
                <span className="display text-[3.6em] tabular-nums chico:text-[2em]">
                  <Numero valor={datos.frentes[f]} />
                </span>
              </Dona>
              <span className="text-[1.8em] font-extrabold chico:text-[1.1em]">{contenidos.frentes[f]}</span>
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
            {dim === "empleados" ? (
              <div className="flex h-full flex-col gap-[0.5em]">
                <div className="min-h-0 flex-1">
                  <Columnas
                    columnas={datos.segmentos[dim]
                      .filter((s) => !s.oculto)
                      .map((s) => ({
                        id: s.valor,
                        etiqueta: `${nombreDe(contenidos, dim, s.valor)} (${s.n})`,
                        texto: <Numero valor={s.indice!} />,
                        alto: s.indice!,
                        elegir: () => alternar(dim, s.valor),
                      }))}
                  />
                </div>
                <Pocas filas={datos.segmentos[dim]} />
              </div>
            ) : (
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
            )}
          </Tarjeta>
        ))}
      </div>
    </div>
  );
}

function Costo({ datos, contenidos }: PropsVista) {
  const total = useCuenta(datos.costos.total, 2200);
  const rubros = datos.segmentos.rubro.filter((s) => !s.oculto).sort((a, b) => b.costo! - a.costo!);
  const maximo = Math.max(1, ...rubros.map((s) => s.costo!));
  return (
    <div className="grid h-full grid-cols-2 gap-[1.5em] chico:h-auto chico:grid-cols-1">
      <div className="flex flex-col justify-around bg-ink p-[1.5em] text-background">
        <div>
          <p className="text-[1.3em]">La sala pierde por mes</p>
          <p className="display text-[4em] text-accent tabular-nums chico:text-[2.4em]">{pesos.format(Math.round(total))}</p>
        </div>
        <Dato etiqueta="Tiempo en tareas manuales" valor={pesos.format(datos.costos.tiempo)} />
        <Dato etiqueta="Ventas que se escapan" valor={pesos.format(datos.costos.ventas)} />
        <Dato etiqueta="Promedio por negocio" valor={pesos.format(datos.costos.promedio)} />
        <Dato etiqueta="Horas por semana en tareas manuales (promedio)" valor={datos.costos.horas.toLocaleString("es-AR")} />
      </div>
      <Tarjeta titulo="Costo por rubro">
        <div className="flex h-full flex-wrap content-center items-end justify-center gap-[1em]">
          {rubros.slice(0, 9).map((s, i) => {
            // El área del círculo es proporcional al costo.
            const lado = 2 + 5 * Math.sqrt(s.costo! / maximo);
            return (
              <div key={s.valor} className="flex w-[7.4em] flex-col items-center gap-[0.3em] text-center leading-tight">
                <span className="pop block" style={{ width: `${lado}em`, height: `${lado}em`, ...atraso(200 + i * 150) }}>
                  <span className="flota block size-full rounded-full bg-accent" style={{ animationDelay: `${i * -700}ms` }} />
                </span>
                <strong className="tabular-nums">
                  <Cifra texto={pesos.format(s.costo!)} />
                </strong>
                <span>{nombreDe(contenidos, "rubro", s.valor)}</span>
              </div>
            );
          })}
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
        <div className="flex h-full min-h-0 flex-col items-center justify-center gap-[1em]">
          <div className="flex min-h-0 w-full flex-1 items-center justify-center">
          <Dona partes={(contenidos.busqueda.rubro as Opcion[]).map((o) => ({ nombre: o.nombre, valor: b.rubro[o.valor], color: COLOR_BUSQUEDA[o.valor] }))} className="h-full max-h-[19em] max-w-full">
            <span className="display text-[3.6em] text-tierra tabular-nums">
              <Numero valor={porcentaje(b.rubro.no, b.total)} />%
            </span>
            <span className="text-[1.2em] font-bold">no apareció</span>
          </Dona>
          </div>
          <Referencias
            partes={(contenidos.busqueda.rubro as Opcion[]).map((o) => ({
              nombre: o.nombre,
              color: COLOR_BUSQUEDA[o.valor],
              texto: <Numero valor={b.rubro[o.valor]} />,
            }))}
          />
        </div>
      </Tarjeta>
      <Tarjeta titulo="Buscando por el nombre">
        <div className="flex h-full min-h-0 flex-col justify-center gap-[1em]">
          <Parte valor={porcentaje(b.total - b.con_ficha, b.total)} texto="no aparece en Google" />
          {b.con_ficha > 0 && <Parte valor={porcentaje(b.incompletas, b.con_ficha)} texto="de los que aparecen tiene algo incompleto" />}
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

type Opcion = { valor: "si" | "abajo" | "no"; nombre: string };
const COLOR_BUSQUEDA = { si: "var(--color-accent)", abajo: "#f2c14e", no: "var(--color-tierra)" };

function Parte({ valor, texto }: { valor: number; texto: string }) {
  return (
    <div className="flex min-h-0 flex-1 items-center gap-[1em]">
      <Dona partes={[{ nombre: texto, valor, color: "var(--color-tierra)" }]} total={100} grosor={13} className="h-full max-h-[10em] max-w-[45%]">
        <span className="display text-[2.2em] tabular-nums">
          <Numero valor={valor} />%
        </span>
      </Dona>
      <p className="min-w-0 flex-1 text-[1.35em] leading-tight font-bold">{texto}</p>
    </div>
  );
}

export function Tarjeta({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="entra tarjeta flex min-h-0 flex-col border border-dashed border-muted p-[0.8em]">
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
        <strong className="tabular-nums">
          {typeof valor === "number" ? <Numero valor={valor} /> : typeof valor === "string" ? <Cifra texto={valor} /> : valor}
        </strong>
      </span>
      <span className="block h-[0.9em] bg-warm">
        <span className="crece-x block h-full bg-accent transition-[width] duration-700" style={{ width: `${ancho}%`, ...atraso(250) }} />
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
    <span className="crece-x flex w-full overflow-hidden bg-warm" style={{ height: alto, ...atraso(150) }}>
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
      <p className="text-[2em] font-extrabold tabular-nums">
        <Cifra texto={valor} />
      </p>
    </div>
  );
}

export const VISTAS = [
  { id: "panorama", nombre: "Panorama", Vista: Panorama },
  { id: "busqueda", nombre: "Te encuentran", Vista: TeEncuentran, Demo: DemoMapa },
  { id: "frentes", nombre: "Frentes", Vista: Frentes },
  { id: "quienes", nombre: "Quiénes están", Vista: Quienes },
  { id: "costo", nombre: "Lo que cuesta", Vista: Costo },
];
