// Marco del reporte: encabezado de portada, banda, pie y reparto del contenido en páginas A4.
import { createContext, Fragment, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";

const FONDOS = ["#1b2a10", "#639922", "#cfe3b0", "#27500A", "#FAEEDA", "#D85A30", "#639922", "#1b2a10"];
const CLAROS = ["#cfe3b0", "#FAEEDA"];

function mosaico(i: number) {
  const fondo = FONDOS[i % FONDOS.length]!;
  const color = CLAROS.includes(fondo) ? "#27500A" : "#FAEEDA";
  return (
    <svg key={i} viewBox="0 0 80 80" style={{ background: fondo }}>
      {i % 5 === 0 && <circle cx="40" cy="40" r="24" fill={color} />}
      {i % 5 === 1 && <rect x="18" y="18" width="44" height="44" fill="none" stroke={color} strokeWidth="5" />}
      {i % 5 === 2 && <path d="M14 66L40 16L66 66Z" fill={color} />}
      {i % 5 === 3 && <path d="M0 80A80 80 0 0 1 80 0V80Z" fill={color} />}
      {i % 5 === 4 && <path d="M16 40L40 16L64 40L40 64Z" fill={color} />}
    </svg>
  );
}

export function Encabezado({ etiqueta, titulo1, titulo2 }: { etiqueta: string; titulo1: string; titulo2: string }) {
  const titulo = useRef<HTMLDivElement>(null);
  // Un título largo achica la letra: nunca sale del encabezado.
  useLayoutEffect(() => {
    const t = titulo.current!;
    const ajustar = () => {
      let tamano = 112;
      t.style.fontSize = `${tamano}px`;
      while (tamano > 40 && [...t.children].some((l) => (l as HTMLElement).offsetWidth > 950)) t.style.fontSize = `${(tamano -= 4)}px`;
    };
    ajustar();
    document.fonts.ready.then(ajustar);
  }, [titulo1, titulo2]);

  return (
    <div className="marco-h">
      <div className="h">
        <div className="word">tacuara</div>
        <div className="loc">MISIONES, ARGENTINA</div>
        <div className="kick">{etiqueta}</div>
        <div className="t" ref={titulo}>
          <span>{titulo1}</span>
          <span>{titulo2}</span>
        </div>
        <svg className="art" width="420" height="380" viewBox="0 0 420 380">
          <circle cx="250" cy="150" r="200" fill="none" stroke="rgba(250,238,218,.25)" strokeWidth="2" />
          <path d="M40 190a170 170 0 0 1 340 0z" fill="#639922" />
          <circle cx="300" cy="95" r="58" fill="#FAEEDA" />
          <path d="M70 190h200l-100 160z" fill="#1b2a10" />
          <rect x="290" y="230" width="110" height="110" fill="none" stroke="#FAEEDA" strokeWidth="8" />
          <circle cx="345" cy="285" r="24" fill="#D85A30" />
        </svg>
        <div className="strip">{Array.from({ length: 20 }, (_, i) => mosaico(i))}</div>
      </div>
    </div>
  );
}

function Pie({ numero, total }: { numero: number; total: number }) {
  return (
    <div className="marco-f">
      <div className="f">
        <div className="bar" />
        <div className="word">tacuara</div>
        <div className="n">
          {numero} / {total}
        </div>
        <div className="r">
          UN SOLO EQUIPO · TU PROYECTO, BIEN SOSTENIDO
          <br />
          TACUARA.COM.AR
        </div>
      </div>
    </div>
  );
}

/** En qué página empieza cada sección: se sabe recién al repartirlas. */
const PaginaDe = createContext<Record<string, number>>({});

export function Indice({ titulo, items }: { titulo: string; items: { id: string; titulo: string }[] }) {
  const paginas = useContext(PaginaDe);
  return (
    <div className="r-indice">
      <p className="r-sub">{titulo}</p>
      <ol>
        {items.map((s, i) => (
          <li key={s.id}>
            <b>{String(i + 1).padStart(2, "0")}</b>
            <span>{s.titulo}</span>
            <em>{paginas[s.id]}</em>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Cada sección empieza en una hoja propia. Si no entra en una, sigue en la siguiente, separada entre sus partes. */
export type Seccion = { id: string; partes: ReactNode[] };

const MM = 96 / 25.4;
// Alto útil: la hoja menos encabezado o banda, pie y márgenes.
const PRIMERA = (297 - 81.375 - 18.375 - 6 - 3) * MM;
const RESTO = (297 - 12 - 18.375 - 8 - 3) * MM;

export function Paginas({ encabezado, banda, secciones }: { encabezado: ReactNode; banda: string; secciones: Seccion[] }) {
  const medidor = useRef<HTMLDivElement>(null);
  const [paginas, setPaginas] = useState<number[][]>([]);
  const [fuentes, setFuentes] = useState(false);
  useEffect(() => {
    document.fonts.ready.then(() => setFuentes(true));
  }, []);

  const partes = secciones.flatMap((s) => s.partes.map((nodo, i) => ({ clave: `${s.id}-${i}`, seccion: s.id, nodo })));

  // Se mide después de cada cambio; solo se vuelve a dibujar si cambia el reparto.
  useLayoutEffect(() => {
    const altos = [...medidor.current!.children].map((c) => (c as HTMLElement).offsetHeight);
    const nuevas: number[][] = [[]];
    let usado = 0;
    const libre = () => (nuevas.length === 1 ? PRIMERA : RESTO) - usado;
    const saltar = () => {
      nuevas.push([]);
      usado = 0;
    };
    let i = 0;
    secciones.forEach((s, n) => {
      if (n) saltar();
      for (let p = 0; p < s.partes.length; p++, i++) {
        if (altos[i]! > libre() && usado) saltar();
        nuevas[nuevas.length - 1]!.push(i);
        usado += altos[i]!;
      }
    });
    if (JSON.stringify(nuevas) !== JSON.stringify(paginas)) setPaginas(nuevas);
  });

  const paginaDe: Record<string, number> = {};
  paginas.forEach((indices, n) => indices.forEach((i) => partes[i] && (paginaDe[partes[i].seccion] ??= n + 1)));

  return (
    <PaginaDe value={paginaDe}>
      <div className="medidor" ref={medidor} aria-hidden="true">
        {partes.map((p) => (
          <div key={p.clave} className="parte">
            {p.nodo}
          </div>
        ))}
      </div>
      <div className="hojas" data-listo={fuentes && paginas.length > 0}>
        {paginas.map((indices, n) => (
          <section key={n} className="pagina">
            {n === 0 ? (
              encabezado
            ) : (
              <div className="banda">
                <b>tacuara</b>
                <span>{banda}</span>
              </div>
            )}
            <div className="cuerpo">
              {indices.map((i) => (
                <Fragment key={partes[i]?.clave ?? i}>
                  <div className="parte">{partes[i]?.nodo}</div>
                </Fragment>
              ))}
            </div>
            <Pie numero={n + 1} total={paginas.length} />
          </section>
        ))}
      </div>
    </PaginaDe>
  );
}
