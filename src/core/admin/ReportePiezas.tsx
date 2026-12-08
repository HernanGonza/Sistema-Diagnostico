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

// Solo la paleta y grises neutros.
const TONOS = ["#27500A", "#639922", "#cfe3b0", "#2C2C2A", "#9d9d99", "#dcdcd9", "#1b2a10"];

export type Porcion = { etiqueta: string; valor: number; color?: string };

/** Gráfico de torta (anillo) con la referencia al lado: el valor nunca depende solo del color. */
export function Torta({ titulo, porciones, centro }: { titulo?: string; porciones: Porcion[]; centro?: string }) {
  const visibles = porciones.filter((p) => p.valor > 0);
  const suma = visibles.reduce((a, p) => a + p.valor, 0);
  if (!suma) return null;
  const RADIO = 46;
  const VUELTA = 2 * Math.PI * RADIO;
  const alto = Math.max(124, visibles.length * 19 + 8);
  let recorrido = 0;
  return (
    <div>
      {titulo && <p className="r-sub">{titulo}</p>}
      <svg viewBox={`0 0 320 ${alto}`} width="100%" style={{ display: "block" }} fontSize="11.5" fill="#2c2c2a">
        <g transform="translate(62 62) rotate(-90)">
          {visibles.map((p, i) => {
            const largo = (p.valor / suma) * VUELTA;
            const desde = recorrido;
            recorrido += largo;
            return (
              <circle
                key={p.etiqueta}
                r={RADIO}
                fill="none"
                stroke={p.color ?? TONOS[i % TONOS.length]}
                strokeWidth="28"
                strokeDasharray={`${Math.max(0.5, largo - (visibles.length > 1 ? 1.2 : 0))} ${VUELTA}`}
                strokeDashoffset={-desde}
              />
            );
          })}
        </g>
        {centro && (
          <text x="62" y="67" textAnchor="middle" fontSize="15" fontWeight="900" fill="#27500A">
            {centro}
          </text>
        )}
        {visibles.map((p, i) => (
          <g key={p.etiqueta} transform={`translate(134 ${8 + i * 19})`}>
            <rect width="10" height="10" y="1" fill={p.color ?? TONOS[i % TONOS.length]} />
            <text x="16" y="10">
              {p.etiqueta.length > 22 ? `${p.etiqueta.slice(0, 21)}.` : p.etiqueta}
            </text>
            <text x="186" y="10" textAnchor="end" fontWeight="800">
              {Math.round((p.valor / suma) * 100)}%
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

/** Barras verticales para una distribución. */
export function Columnas({ titulo, datos, ancho = 320 }: { titulo?: string; datos: { etiqueta: string; valor: number }[]; ancho?: number }) {
  const tope = Math.max(1, ...datos.map((d) => d.valor));
  const paso = ancho / datos.length;
  return (
    <div>
      {titulo && <p className="r-sub">{titulo}</p>}
      <svg viewBox={`0 0 ${ancho} 138`} width="100%" style={{ display: "block" }} fontSize="11" fill="#2c2c2a" textAnchor="middle">
        <line x1="0" y1="118" x2={ancho} y2="118" stroke="#9d9d99" />
        {datos.map((d, i) => {
          const alto = (d.valor / tope) * 94;
          return (
            <g key={d.etiqueta} transform={`translate(${i * paso} 0)`}>
              <rect x={paso * 0.18} y={118 - alto} width={paso * 0.64} height={alto} fill="#639922" />
              <text x={paso / 2} y={112 - alto} fontWeight="800">
                {d.valor}
              </text>
              <text x={paso / 2} y="133">
                {d.etiqueta}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

const corto = new Intl.NumberFormat("es-AR", { notation: "compact", maximumFractionDigits: 1 });

/** Dispersión: índice (horizontal) contra costo mensual (vertical). Un punto por negocio, sin identificar. */
export function Dispersion({ puntos }: { puntos: [number, number][] }) {
  const mayor = Math.max(1, ...puntos.map((p) => p[1]));
  const base = 10 ** Math.floor(Math.log10(mayor));
  const tope = Math.ceil(mayor / (base / 2)) * (base / 2);
  const x = (v: number) => 62 + (v / 100) * 584;
  const y = (v: number) => 236 - (v / tope) * 220;
  return (
    <svg viewBox="0 0 660 276" width="100%" style={{ display: "block" }} fontSize="11" fill="#2c2c2a">
      {[0, 0.25, 0.5, 0.75, 1].map((f) => (
        <g key={f}>
          <line x1="62" x2="646" y1={y(tope * f)} y2={y(tope * f)} stroke="#dcdcd9" />
          <text x="54" y={y(tope * f) + 4} textAnchor="end">
            $ {corto.format(tope * f)}
          </text>
          <text x={x(f * 100)} y="252" textAnchor="middle">
            {f * 100}
          </text>
        </g>
      ))}
      {puntos.map(([i, c], n) => (
        <circle key={n} cx={x(i)} cy={y(c)} r="4" fill="#27500A" fillOpacity="0.6" />
      ))}
      <text x="354" y="272" textAnchor="middle" fontWeight="800">
        Índice digital (0 a 100)
      </text>
      <text transform="translate(10 126) rotate(-90)" textAnchor="middle" fontWeight="800">
        Costo mensual
      </text>
    </svg>
  );
}

export function Par({ children }: { children: ReactNode }) {
  return <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6mm", alignItems: "start" }}>{children}</div>;
}

/** Barras al 100%: sí, a medias y no, con el número de cada tramo. */
export function Apiladas({ filas, medio }: { filas: { etiqueta: string; si: number; medio: number; no: number }[]; medio: string }) {
  const tramos = [
    { clave: "si", nombre: "Sí", color: "#27500A", texto: "#FAEEDA" },
    { clave: "medio", nombre: medio, color: "#cfe3b0", texto: "#2c2c2a" },
    { clave: "no", nombre: "No", color: "#D85A30", texto: "#fff" },
  ] as const;
  const ROTULO = 250;
  const LARGO = 410;
  return (
    <svg viewBox={`0 0 660 ${filas.length * 24 + 24}`} width="100%" style={{ display: "block" }} fontSize="12" fill="#2c2c2a">
      {tramos.map((t, i) => (
        <g key={t.clave} transform={`translate(${ROTULO + i * 110} 0)`}>
          <rect width="10" height="10" y="2" fill={t.color} />
          <text x="15" y="11">
            {t.nombre}
          </text>
        </g>
      ))}
      {filas.map((f, n) => {
        const total = Math.max(1, f.si + f.medio + f.no);
        let x = ROTULO;
        return (
          <g key={f.etiqueta} transform={`translate(0 ${24 + n * 24})`}>
            <text x="0" y="14">
              {f.etiqueta}
            </text>
            {tramos.map((t) => {
              const ancho = (f[t.clave] / total) * LARGO;
              const desde = x;
              x += ancho;
              return (
                <g key={t.clave}>
                  <rect x={desde} y="2" width={ancho} height="17" fill={t.color} />
                  {ancho > 30 && (
                    <text x={desde + ancho / 2} y="14.5" textAnchor="middle" fill={t.texto} fontWeight="800" fontSize="10.5">
                      {Math.round((f[t.clave] / total) * 100)}%
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}
