// Contenido del reporte para el municipio. Interpreta lo que pasa en los negocios reales y dice qué hacer, por rubro.
// Las respuestas sobre el caso de práctica no se muestran. Los números llegan agregados desde la base.
import type { ReactNode } from "react";

import { FRENTES, masFaltan, nombreDe, porcentaje, type Dimension, type Pregunta } from "../../actividades/diagnostico/estadisticas";
import { Apiladas, Barras, Cifras, Columnas, Dispersion, Lectura, Par, Tabla, Torta, type Barra, type DatoCifra } from "./ReportePiezas";
import { pesos } from "./supabase";

type Conteo = { si: number; medio: number; no: number };
type Temas = Record<string, Conteo>;
type Grupo = { rubro: string; n: number; temas: Temas; indice?: number; costo?: number; horas?: number; no_aparecen?: number; buscaron?: number };
type Cruce = { n: number; indice: number; costo: number; practicas: Record<string, number> };

export type Datos = {
  evento: {
    nombre: string;
    actividad: string;
    localidad: string | null;
    lugar: string | null;
    fecha: string | null;
    es_prueba: boolean;
    asistentes: number | null;
    nota: string | null;
  };
  participacion: { registrados: number; volvieron: number; respuestas: number; completaron: number };
  stats: any;
  comparacion: { eventos: number; general: number; localidad: number | null } | null;
  extra: {
    puestos?: number;
    costo_mediano?: number;
    horas_sala?: number;
    consultas_sala?: number;
    horas?: number[];
    puntos?: [number, number][];
    rubro_frentes?: ({ rubro: string; n: number } & Record<string, number | string>)[];
    por_rubro?: Grupo[];
    temas?: Temas | null;
    total_temas?: number;
    rubros?: { rubro: string; n: number }[];
    rubros_distintos?: number;
    distribucion?: number[];
    previo?: Cruce;
    diagnostico_localidad?: Cruce;
    recorrido?: {
      eventos: { nombre: string; actividad: string; fecha: string | null; participantes: number }[];
      personas: number;
      repiten: number;
    };
  };
};

const millones = new Intl.NumberFormat("es-AR", { notation: "compact", maximumFractionDigits: 1 });
const numero = (v: number) => v.toLocaleString("es-AR");

export type Apartado = { id: string; etiqueta: string; titulo: string; partes: ReactNode[] };

type Contexto = {
  datos: Datos;
  /** Textos de la actividad del evento. */
  c: Record<string, any>;
  /** Textos del diagnóstico: de ahí salen los rubros y las prácticas. */
  d: Record<string, any>;
  valores: Record<string, string>;
  conPlan: boolean;
};

const NOMBRES_ACTIVIDAD: Record<string, string> = { diagnostico: "Diagnóstico digital", satisfaccion: "Conocer al cliente", decidir: "Decidir con datos" };

const nombreRubro = ({ d }: Contexto, rubro: string) => (rubro === "_resto" ? "Otros rubros" : nombreDe(d, "rubro", rubro));
const nombreTema = ({ c }: Contexto, id: string): string => c.reporte.nombres?.[id] ?? id;

const conPeor = (filas: Barra[], menorEsPeor = true) => {
  const extremo = (menorEsPeor ? Math.min : Math.max)(...filas.map((f) => f.valor));
  return filas.map((f) => ({ ...f, peor: filas.length > 1 && f.valor === extremo }));
};

const totalDe = (x: Conteo) => x.si + x.medio + x.no;

/** 100: todo resuelto. "Más o menos" cuenta la mitad. */
function indiceDe(temas: Temas): number {
  const lista = Object.values(temas);
  const maximo = lista.reduce((a, t) => a + 2 * totalDe(t), 0);
  return maximo ? Math.round((100 * lista.reduce((a, t) => a + 2 * t.si + t.medio, 0)) / maximo) : 0;
}

type Falta = { id: string; faltan: number; total: number; si: number };

/** Lo que todavía no está resuelto, de lo más extendido a lo menos. */
function faltas(temas: Temas): Falta[] {
  return Object.entries(temas)
    .map(([id, t]) => ({ id, si: t.si, total: totalDe(t), faltan: totalDe(t) - t.si }))
    .sort((a, b) => b.faltan / b.total - a.faltan / a.total || a.id.localeCompare(b.id, "es", { numeric: true }));
}

const NIVELES_PROPIO = [
  { nombre: "Sin esa información", desde: 0, hasta: 2, color: "#D85A30" },
  { nombre: "A medias", desde: 3, hasta: 4, color: "#cfe3b0" },
  { nombre: "Encaminados", desde: 5, hasta: 6, color: "#27500A" },
];

/** Valores que se suman a los del guion para las lecturas. */
export function extras({ participacion, stats, comparacion, extra, evento }: Datos, c: Record<string, any>, d: Record<string, any>): Record<string, string> {
  const v: Record<string, string> = {
    participantes: String(participacion.registrados),
    finalizacion: `${porcentaje(participacion.completaron, participacion.registrados)}%`,
  };
  if (stats.nivel) {
    v.nivel = c.niveles[stats.nivel - 1].nombre;
    v.frente_fuerte = String(c.frentes[[...FRENTES].sort((a, b) => stats.frentes[b] - stats.frentes[a])[0]!]).toLowerCase();
  }
  if (comparacion) v.promedio_general = String(comparacion.general);
  if (extra.puestos) v.puestos = numero(extra.puestos);
  const rubro = extra.rubros?.[0];
  if (rubro) v.rubro_principal = nombreDe(d, "rubro", rubro.rubro).toLowerCase();
  if (extra.temas) {
    v.indice_propio = `${indiceDe(extra.temas)} sobre 100`;
    const orden = faltas(extra.temas);
    v.practica_menos = c.reporte.nombres?.[orden[0]!.id] ?? "";
    v.practica_mas = c.reporte.nombres?.[orden[orden.length - 1]!.id] ?? "";
  }
  if (extra.previo) {
    v.previo_n = String(extra.previo.n);
    v.previo_indice = String(extra.previo.indice);
  }
  if (evento.localidad) v.localidad = evento.localidad;
  if (extra.recorrido) {
    v.personas_localidad = String(extra.recorrido.personas);
    v.eventos_localidad = String(extra.recorrido.eventos.length);
  }
  return v;
}

export function cifrasPortada(x: Contexto): DatoCifra[] {
  const { stats, participacion, extra, evento } = x.datos;
  const sala: DatoCifra = { rotulo: "Participantes", valor: participacion.registrados, contexto: "negocios en la jornada" };
  if (!stats.suficiente) return [sala];
  if (evento.actividad === "diagnostico") {
    const flojo = [...FRENTES].sort((a, b) => stats.frentes[a] - stats.frentes[b])[0]!;
    return [
      sala,
      { rotulo: "Índice digital", valor: stats.indice, contexto: `sobre 100 · nivel ${x.c.niveles[stats.nivel - 1].nombre}` },
      { rotulo: "Frente flojo", valor: x.c.frentes[flojo], contexto: `${stats.frentes[flojo]} sobre 100` },
      { rotulo: "Costo mensual", valor: `$ ${millones.format(stats.costos.total)}`, contexto: "estimado entre todos" },
    ];
  }
  const lista: DatoCifra[] = [sala, { rotulo: "Rubros", valor: extra.rubros_distintos ?? 0, contexto: "distintos representados" }];
  if (extra.temas) {
    const peor = faltas(extra.temas)[0]!;
    lista.push(
      { rotulo: "Índice", valor: indiceDe(extra.temas), contexto: "sobre 100, en el negocio propio" },
      { rotulo: "Falta principal", valor: `${porcentaje(peor.faltan, peor.total)}%`, contexto: `no tiene resuelto: ${nombreTema(x, peor.id).toLowerCase()}` },
    );
  }
  return lista;
}

// ---------- Secciones comunes ----------

function resumen(x: Contexto): Apartado {
  const { c, datos } = x;
  const { extra, stats, evento } = datos;
  const temas = extra.temas;
  return {
    id: "resumen",
    etiqueta: "Resumen",
    titulo: "Lo que el municipio tiene que saber",
    partes: [
      <p>{c.reporte.jornada}</p>,
      ...(temas
        ? faltas(temas)
            .slice(0, 3)
            .map((f) => (
              <div className="r-accion">
                <span className="r-numero">{porcentaje(f.faltan, f.total)}%</span>
                <div>
                  <p className="r-sub">Pendiente: “{nombreTema(x, f.id)}”</p>
                  <p className="r-dato">
                    {f.faltan} de {f.total} negocios no lo hacen o lo hacen a medias.
                  </p>
                  <p>{c.reporte.significa?.[f.id]}</p>
                </div>
              </div>
            ))
        : [<p className="r-lectura">Todavía no hay 3 respuestas sobre los negocios propios, así que no se muestran.</p>]),
      ...(evento.actividad === "diagnostico"
        ? [
            <div className="r-accion">
              <span className="r-numero">$</span>
              <div>
                <p className="r-sub">
                  {pesos.format(stats.costos.total)} por mes que hoy se van en tareas manuales y consultas sin responder
                </p>
                <p>Es una estimación hecha con lo que cargó cada participante: unos $ {millones.format(stats.costos.total * 12)} al año.</p>
              </div>
            </div>,
          ]
        : []),
    ],
  };
}

function perfil(x: Contexto): Apartado {
  const { datos, c, d, valores } = x;
  const { extra, stats, participacion, evento } = datos;
  const total = participacion.registrados;
  const rubros = (extra.rubros ?? []).slice(0, 5).map((r) => ({ etiqueta: nombreDe(d, "rubro", r.rubro), valor: r.n }));
  const resto = total - rubros.reduce((a, r) => a + r.valor, 0);
  const porRubro = resto >= 3 ? [...rubros, { etiqueta: "Resto", valor: resto }] : rubros;

  const porciones = (dim: Dimension) => {
    const lista = (stats.segmentos[dim] as any[])
      .filter((s) => !s.oculto)
      .sort((a, b) => b.n - a.n)
      .slice(0, 5)
      .map((s) => ({ etiqueta: nombreDe(d, dim, s.valor), valor: s.n as number }));
    const sobran = stats.total - lista.reduce((a, p) => a + p.valor, 0);
    return sobran >= 3 ? [...lista, { etiqueta: "Resto", valor: sobran }] : lista;
  };

  const cifras: DatoCifra[] =
    evento.actividad === "diagnostico"
      ? [{ rotulo: "Puestos de trabajo", valor: extra.puestos, contexto: "como mínimo, en los negocios presentes" }]
      : [{ rotulo: "Rubros", valor: extra.rubros_distintos ?? 0, contexto: "distintos representados" }];

  return {
    id: "perfil",
    etiqueta: "Perfil",
    titulo: "Quiénes participaron",
    partes: [
      <>
        <Par>
          <Torta titulo="Por rubro" porciones={porRubro} />
          {evento.actividad === "diagnostico" ? (
            <Torta titulo="Por cantidad de personas" porciones={porciones("empleados")} />
          ) : (
            <Torta
              titulo="Primera vez o ya venían"
              porciones={[
                { etiqueta: "Primera jornada", valor: total - participacion.volvieron },
                { etiqueta: "Ya habían venido", valor: participacion.volvieron },
              ]}
            />
          )}
        </Par>
        <Par>
          {evento.actividad === "diagnostico" ? <Torta titulo="Por localidad" porciones={porciones("localidad")} /> : <div />}
          <div style={{ paddingTop: "6mm" }}>
            <Cifras datos={cifras} />
          </div>
        </Par>
        <Lectura texto={c.reporte.lecturas.perfil} valores={valores} />
      </>,
    ],
  };
}

/** Qué rubro tiene resuelto qué. Filas: cada tema. Columnas: los rubros. */
function mapa(x: Contexto): Apartado[] {
  const grupos = x.datos.extra.por_rubro ?? [];
  const temas = x.datos.extra.temas;
  if (!temas || !grupos.length) return [];
  const columnas = grupos.slice(0, 6);
  return [
    {
      id: "mapa",
      etiqueta: "Mapa",
      titulo: "Qué tiene resuelto cada rubro",
      partes: [
        <>
          <table className="r-tabla r-mapa">
            <thead>
              <tr>
                <th>Porcentaje que respondió sí</th>
                {columnas.map((g) => (
                  <th key={g.rubro}>
                    {nombreRubro(x, g.rubro)} ({g.n})
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {faltas(temas).map((f) => (
                <tr key={f.id}>
                  <th scope="row">{nombreTema(x, f.id)}</th>
                  {columnas.map((g) => {
                    const t = g.temas[f.id];
                    const v = t ? porcentaje(t.si, totalDe(t)) : 0;
                    const tono = v < 25 ? "bajo" : v < 50 ? "medio" : v < 75 ? "bien" : "alto";
                    return (
                      <td key={g.rubro} className={tono}>
                        {v}%
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <Lectura texto={x.c.reporte.lecturas.mapa} valores={x.valores} />
        </>,
      ],
    },
  ];
}

/** Una ficha por rubro: cómo está, qué le falta y qué hacer. */
function planPorRubro(x: Contexto): Apartado[] {
  const { c, valores, datos } = x;
  const grupos = datos.extra.por_rubro ?? [];
  if (!grupos.length) return [];
  return [
    {
      id: "rubros-plan",
      etiqueta: "Rubro por rubro",
      titulo: "Qué trabajar con cada grupo de comerciantes",
      partes: [
        <Lectura texto={c.reporte.lecturas.rubro_plan} valores={valores} />,
        ...grupos.map((g) => (
          <div className="r-rubro">
            <p className="r-rubro-titulo">
              <b>{nombreRubro(x, g.rubro)}</b>
              <span>
                {g.n} negocios · índice {g.indice ?? indiceDe(g.temas)}
                {g.costo !== undefined && ` · $ ${millones.format(g.costo)} por mes`}
                {g.horas !== undefined && ` · ${numero(g.horas)} h manuales por semana`}
                {!!g.buscaron && ` · ${porcentaje(g.no_aparecen!, g.buscaron)}% no aparece al buscar`}
              </span>
            </p>
            <Tabla
              texto={[2]}
              numeros
              columnas={["Qué le falta", "No lo tiene", "Qué hacer"]}
              filas={faltas(g.temas)
                .slice(0, 3)
                .map((f) => [nombreTema(x, f.id), `${f.faltan} de ${f.total}`, c.reporte.cortas?.[f.id]])}
            />
            <p className="r-propuesta">{c.reporte.rubros?.[g.rubro]}</p>
          </div>
        )),
      ],
    },
  ];
}

/** Acciones ordenadas por cuántos negocios alcanzan, con plazo y una meta que se puede volver a medir. */
function planDeTrabajo(x: Contexto): Apartado[] {
  const { c, valores, datos } = x;
  const temas = datos.extra.temas;
  if (!temas) return [];
  const lista = faltas(temas).slice(0, 6);
  const plazo = (i: number) => ["0 a 3 meses", "3 a 6 meses", "6 a 12 meses"][Math.floor((i * 3) / lista.length)]!;
  const prioritarios = (id: string) =>
    (datos.extra.por_rubro ?? [])
      .filter((g) => g.rubro !== "_resto" && g.temas[id])
      .sort((a, b) => a.temas[id]!.si / totalDe(a.temas[id]!) - b.temas[id]!.si / totalDe(b.temas[id]!))
      .slice(0, 2)
      .map((g) => nombreRubro(x, g.rubro))
      .join(" y ");
  return [
    {
      id: "plan",
      etiqueta: "Plan de trabajo",
      titulo: "Doce meses, en orden de impacto",
      partes: [
        <>
          <Tabla
            texto={[1, 2, 3]}
            columnas={["Plazo", "Acción", "Empezar con", "Meta a 12 meses"]}
            filas={lista.map((f, i) => {
              const hoy = porcentaje(f.si, f.total);
              return [
                <b>{plazo(i)}</b>,
                <>
                  {c.reporte.acciones?.[f.id]}
                  <span className="r-alcance">Alcanza a {f.faltan} negocios de los que participaron.</span>
                </>,
                prioritarios(f.id),
                <>
                  {nombreTema(x, f.id)}: de <b>{hoy}%</b> a <b>{Math.min(90, hoy + 25)}%</b>
                </>,
              ];
            })}
          />
          <Lectura texto={c.reporte.lecturas.plan} valores={valores} />
        </>,
      ],
    },
  ];
}

/** Jornadas y personas alcanzadas en la localidad, desde que hay al menos dos. */
function recorrido({ datos, c, valores }: Contexto): Apartado[] {
  const r = datos.extra.recorrido;
  if (!r || r.eventos.length < 2) return [];
  return [
    {
      id: "recorrido",
      etiqueta: "En la localidad",
      titulo: `El recorrido en ${datos.evento.localidad}`,
      partes: [
        <>
          <Cifras
            datos={[
              { rotulo: "Jornadas", valor: r.eventos.length, contexto: "realizadas en la localidad" },
              { rotulo: "Personas", valor: r.personas, contexto: "distintas alcanzadas" },
              { rotulo: "Volvieron", valor: r.repiten, contexto: "participaron en más de una" },
            ]}
          />
          <Columnas ancho={660} titulo="Participantes por jornada" datos={r.eventos.map((e, i) => ({ etiqueta: e.fecha ? e.fecha.split("-").reverse().slice(0, 2).join("/") : `#${i + 1}`, valor: e.participantes }))} />
          <div style={{ marginTop: "3mm" }}>
            <Tabla numeros texto={[1]} columnas={["Jornada", "Tema", "Participantes"]} filas={r.eventos.map((e) => [e.nombre, NOMBRES_ACTIVIDAD[e.actividad] ?? e.actividad, e.participantes])} />
          </div>
          <Lectura texto={c.reporte.lecturas.recorrido} valores={valores} />
        </>,
      ],
    },
  ];
}

// ---------- Diagnóstico digital ----------

function diagnostico(x: Contexto): Apartado[] {
  const { datos, c, d, valores } = x;
  const { stats, comparacion, evento, extra } = datos;
  const t = c.reporte.lecturas;
  const b = stats.busqueda;
  const temas = extra.temas!;
  const grupos = (dim: Dimension) => (stats.segmentos[dim] as any[]).filter((s) => !s.oculto);
  const indices = (dim: Dimension) => conPeor(grupos(dim).map((s) => ({ etiqueta: `${nombreDe(d, dim, s.valor)} (${s.n})`, valor: s.indice, texto: String(s.indice) })));

  const lista: Apartado[] = [
    {
      id: "niveles",
      etiqueta: "Niveles",
      titulo: "Dónde está cada negocio",
      partes: [
        <>
          <Tabla numeros texto={[1]} columnas={["Nivel", "Qué significa", "Negocios"]} filas={c.niveles.map((n: { nombre: string; texto: string }, i: number) => [<b>{n.nombre}</b>, n.texto, stats.niveles[i]])} />
          <div style={{ width: "62%", margin: "5mm auto 0" }}>
            <Torta centro={String(stats.total)} porciones={c.niveles.map((n: { nombre: string }, i: number) => ({ etiqueta: n.nombre, valor: stats.niveles[i], color: ["#D85A30", "#cfe3b0", "#9d9d99", "#639922", "#27500A"][i] }))} />
          </div>
          <Lectura texto={t.niveles} valores={valores} />
        </>,
      ],
    },
    {
      id: "frentes",
      etiqueta: "Frentes",
      titulo: "Los cuatro frentes, por rubro",
      partes: [
        <>
          <Barras filas={conPeor(FRENTES.map((f) => ({ etiqueta: c.frentes[f], valor: stats.frentes[f], texto: String(stats.frentes[f]) })))} maximo={100} />
          {!!extra.rubro_frentes?.length && (
            <div style={{ marginTop: "4mm" }}>
              <Tabla
                numeros
                columnas={["Rubro", ...FRENTES.map((f) => c.frentes[f] as string)]}
                filas={extra.rubro_frentes.map((r) => {
                  const peor = Math.min(...FRENTES.map((f) => Number(r[f])));
                  return [`${nombreDe(d, "rubro", r.rubro)} (${r.n})`, ...FRENTES.map((f) => (Number(r[f]) === peor ? <b style={{ color: "#D85A30" }}>{r[f]}</b> : r[f]))];
                })}
              />
            </div>
          )}
          <Lectura texto={t.frentes} valores={valores} />
        </>,
      ],
    },
    {
      id: "practicas",
      etiqueta: "Herramientas",
      titulo: "Qué prácticas ya están instaladas",
      partes: [
        <>
          <Apiladas filas={faltas(temas).reverse().map((f) => ({ etiqueta: nombreTema(x, f.id), ...temas[f.id]! }))} medio="A veces" />
          <Lectura texto={t.practicas} valores={valores} />
        </>,
      ],
    },
    ...mapa(x),
  ];

  if (b)
    lista.push({
      id: "busqueda",
      etiqueta: "Google Maps",
      titulo: "¿Los encuentran?",
      partes: [
        <>
          <Par>
            <Torta
              titulo="Al buscar por lo que vende"
              porciones={[
                { etiqueta: "Entre los primeros", valor: b.rubro.si },
                { etiqueta: "Más abajo", valor: b.rubro.abajo, color: "#cfe3b0" },
                { etiqueta: "No apareció", valor: b.rubro.no, color: "#D85A30" },
              ]}
            />
            <Torta
              titulo="Al buscar el nombre"
              porciones={[
                { etiqueta: "Está en el mapa", valor: b.con_ficha },
                { etiqueta: "No está", valor: b.total - b.con_ficha, color: "#D85A30" },
              ]}
            />
          </Par>
          {b.con_ficha > 0 && (
            <>
              <p className="r-sub">Qué falta en las fichas que existen</p>
              <Barras maximo={100} filas={conPeor(masFaltan(b, c.busqueda).map((f) => ({ etiqueta: f.nombre, valor: porcentaje(f.n, b.con_ficha), texto: `${porcentaje(f.n, b.con_ficha)}%` })), false)} />
            </>
          )}
          <Lectura texto={t.busqueda} valores={valores} />
        </>,
      ],
    });

  const rubros = grupos("rubro");
  lista.push(
    {
      id: "costos",
      etiqueta: "Costo",
      titulo: "Lo que cuesta no resolverlo",
      partes: [
        <>
          <Cifras
            datos={[
              { rotulo: "Por año", valor: `$ ${millones.format(stats.costos.total * 12)}`, contexto: "si nada cambia" },
              { rotulo: "Negocio típico", valor: pesos.format(extra.costo_mediano ?? 0), contexto: "por mes (la mitad está por debajo)" },
              { rotulo: "Horas manuales", valor: numero(extra.horas_sala ?? 0), contexto: "por semana, entre todos" },
              { rotulo: "Consultas", valor: numero(extra.consultas_sala ?? 0), contexto: "sin responder o tarde, por semana" },
            ]}
          />
          <Par>
            <Torta
              titulo="De dónde sale el costo"
              porciones={[
                { etiqueta: "Tiempo manual", valor: Number(stats.costos.tiempo) },
                { etiqueta: "Ventas perdidas", valor: Number(stats.costos.ventas), color: "#D85A30" },
              ]}
            />
            <Columnas titulo="Negocios según horas manuales por semana" datos={["0 a 5", "6 a 10", "11 a 20", "Más de 20"].map((etiqueta, i) => ({ etiqueta, valor: extra.horas?.[i] ?? 0 }))} />
          </Par>
          {rubros.length > 0 && (
            <>
              <p className="r-sub">Costo mensual por rubro</p>
              <Barras filas={conPeor([...rubros].sort((a, z) => z.costo - a.costo).map((s) => ({ etiqueta: nombreDe(d, "rubro", s.valor), valor: Number(s.costo), texto: pesos.format(s.costo) })), false)} />
            </>
          )}
          <p className="r-sub">Si se recuperara una parte de ese costo, por año</p>
          <Tabla numeros columnas={["Escenario", "Queda en la economía local"]} filas={[10, 25, 50].map((p) => [`Recuperar el ${p}%`, pesos.format((stats.costos.total * 12 * p) / 100)])} />
          <p style={{ marginTop: "3mm", fontWeight: 600 }}>Son estimaciones y escenarios hechos con lo que cada participante cargó.</p>
          <Lectura texto={t.costos} valores={valores} />
        </>,
      ],
    },
    {
      id: "quienes",
      etiqueta: "Tamaño y localidad",
      titulo: "Quiénes necesitan más apoyo",
      partes: [
        <>
          <p className="r-sub">Índice por cantidad de personas</p>
          <Barras maximo={100} filas={indices("empleados")} />
          <p className="r-sub">Índice por localidad</p>
          <Barras maximo={100} filas={indices("localidad")} />
          <Lectura texto={t.quienes} valores={valores} />
        </>,
      ],
    },
  );

  if (extra.puntos?.length)
    lista.push({
      id: "dispersion",
      etiqueta: "Dispersión",
      titulo: "Índice y costo, negocio por negocio",
      partes: [
        <>
          <Dispersion puntos={extra.puntos} />
          <Lectura texto={t.dispersion} valores={valores} />
        </>,
      ],
    });

  if (comparacion)
    lista.push({
      id: "comparacion",
      etiqueta: "Comparación",
      titulo: "Frente a otros diagnósticos",
      partes: [
        <>
          <Barras
            maximo={100}
            rotulo={260}
            filas={[
              { etiqueta: "Este grupo", valor: stats.indice },
              ...(comparacion.localidad !== null ? [{ etiqueta: `Diagnósticos en ${evento.localidad}`, valor: comparacion.localidad }] : []),
              { etiqueta: `Todos los diagnósticos (${comparacion.eventos} eventos)`, valor: comparacion.general },
            ].map((f) => ({ ...f, texto: String(f.valor) }))}
          />
          <Lectura texto={t.comparacion} valores={valores} />
        </>,
      ],
    });
  return lista;
}

/** Anexo: las respuestas pregunta por pregunta. */
function anexo({ datos, c }: Contexto): Apartado[] {
  const { stats, evento } = datos;
  if (evento.actividad !== "diagnostico") return [];
  return [
    {
      id: "anexo",
      etiqueta: "Anexo",
      titulo: "Las doce preguntas, una por una",
      partes: FRENTES.map((f) => (
        <>
          <p className="r-sub">
            {c.frentes[f]} · {stats.frentes[f]} sobre 100
          </p>
          <Tabla
            numeros
            columnas={["Pregunta", "No", "A veces", "Sí"]}
            filas={(c.preguntas as Pregunta[])
              .filter((p) => p.frente === f)
              .map((p) => {
                const r = stats.preguntas[p.id];
                return [p.texto, ...[r.no, r.parcial, r.si].map((n: number) => `${porcentaje(n, stats.total)}%`)];
              })}
          />
        </>
      )),
    },
  ];
}

// ---------- Conocer al cliente y Decidir con datos ----------

/** El punto de partida digital: de quienes vinieron, o de la localidad. */
function digital({ datos, c, d, valores }: Contexto): Apartado[] {
  const { previo, diagnostico_localidad: local } = datos.extra;
  const nombres: Record<string, string> = d.reporte?.nombres ?? {};
  const bloque = (titulo: string, x: Cruce) => (
    <>
      <p className="r-sub">{titulo}</p>
      <Cifras
        datos={[
          { rotulo: "Negocios", valor: x.n, contexto: "con diagnóstico hecho" },
          { rotulo: "Índice digital", valor: x.indice, contexto: "sobre 100" },
          { rotulo: "Costo mensual", valor: `$ ${millones.format(x.costo)}`, contexto: "estimado entre todos" },
        ]}
      />
      <p className="r-sub">Lo menos instalado</p>
      <Barras
        maximo={100}
        rotulo={290}
        filas={Object.entries(x.practicas)
          .map(([id, si]) => ({ etiqueta: nombres[id] ?? id, valor: porcentaje(si, x.n), texto: `${porcentaje(si, x.n)}%` }))
          .sort((a, z) => a.valor - z.valor)
          .slice(0, 5)}
      />
    </>
  );
  if (!previo && !local) return [];
  return [
    {
      id: "digital",
      etiqueta: "Punto de partida",
      titulo: "Cómo están en lo digital",
      partes: [
        ...(previo ? [bloque("Quienes participaron hoy y ya habían hecho el diagnóstico", previo)] : []),
        ...(local ? [bloque(`Todos los diagnósticos hechos en ${datos.evento.localidad}`, local)] : []),
        <Lectura texto={previo ? `${c.reporte.lecturas.previo} ${c.reporte.lecturas.digital}` : c.reporte.lecturas.digital} valores={valores} />,
      ],
    },
  ];
}

function propio(x: Contexto): Apartado[] {
  const { datos, c, valores } = x;
  const { extra } = datos;
  const temas = extra.temas;
  if (!temas) return [...digital(x)];
  const grupos = extra.por_rubro ?? [];
  const orden = faltas(temas);
  const dist = extra.distribucion;
  return [
    {
      id: "indice",
      etiqueta: "Índice",
      titulo: "Cuánto saben de su propio negocio",
      partes: [
        <>
          {dist && (
            <Par>
              <Torta
                titulo="Negocios según su nivel"
                centro={String(extra.total_temas)}
                porciones={NIVELES_PROPIO.map((n) => ({ etiqueta: n.nombre, color: n.color, valor: dist.slice(n.desde, n.hasta + 1).reduce((a, v) => a + v, 0) }))}
              />
              <Columnas titulo="Negocios por puntaje, de 0 a 6" datos={dist.map((valor, i) => ({ etiqueta: String(i), valor }))} />
            </Par>
          )}
          {grupos.length > 0 && (
            <>
              <p className="r-sub">Índice por rubro, sobre 100</p>
              <Barras maximo={100} filas={conPeor(grupos.map((g) => ({ etiqueta: `${nombreRubro(x, g.rubro)} (${g.n})`, valor: indiceDe(g.temas), texto: String(indiceDe(g.temas)) })))} />
            </>
          )}
          <Lectura texto={c.reporte.lecturas.indice} valores={valores} />
        </>,
      ],
    },
    {
      id: "situacion",
      etiqueta: "Situación",
      titulo: "Práctica por práctica",
      partes: [
        <Apiladas filas={orden.map((f) => ({ etiqueta: nombreTema(x, f.id), ...temas[f.id]! }))} medio="Más o menos" />,
        <Tabla
          numeros
          texto={[4]}
          columnas={["Práctica", "Sí", "Más o menos", "No", "Qué implica"]}
          filas={orden.map((f) => [nombreTema(x, f.id), temas[f.id]!.si, temas[f.id]!.medio, temas[f.id]!.no, c.reporte.significa?.[f.id]])}
        />,
        <Lectura texto={c.reporte.lecturas.situacion} valores={valores} />,
      ],
    },
    ...mapa(x),
    ...digital(x),
  ];
}

/** El resumen va primero; el reporte intercala la participación antes del resto. */
export function apartados(x: Contexto): Apartado[] {
  const diag = x.datos.evento.actividad === "diagnostico";
  return [
    resumen(x),
    perfil(x),
    ...(diag ? diagnostico(x) : propio(x)),
    ...(x.conPlan ? [...planPorRubro(x), ...planDeTrabajo(x)] : []),
    ...recorrido(x),
  ];
}

export { anexo };
