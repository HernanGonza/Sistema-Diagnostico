// Contenido del reporte según el tipo de evento. Los números llegan agregados desde la base.
import type { ReactNode } from "react";

import { CATEGORIAS, NIVELES, total, type Producto } from "../../actividades/decidir/estadisticas";
import { FRENTES, masFaltan, nombreDe, porcentaje, type Dimension, type Pregunta } from "../../actividades/diagnostico/estadisticas";
import { decimal, peores, type Aspecto, type Rol } from "../../actividades/satisfaccion/estadisticas";
import { Barras, Lectura, Tabla, type Barra, type DatoCifra } from "./ReportePiezas";
import { pesos } from "./supabase";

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
  comentarios: { texto: string; rol: string }[];
  comparacion: { eventos: number; general: number; localidad: number | null } | null;
};

export type Apartado = { id: string; etiqueta: string; titulo: string; partes: ReactNode[] };

type Contexto = { datos: Datos; c: Record<string, any>; valores: Record<string, string>; conComentarios: boolean };

const conPeor = (filas: Barra[], menorEsPeor = true) => {
  const extremo = (menorEsPeor ? Math.min : Math.max)(...filas.map((f) => f.valor));
  return filas.map((f) => ({ ...f, peor: filas.length > 1 && f.valor === extremo }));
};

/** Valores que se suman a los del guion para las lecturas. */
export function extras({ participacion, stats, comparacion }: Datos, c: Record<string, any>): Record<string, string> {
  const v: Record<string, string> = {
    participantes: String(participacion.registrados),
    finalizacion: `${porcentaje(participacion.completaron, participacion.registrados)}%`,
  };
  if (stats.nivel) {
    v.nivel = c.niveles[stats.nivel - 1].nombre;
    v.nivel_frecuente = c.niveles[stats.niveles.indexOf(Math.max(...stats.niveles))].nombre;
    v.frente_fuerte = String(c.frentes[[...FRENTES].sort((a, b) => stats.frentes[b] - stats.frentes[a])[0]!]).toLowerCase();
  }
  if (comparacion) v.promedio_general = String(comparacion.general);
  return v;
}

export function cifrasPortada({ datos, c }: Contexto): DatoCifra[] {
  const { stats, participacion, evento } = datos;
  const sala: DatoCifra = { rotulo: "Participantes", valor: participacion.registrados, contexto: "se sumaron a la actividad" };
  if (!stats.suficiente) return [sala];
  if (evento.actividad === "diagnostico") {
    const flojo = [...FRENTES].sort((a, b) => stats.frentes[a] - stats.frentes[b])[0]!;
    return [
      sala,
      { rotulo: "Índice", valor: stats.indice, contexto: `sobre 100 · nivel ${c.niveles[stats.nivel - 1].nombre}` },
      { rotulo: "Frente flojo", valor: c.frentes[flojo], contexto: `${stats.frentes[flojo]} sobre 100` },
      { rotulo: "Costo mensual", valor: pesos.format(stats.costos.total), contexto: "estimado de toda la sala" },
    ];
  }
  if (evento.actividad === "satisfaccion") {
    const peor = peores(stats, c.aspectos)[0]!;
    return [
      sala,
      { rotulo: "Satisfacción", valor: decimal(stats.satisfaccion), contexto: "promedio sobre 5" },
      { rotulo: "NPS", valor: (stats.nps.valor > 0 ? "+" : "") + stats.nps.valor, contexto: "de -100 a +100" },
      { rotulo: "Lo que más duele", valor: peor.nombre, contexto: `${decimal(stats.aspectos[peor.id].promedio)} sobre 5` },
    ];
  }
  return [
    sala,
    ...(stats.r2
      ? [
          { rotulo: "Cambió", valor: `${porcentaje(stats.cambiaron, stats.total2)}%`, contexto: "al menos una decisión" },
          { rotulo: "Cambios", valor: stats.cambios.toLocaleString("es-AR"), contexto: "de cinco, en promedio" },
        ]
      : []),
  ];
}

function diagnostico({ datos, c, valores }: Contexto): Apartado[] {
  const { stats, comparacion, evento } = datos;
  const t = c.reporte.lecturas;
  const preguntas: Pregunta[] = c.preguntas;
  const b = stats.busqueda;
  const frentes = conPeor(FRENTES.map((f) => ({ etiqueta: c.frentes[f], valor: stats.frentes[f], texto: String(stats.frentes[f]) })));
  const dimensiones: [Dimension, string][] = [
    ["rubro", "Índice por rubro"],
    ["empleados", "Índice por cantidad de personas"],
    ["localidad", "Índice por localidad"],
  ];
  const grupos = (d: Dimension) => (stats.segmentos[d] as any[]).filter((s) => !s.oculto);
  const rubros = grupos("rubro");

  const lista: Apartado[] = [
    {
      id: "niveles",
      etiqueta: "Niveles",
      titulo: "Dónde está cada negocio",
      partes: [
        <>
          <Tabla
            numeros
            texto={[1]}
            columnas={["Nivel", "Qué significa", "Negocios"]}
            filas={c.niveles.map((n: { nombre: string; texto: string }, i: number) => [<b>{n.nombre}</b>, n.texto, stats.niveles[i]])}
          />
          <Lectura texto={t.niveles} valores={valores} />
        </>,
      ],
    },
    {
      id: "frentes",
      etiqueta: "Frentes",
      titulo: "Los cuatro frentes",
      partes: [
        <Barras filas={frentes} maximo={100} />,
        ...FRENTES.map((f) => (
          <>
            <p className="r-sub">
              {c.frentes[f]} · {stats.frentes[f]} sobre 100
            </p>
            <Tabla
              numeros
              columnas={["Pregunta", "No", "A veces", "Sí"]}
              filas={preguntas
                .filter((p) => p.frente === f)
                .map((p) => {
                  const r = stats.preguntas[p.id];
                  return [p.texto, ...[r.no, r.parcial, r.si].map((n: number) => `${porcentaje(n, stats.total)}%`)];
                })}
            />
          </>
        )),
        <Lectura texto={t.frentes} valores={valores} />,
      ],
    },
  ];

  if (b)
    lista.push({
      id: "busqueda",
      etiqueta: "Google Maps",
      titulo: "¿Te encuentran?",
      partes: [
        <>
          <Barras
            maximo={100}
            rotulo={330}
            filas={[
              { etiqueta: "No apareció buscando por lo que vende", valor: porcentaje(b.rubro.no, b.total) },
              { etiqueta: "No está en el mapa", valor: porcentaje(b.total - b.con_ficha, b.total) },
              ...(b.con_ficha ? [{ etiqueta: "Fichas incompletas o desactualizadas", valor: porcentaje(b.incompletas, b.con_ficha) }] : []),
            ].map((f) => ({ ...f, texto: `${f.valor}%` }))}
          />
          {b.con_ficha > 0 && (
            <>
              <p className="r-sub">Qué falta más en las fichas</p>
              <Barras
                maximo={100}
                filas={conPeor(
                  masFaltan(b, c.busqueda).map((f) => ({ etiqueta: f.nombre, valor: porcentaje(f.n, b.con_ficha), texto: `${porcentaje(f.n, b.con_ficha)}%` })),
                  false,
                )}
              />
            </>
          )}
          <Lectura texto={t.busqueda} valores={valores} />
        </>,
      ],
    });

  lista.push({
    id: "quienes",
    etiqueta: "Quiénes estaban",
    titulo: "La sala por rubro, tamaño y localidad",
    partes: [
      ...dimensiones
        .filter(([d]) => grupos(d).length)
        .map(([d, titulo]) => (
          <>
            <p className="r-sub">{titulo}</p>
            <Barras maximo={100} filas={conPeor(grupos(d).map((s) => ({ etiqueta: `${nombreDe(c, d, s.valor)} (${s.n})`, valor: s.indice, texto: String(s.indice) })))} />
          </>
        )),
      <Lectura texto={t.quienes} valores={valores} />,
    ],
  });

  lista.push({
    id: "costos",
    etiqueta: "Costo",
    titulo: "Lo que cuesta",
    partes: [
      <>
        <Tabla
          numeros
          columnas={["Concepto", "Valor"]}
          filas={[
            ["Costo estimado por mes, toda la sala", pesos.format(stats.costos.total)],
            ["Por tiempo en tareas manuales", pesos.format(stats.costos.tiempo)],
            ["Por ventas perdidas", pesos.format(stats.costos.ventas)],
            ["Horas manuales por semana, en promedio", stats.costos.horas.toLocaleString("es-AR")],
          ]}
        />
        {rubros.length > 0 && (
          <>
            <p className="r-sub">Costo mensual por rubro</p>
            <Barras
              rotulo={200}
              filas={conPeor(
                [...rubros].sort((x, y) => y.costo - x.costo).map((s) => ({ etiqueta: nombreDe(c, "rubro", s.valor), valor: Number(s.costo), texto: pesos.format(s.costo) })),
                false,
              )}
            />
          </>
        )}
        <p style={{ marginTop: "3mm", fontWeight: 600 }}>Es una estimación hecha con lo que cada participante cargó.</p>
        <Lectura texto={t.costos} valores={valores} />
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
              { etiqueta: "Esta sala", valor: stats.indice },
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

function satisfaccion({ datos, c, valores, conComentarios }: Contexto): Apartado[] {
  const { stats, comentarios } = datos;
  const t = c.reporte.lecturas;
  const roles: Rol[] = c.roles;
  const orden = peores(stats, c.aspectos as Aspecto[]);
  const lista: Apartado[] = [
    {
      id: "aspectos",
      etiqueta: "Aspectos",
      titulo: "De peor a mejor",
      partes: [
        <>
          <Barras maximo={5} filas={conPeor(orden.map((a) => ({ etiqueta: a.nombre, valor: stats.aspectos[a.id].promedio, texto: decimal(stats.aspectos[a.id].promedio) })))} />
          <div style={{ marginTop: "4mm" }}>
            <Tabla
              numeros
              columnas={["Aspecto", "Nota", "Conformes (4 o 5)"]}
              filas={orden.map((a) => {
                const r = stats.aspectos[a.id];
                return [a.nombre, decimal(r.promedio), `${porcentaje(r.alto, r.alto + r.medio + r.bajo)}%`];
              })}
            />
          </div>
          <Lectura texto={t.aspectos} valores={valores} />
        </>,
      ],
    },
    {
      id: "clientes",
      etiqueta: "Tipos de cliente",
      titulo: "Tres experiencias distintas",
      partes: [
        <>
          <div className="r-cifras" style={{ ["--n" as string]: 3 }}>
            {roles.map((rol) => {
              const x = stats.por_rol.find((p: { rol: string }) => p.rol === rol.id);
              const visible = x && !x.oculto;
              return (
                <div key={rol.id} className="r-cifra">
                  <span className="r-mono">{rol.nombre}</span>
                  <strong>{visible ? decimal(x.satisfaccion) : "—"}</strong>
                  <small>{visible ? `satisfacción sobre 5 · NPS ${x.nps.valor > 0 ? "+" : ""}${x.nps.valor}` : "Menos de 3 respuestas: no se muestra."}</small>
                </div>
              );
            })}
          </div>
          <Lectura texto={t.clientes} valores={valores} />
        </>,
      ],
    },
  ];
  if (conComentarios && comentarios.length) {
    const tandas = Array.from({ length: Math.ceil(comentarios.length / 24) }, (_, i) => comentarios.slice(i * 24, i * 24 + 24));
    lista.push({
      id: "comentarios",
      etiqueta: "Comentarios",
      titulo: "Lo que escribieron",
      partes: [
        ...tandas.map((tanda) => (
          <Tabla
            columnas={["Comentario", "Tipo de cliente"]}
            filas={tanda.map((x) => [x.texto, roles.find((r) => r.id === x.rol)?.nombre ?? x.rol])}
          />
        )),
        <Lectura texto={t.comentarios} valores={valores} />,
      ],
    });
  }
  return lista;
}

function decidir({ datos, c, valores }: Contexto): Apartado[] {
  const { stats } = datos;
  const t = c.reporte.lecturas;
  const productos: Producto[] = c.productos;
  const barras = (votos: any, categoria: string, base: number): Barra[] =>
    productos
      .filter((p) => votos?.[categoria]?.[p.id])
      .sort((a, b) => votos[categoria][b.id] - votos[categoria][a.id])
      .slice(0, 5)
      .map((p) => ({ etiqueta: p.nombre, valor: porcentaje(votos[categoria][p.id], base), texto: `${porcentaje(votos[categoria][p.id], base)}%` }));
  const ordenados = [...productos].sort((a, b) => total(b) - total(a));

  const lista: Apartado[] = [
    {
      id: "rondas",
      etiqueta: "Las dos rondas",
      titulo: "Antes y después de tener más datos",
      partes: [
        ...CATEGORIAS.map((cat) => (
          <>
            <p className="r-sub">{cat.titulo}</p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6mm" }}>
              <div>
                <p className="r-mono">Solo con las ventas</p>
                <Barras filas={barras(stats.r1, cat.id, stats.total)} maximo={100} ancho={320} rotulo={125} />
              </div>
              <div>
                <p className="r-mono">Con más datos</p>
                {stats.r2 ? (
                  <Barras filas={barras(stats.r2, cat.id, stats.total2)} maximo={100} ancho={320} rotulo={125} />
                ) : (
                  <p>Menos de 3 respuestas: no se muestra.</p>
                )}
              </div>
            </div>
          </>
        )),
        <Lectura texto={stats.r2 ? t.rondas : undefined} valores={valores} />,
      ],
    },
    {
      id: "numeros",
      etiqueta: "El bar",
      titulo: "Los números del bar",
      partes: [
        <>
          <Tabla
            numeros
            columnas={["Producto", "Vendidos", "Por unidad", "Ganancia del mes", "Adicionales"]}
            filas={ordenados.map((p) => [p.nombre, p.vendidos, pesos.format(p.ganancia), pesos.format(total(p)), p.arrastra ? `+ ${pesos.format(p.arrastra)}` : ""])}
          />
          <Lectura texto={t.numeros} valores={valores} />
        </>,
      ],
    },
  ];
  if (stats.propio)
    lista.push({
      id: "negocio",
      etiqueta: "En sus negocios",
      titulo: "Qué saben hoy de su propio negocio",
      partes: [
        <>
          <Tabla
            numeros
            columnas={["Pregunta", ...NIVELES.map((n) => n.nombre)]}
            filas={c.propio.preguntas.map((p: { id: string; texto: string }) => [
              p.texto,
              ...NIVELES.map((n) => `${porcentaje(stats.propio[p.id][n.id], stats.total_propio)}%`),
            ])}
          />
          <Lectura texto={t.negocio} valores={valores} />
        </>,
      ],
    });
  return lista;
}

export const apartados: Record<string, (x: Contexto) => Apartado[]> = { diagnostico, satisfaccion, decidir };
