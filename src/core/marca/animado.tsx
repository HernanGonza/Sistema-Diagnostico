// Gráficos y números animados del proyector. Las animaciones de entrada están en styles.css.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

/** Atraso de la animación de entrada, para que las cosas aparezcan de a una. */
export const atraso = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

const quieto = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Número que sube desde cero al aparecer y, si cambia, desde el valor anterior. */
export function useCuenta(destino: number, ms = 1400) {
  const [valor, setValor] = useState(() => (quieto() ? destino : 0));
  const actual = useRef(valor);
  useEffect(() => {
    const origen = actual.current;
    const poner = (v: number) => setValor((actual.current = v));
    if (origen === destino || quieto()) return poner(destino);
    const inicio = performance.now();
    let cuadro = requestAnimationFrame(function paso(t) {
      const k = Math.max(0, Math.min(1, (t - inicio) / ms));
      poner(k < 1 ? origen + (destino - origen) * (1 - (1 - k) ** 3) : destino);
      if (k < 1) cuadro = requestAnimationFrame(paso);
    });
    return () => cancelAnimationFrame(cuadro);
  }, [destino, ms]);
  return valor;
}

const entero = (n: number) => Math.round(n).toLocaleString("es-AR");

export function Numero({ valor, formato = entero }: { valor: number; formato?: (n: number) => string }) {
  return <>{formato(useCuenta(valor))}</>;
}

/** Anima los números que haya dentro de un texto ya escrito: "85,6%", "5 a 9%", "$1.000". */
export function Cifra({ texto }: { texto: string }) {
  return (
    <>
      {texto.split(/(\d+(?:\.\d{3})*(?:,\d+)?)/).map((parte, i) => {
        if (i % 2 === 0) return parte;
        const decimales = parte.split(",")[1]?.length ?? 0;
        return (
          <Numero
            key={i}
            valor={Number(parte.replace(/\./g, "").replace(",", "."))}
            formato={(n) => n.toLocaleString("es-AR", { minimumFractionDigits: decimales, maximumFractionDigits: decimales })}
          />
        );
      })}
    </>
  );
}

export type Parte = { nombre: string; valor: number; color: string };

/** Anillo dividido en partes; cada tramo se dibuja al entrar. */
export function Dona({ partes, total, grosor = 18, className = "", children }: {
  partes: Parte[];
  total?: number;
  grosor?: number;
  className?: string;
  children?: ReactNode;
}) {
  const suma = total ?? partes.reduce((s, p) => s + p.valor, 0);
  let inicio = 0;
  return (
    <div className={`relative aspect-square shrink-0 ${className}`}>
      <svg viewBox="0 0 100 100" className="size-full -rotate-90" role="img" aria-label={partes.map((p) => `${p.nombre}: ${p.valor}`).join(", ")}>
        <circle cx="50" cy="50" r={50 - grosor / 2} fill="none" stroke="var(--color-warm)" strokeWidth={grosor} />
        {partes.map((p, i) => {
          const largo = suma ? (p.valor / suma) * 100 : 0;
          const desde = inicio;
          inicio += largo;
          return (
            <circle
              key={p.nombre}
              cx="50"
              cy="50"
              r={50 - grosor / 2}
              fill="none"
              stroke={p.color}
              strokeWidth={grosor}
              pathLength={100}
              strokeDasharray={`${largo} 100`}
              strokeDashoffset={-desde}
              className="dibuja"
              style={atraso(200 + i * 350)}
            />
          );
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center leading-tight">{children}</div>
    </div>
  );
}

export function Leyenda({ partes }: { partes: { nombre: string; color: string; texto?: ReactNode }[] }) {
  return (
    <ul className="flex flex-col gap-[0.3em]">
      {partes.map((p, i) => (
        <li key={p.nombre} className="entra flex items-center gap-[0.5em]" style={atraso(300 + i * 200)}>
          <span className="size-[0.9em] shrink-0" style={{ background: p.color }} />
          <span>{p.nombre}</span>
          {p.texto !== undefined && <strong className="ml-auto pl-[0.5em] tabular-nums">{p.texto}</strong>}
        </li>
      ))}
    </ul>
  );
}

export type Columna = { id: string; etiqueta: string; texto: ReactNode; alto: number; color?: string; elegir?: () => void };

/** Columnas verticales que crecen desde abajo. "alto" va de 0 a 100. */
export function Columnas({ columnas, className = "" }: { columnas: Columna[]; className?: string }) {
  return (
    <div className={`flex h-full min-h-[14em] items-stretch gap-[0.8em] ${className}`}>
      {columnas.map((c, i) => {
        const Caja = c.elegir ? "button" : "div";
        return (
          <Caja key={c.id} onClick={c.elegir} className="flex min-w-0 flex-1 flex-col items-center gap-[0.3em] text-center">
            <span className="flex w-full flex-1 flex-col justify-end">
              <strong className="entra text-[1.4em] tabular-nums" style={atraso(500 + i * 120)}>
                {c.texto}
              </strong>
              <span className="flex h-[80%] w-full items-end bg-warm">
                <span
                  className="crece-y block w-full transition-[height] duration-700"
                  style={{ height: `${c.alto}%`, background: c.color ?? "var(--color-accent)", ...atraso(150 + i * 120) }}
                />
              </span>
            </span>
            <span className="flex min-h-[2.6em] items-start justify-center leading-tight font-bold">{c.etiqueta}</span>
          </Caja>
        );
      })}
    </div>
  );
}

/** Grilla de 100 cuadros: se van encendiendo hasta el porcentaje. */
export function Cien({ porcentaje, className = "" }: { porcentaje: number; className?: string }) {
  const llenos = Math.round(porcentaje);
  return (
    <div className={`grid aspect-square shrink-0 grid-cols-10 gap-[0.25em] ${className}`} role="img" aria-label={`${llenos} de cada 100`}>
      {Array.from({ length: 100 }, (_, i) => (
        <span key={i} className={i < llenos ? "pop bg-accent" : "bg-warm"} style={atraso(i * 14)} />
      ))}
    </div>
  );
}
