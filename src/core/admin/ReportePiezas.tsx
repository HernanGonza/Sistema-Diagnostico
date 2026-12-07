// Piezas del reporte: título de sección, cifras, barras en SVG, tablas y lectura. Sin animaciones.
import type { CSSProperties, ReactNode } from "react";

export function Titulo({ numero, etiqueta, titulo }: { numero: number; etiqueta: string; titulo: string }) {
  return (
    <header className="r-titulo">
      <p className="r-mono">
        {String(numero).padStart(2, "0")} · {etiqueta}
      </p>
      <h2>{titulo}</h2>
    </header>
  );
}

export type DatoCifra = { rotulo: string; valor: ReactNode; contexto: string };

export function Cifras({ datos }: { datos: DatoCifra[] }) {
  return (
    <div className="r-cifras" style={{ "--n": Math.min(datos.length, datos.length === 4 ? 4 : 3) } as CSSProperties}>
      {datos.map((d) => (
        <div key={d.rotulo} className="r-cifra">
          <span className="r-mono">{d.rotulo}</span>
          <strong className={String(d.valor).length > 7 ? "largo" : undefined}>{d.valor}</strong>
          <small>{d.contexto}</small>
        </div>
      ))}
    </div>
  );
}

export type Barra = { etiqueta: string; valor: number; texto: string; peor?: boolean };

/** Barras horizontales con el valor al final. El naranja marca solo el peor valor. */
export function Barras({ filas, maximo, ancho = 660, rotulo = 200 }: { filas: Barra[]; maximo?: number; ancho?: number; rotulo?: number }) {
  const tope = Math.max(1e-9, maximo ?? Math.max(...filas.map((f) => f.valor)));
  const FILA = 24;
  const reservaTexto = Math.max(40, ...filas.map((f) => f.texto.length * 8 + 12));
  const largo = ancho - rotulo - reservaTexto;
  return (
    <svg viewBox={`0 0 ${ancho} ${filas.length * FILA}`} width="100%" style={{ display: "block" }} fontSize="12.5" fill="#2c2c2a">
      {filas.map((f, i) => {
        const w = Math.max(2, (f.valor / tope) * largo);
        return (
          <g key={f.etiqueta} transform={`translate(0 ${i * FILA})`}>
            <text x="0" y="16">
              {f.etiqueta}
            </text>
            <rect x={rotulo} y="5" width={w} height="14" fill={f.peor ? "#D85A30" : "#639922"} />
            <text x={rotulo + w + 7} y="16" fontWeight="800">
              {f.texto}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** La primera columna es texto; con "numeros", el resto va a la derecha en tipografía mono, salvo las columnas "de texto". */
export function Tabla({ columnas, filas, numeros = false, texto = [] }: { columnas: string[]; filas: ReactNode[][]; numeros?: boolean; texto?: number[] }) {
  const clase = (i: number) => (texto.includes(i) ? "texto" : numeros && i ? "num" : undefined);
  return (
    <table className="r-tabla">
      <thead>
        <tr>
          {columnas.map((c, i) => (
            <th key={c} style={clase(i) === "num" ? { textAlign: "right" } : undefined}>
              {c}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {filas.map((fila, n) => (
          <tr key={n}>
            {fila.map((v, i) => (
              <td key={i} className={clase(i)}>
                {v}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Texto editable desde Contenidos, con datos de la sala donde dice {clave}. */
export function Lectura({ texto, valores }: { texto?: string; valores: Record<string, string> }) {
  if (!texto) return null;
  return <p className="r-lectura">{texto.replace(/\{(\w+)\}/g, (_, k) => valores[k] ?? "…")}</p>;
}
