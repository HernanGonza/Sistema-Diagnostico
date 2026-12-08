// Editor de los textos del diagnóstico. Se editan textos: la cantidad de preguntas y sus frentes quedan fijas
// para que los datos viejos sigan siendo comparables.
import { useCallback, useEffect, useState, type ReactNode } from "react";

import { FRENTES, nombreDe, ordenar, type Frente, type Pregunta } from "../../actividades/diagnostico/estadisticas";
import type { Producto } from "../../actividades/decidir/estadisticas";
import type { TextosBusqueda } from "../../actividades/diagnostico/PasoBusqueda";
import type { Bloque as Guionado } from "./Guion";
import { paneles } from "./panel";
import { FRASES_REPORTE, SECCIONES_REPORTE } from "./ReporteTextos";
import { leerContenidos, supabase, type Opcion } from "./supabase";

const SECCIONES: Record<string, string[]> = {
  diagnostico: ["Búsqueda", "Preguntas", "Niveles", "Resultados", "Casos", "Guía del curso", "Generales", "Guion", "Reporte"],
  satisfaccion: ["El bar", "Roles", "Preguntas", "Tu negocio", "Qué preguntarse", "Guion", "Reporte"],
  decidir: ["El bar", "Productos", "Tu negocio", "Guion", "Reporte"],
};

type Contenidos = Record<string, any>;
type Guardar = (clave: string, valor: unknown) => Promise<boolean>;

export function Contenidos() {
  const [actividad, setActividad] = useState("diagnostico");
  return (
    <>
      <h1 className="display text-4xl">Contenidos</h1>
      <p className="mt-2 text-muted">Los cambios se ven enseguida: también en los informes ya generados.</p>
      <div className="mt-4 max-w-md">
        <Selector
          etiqueta="Tipo de evento"
          valor={actividad}
          cambiar={setActividad}
          opciones={Object.keys(SECCIONES).map((a) => [a, paneles[a]!.nombre])}
        />
      </div>
      <Editor key={actividad} actividad={actividad} />
    </>
  );
}

function Editor({ actividad }: { actividad: string }) {
  const [contenidos, setContenidos] = useState<Contenidos>();
  const secciones = SECCIONES[actividad]!;
  const [seccion, setSeccion] = useState(actividad === "diagnostico" ? "Preguntas" : secciones[0]!);
  const [error, setError] = useState("");

  useEffect(() => {
    leerContenidos(actividad).then(setContenidos, () => setError("No se pudieron cargar los textos."));
  }, [actividad]);

  /** valor undefined: borra la clave. */
  const guardar = useCallback<Guardar>(async (clave, valor) => {
    const { error } =
      valor === undefined
        ? await supabase.from("contenidos").delete().eq("actividad", actividad).eq("clave", clave)
        : await supabase
            .from("contenidos")
            .upsert({ actividad, clave, valor, updated_at: new Date().toISOString() });
    if (error) return false;
    setContenidos((c) => {
      const nuevo = { ...c };
      if (valor === undefined) delete nuevo[clave];
      else nuevo[clave] = valor;
      return nuevo;
    });
    return true;
  }, [actividad]);

  return (
    <>
      <nav className="mt-4 flex flex-wrap gap-2">
        {secciones.map((s) => (
          <button
            key={s}
            onClick={() => setSeccion(s)}
            className={`min-h-11 border px-4 font-bold ${seccion === s ? "border-accent bg-accent" : "border-dashed"}`}
          >
            {s}
          </button>
        ))}
      </nav>
      {error && <p className="mt-3 font-semibold text-error">{error}</p>}
      {!contenidos && !error && <p className="mono-label mt-6">Cargando…</p>}
      {contenidos && seccion === "Guion" && (
        <div className="mt-6 flex max-w-3xl flex-col gap-8">
          <EditorGuion c={contenidos} guardar={guardar} />
        </div>
      )}
      {contenidos && seccion === "Tu negocio" && (
        <div className="mt-6 flex max-w-3xl flex-col gap-8">
          <EditorPropio c={contenidos} guardar={guardar} />
        </div>
      )}
      {contenidos && seccion === "Reporte" && (
        <div className="mt-6 flex max-w-3xl flex-col gap-8">
          <EditorReporte actividad={actividad} c={contenidos} guardar={guardar} />
        </div>
      )}
      {contenidos && actividad === "satisfaccion" && seccion !== "Guion" && seccion !== "Reporte" && seccion !== "Tu negocio" && (
        <div className="mt-6 flex max-w-3xl flex-col gap-8">
          {/* key: cada sección arranca con su propio borrador */}
          <Satisfaccion key={seccion} seccion={seccion} c={contenidos} guardar={guardar} />
        </div>
      )}
      {contenidos && actividad === "decidir" && seccion !== "Guion" && seccion !== "Reporte" && seccion !== "Tu negocio" && (
        <div className="mt-6 flex max-w-3xl flex-col gap-8">
          <Decidir key={seccion} seccion={seccion} c={contenidos} guardar={guardar} />
        </div>
      )}
      {contenidos && actividad === "diagnostico" && seccion !== "Guion" && seccion !== "Reporte" && seccion !== "Tu negocio" && (
        <div className="mt-6 flex max-w-3xl flex-col gap-8">
          {seccion === "Búsqueda" && <BusquedaMapa c={contenidos} guardar={guardar} />}
          {seccion === "Preguntas" && <Preguntas c={contenidos} guardar={guardar} />}
          {seccion === "Niveles" && (
            <Bloque
              titulo="Los 5 niveles"
              valor={contenidos.niveles as { nivel: number; nombre: string; texto: string }[]}
              guardar={(v) => guardar("niveles", v)}
            >
              {(v, poner) =>
                v.map((n, i) => (
                  <fieldset key={n.nivel} className="flex flex-col gap-2">
                    <Texto etiqueta={`Nivel ${n.nivel}: nombre`} valor={n.nombre} cambiar={(x) => poner(con(v, i, { ...n, nombre: x }))} />
                    <Texto etiqueta="Descripción" largo valor={n.texto} cambiar={(x) => poner(con(v, i, { ...n, texto: x }))} />
                  </fieldset>
                ))
              }
            </Bloque>
          )}
          {seccion === "Resultados" && <Resultados c={contenidos} guardar={guardar} />}
          {seccion === "Casos" && <Casos c={contenidos} guardar={guardar} />}
          {seccion === "Guía del curso" && <Temas c={contenidos} guardar={guardar} />}
          {seccion === "Generales" && (
            <>
              <Bloque
                titulo="Pantalla de bienvenida y consentimiento"
                valor={contenidos.textos as { bienvenida: string; consentimiento: string }}
                guardar={(v) => guardar("textos", v)}
              >
                {(v, poner) => (
                  <>
                    <Texto etiqueta="Bienvenida" largo valor={v.bienvenida} cambiar={(x) => poner({ ...v, bienvenida: x })} />
                    <Texto etiqueta="Consentimiento" largo valor={v.consentimiento} cambiar={(x) => poner({ ...v, consentimiento: x })} />
                  </>
                )}
              </Bloque>
              <Bloque titulo="Próximo paso recomendado" valor={contenidos.proximo_paso as string} guardar={(v) => guardar("proximo_paso", v)}>
                {(v, poner) => <Texto etiqueta="Texto" largo valor={v} cambiar={poner} />}
              </Bloque>
            </>
          )}
        </div>
      )}
    </>
  );
}

/** Textos de la actividad de búsqueda en Google. Las opciones quedan fijas; se edita cómo se leen. */
function BusquedaMapa({ c, guardar }: { c: Contenidos; guardar: Guardar }) {
  const campos = [
    ["titulo", "Título"],
    ["instruccion", "Consigna"],
    ["pregunta_rubro", "Pregunta: búsqueda por lo que vende"],
    ["pregunta_nombre", "Pregunta: búsqueda por el nombre"],
    ["pregunta_faltan", "Pregunta: qué falta en lo que muestra Google"],
  ] as const;
  return (
    <Bloque titulo="Actividad al comenzar el test" valor={c.busqueda as TextosBusqueda} guardar={(v) => guardar("busqueda", v)}>
      {(v, poner) => (
        <>
          {campos.map(([k, etiqueta]) => (
            <Texto key={k} etiqueta={etiqueta} largo valor={v[k]} cambiar={(x) => poner({ ...v, [k]: x })} />
          ))}
          {v.rubro.map((o, i) => (
            <Texto key={o.valor} etiqueta={`Respuesta ${i + 1} de la búsqueda`} valor={o.nombre} cambiar={(x) => poner({ ...v, rubro: con(v.rubro, i, { ...o, nombre: x }) })} />
          ))}
          {v.faltan.map((o, i) => (
            <Texto key={o.id} etiqueta={`Dato que puede faltar ${i + 1}`} valor={o.nombre} cambiar={(x) => poner({ ...v, faltan: con(v.faltan, i, { ...o, nombre: x }) })} />
          ))}
        </>
      )}
    </Bloque>
  );
}

function Preguntas({ c, guardar }: { c: Contenidos; guardar: Guardar }) {
  return (
    <>
      <Bloque titulo="Test" valor={c.preguntas as Pregunta[]} guardar={(v) => guardar("preguntas", v)}>
        {(v, poner) =>
          v.map((p, i) => (
            <Texto
              key={p.id}
              etiqueta={`${i + 1}. ${c.frentes[p.frente]}${p.id === "p1" ? " (no se pregunta: se calcula con la búsqueda en Google)" : ""}`}
              largo
              valor={p.texto}
              cambiar={(x) => poner(con(v, i, { ...p, texto: x }))}
            />
          ))
        }
      </Bloque>
      <Bloque
        titulo="Calculadora"
        valor={c.calculadora as { id: string; texto: string; ayuda: string }[]}
        guardar={(v) => guardar("calculadora", v)}
      >
        {(v, poner) =>
          v.map((p, i) => (
            <fieldset key={p.id} className="flex flex-col gap-2">
              <Texto etiqueta={`Pregunta ${i + 1}`} largo valor={p.texto} cambiar={(x) => poner(con(v, i, { ...p, texto: x }))} />
              <Texto etiqueta="Ayuda y ejemplo" largo valor={p.ayuda} cambiar={(x) => poner(con(v, i, { ...p, ayuda: x }))} />
            </fieldset>
          ))
        }
      </Bloque>
    </>
  );
}

function Resultados({ c, guardar }: { c: Contenidos; guardar: Guardar }) {
  const [frente, setFrente] = useState<Frente>("clientes");
  return (
    <>
      <Selector etiqueta="Frente más flojo" valor={frente} cambiar={(v) => setFrente(v as Frente)}
        opciones={FRENTES.map((f) => [f, c.frentes[f]])} />
      {[1, 2, 3, 4, 5].map((n) => {
        const clave = `resultado.n${n}.${frente}`;
        return (
          <Bloque key={clave} titulo={`Nivel ${n}: ${c.niveles[n - 1].nombre}`} valor={(c[clave] ?? "") as string} guardar={(v) => guardar(clave, v)}>
            {(v, poner) => <Texto etiqueta="Texto del resultado" largo filas={8} valor={v} cambiar={poner} />}
          </Bloque>
        );
      })}
    </>
  );
}

const VACIO = "[completar con caso real]";

function Casos({ c, guardar }: { c: Contenidos; guardar: Guardar }) {
  const [rubro, setRubro] = useState("");
  return (
    <>
      <p className="text-muted">
        El caso de un rubro tiene prioridad sobre el general. Si borrás el de un rubro, vuelve a mostrarse el general; si
        borrás el general, no se muestra nada. Un ejemplo inventado tiene que decir que es un ejemplo.
      </p>
      <Selector etiqueta="Rubro" valor={rubro} cambiar={setRubro}
        opciones={[
          ["", "General (todos los rubros)"],
          ...ordenar(c, "rubro", (c.rubros as Opcion[]).map((r) => r.valor)).map((v): [string, string] => [v, nombreDe(c, "rubro", v)]),
        ]} />
      {FRENTES.map((f) => {
        const clave = rubro ? `caso.${f}.${rubro}` : `caso.${f}`;
        const actual = (c[clave] ?? "") as string;
        return (
          <Bloque
            key={clave}
            titulo={c.frentes[f]}
            valor={actual.startsWith("[completar") ? "" : actual}
            // Sin texto: el general queda oculto; el de un rubro se borra y vuelve a usarse el general.
            guardar={(v) => guardar(clave, v || (rubro ? undefined : VACIO))}
            opcional
          >
            {(v, poner) => <Texto etiqueta="Caso" largo filas={4} valor={v} cambiar={poner} />}
          </Bloque>
        );
      })}
    </>
  );
}

type Tema = { titulo: string; idea: string; puntos: string[]; pregunta: string; caso: string };

function Temas({ c, guardar }: { c: Contenidos; guardar: Guardar }) {
  const [id, setId] = useState("p1");
  const clave = `tema.${id}`;
  return (
    <>
      <Selector etiqueta="Tema" valor={id} cambiar={setId}
        opciones={(c.preguntas as Pregunta[]).map((p, i) => [p.id, `${i + 1}. ${c[`tema.${p.id}`]?.titulo ?? p.texto}`])} />
      <Bloque key={clave} titulo={(c.preguntas as Pregunta[]).find((p) => p.id === id)!.texto} valor={c[clave] as Tema} guardar={(v) => guardar(clave, v)}>
        {(v, poner) => (
          <>
            <Texto etiqueta="Título" valor={v.titulo} cambiar={(x) => poner({ ...v, titulo: x })} />
            <Texto etiqueta="Idea clave" largo valor={v.idea} cambiar={(x) => poner({ ...v, idea: x })} />
            {v.puntos.map((p, i) => (
              <Texto key={i} etiqueta={`Punto ${i + 1}`} largo valor={p} cambiar={(x) => poner({ ...v, puntos: con(v.puntos, i, x) })} />
            ))}
            <Texto etiqueta="Pregunta para la sala" largo valor={v.pregunta} cambiar={(x) => poner({ ...v, pregunta: x })} />
            <Texto etiqueta="Ejemplo" largo valor={v.caso} cambiar={(x) => poner({ ...v, caso: x })} />
          </>
        )}
      </Bloque>
    </>
  );
}

type Textos = { bienvenida: string; consentimiento: string; recomendar: string; comentario: string; cierre: string };

/** Textos de la encuesta de satisfacción. Los identificadores y la cantidad de roles y aspectos quedan fijos. */
function Satisfaccion({ seccion, c, guardar }: { seccion: string; c: Contenidos; guardar: Guardar }) {
  const aspectos = c.aspectos as { id: string; nombre: string; texto: string }[];
  const roles = c.roles as { id: string; nombre: string; historia: string }[];
  if (seccion === "El bar") {
    const campos: [keyof Textos, string][] = [
      ["bienvenida", "Bienvenida"],
      ["recomendar", "Pregunta de recomendación (0 a 10)"],
      ["comentario", "Pregunta del comentario"],
      ["cierre", "Frase de cierre"],
      ["consentimiento", "Consentimiento"],
    ];
    return (
      <>
        <Bloque titulo="Nombre del negocio ficticio" valor={c.negocio as { nombre: string }} guardar={(v) => guardar("negocio", v)}>
          {(v, poner) => <Texto etiqueta="Nombre" valor={v.nombre} cambiar={(x) => poner({ nombre: x })} />}
        </Bloque>
        <Bloque titulo="Textos del formulario" valor={c.textos as Textos} guardar={(v) => guardar("textos", v)}>
          {(v, poner) => campos.map(([k, etiqueta]) => <Texto key={k} etiqueta={etiqueta} largo valor={v[k]} cambiar={(x) => poner({ ...v, [k]: x })} />)}
        </Bloque>
      </>
    );
  }
  if (seccion === "Roles")
    return (
      <Bloque titulo="Lo que lee cada grupo antes de responder" valor={roles} guardar={(v) => guardar("roles", v)}>
        {(v, poner) =>
          v.map((r, i) => (
            <fieldset key={r.id} className="flex flex-col gap-2">
              <Texto etiqueta={`Rol ${i + 1}`} valor={r.nombre} cambiar={(x) => poner(con(v, i, { ...r, nombre: x }))} />
              <Texto etiqueta="Historia" largo filas={5} valor={r.historia} cambiar={(x) => poner(con(v, i, { ...r, historia: x }))} />
            </fieldset>
          ))
        }
      </Bloque>
    );
  if (seccion === "Preguntas")
    return (
      <Bloque titulo="Aspectos que se puntúan del 1 al 5" valor={aspectos} guardar={(v) => guardar("aspectos", v)}>
        {(v, poner) =>
          v.map((a, i) => (
            <fieldset key={a.id} className="flex flex-col gap-2">
              <Texto etiqueta={`Aspecto ${i + 1}: nombre en pantalla`} valor={a.nombre} cambiar={(x) => poner(con(v, i, { ...a, nombre: x }))} />
              <Texto etiqueta="Pregunta" largo valor={a.texto} cambiar={(x) => poner(con(v, i, { ...a, texto: x }))} />
            </fieldset>
          ))
        }
      </Bloque>
    );
  return (
    <>
      {aspectos.map((a) => (
        <Bloque
          key={a.id}
          titulo={a.nombre}
          valor={c[`accion.${a.id}`] as { idea: string; pregunta: string; acciones: string[] }}
          guardar={(v) => guardar(`accion.${a.id}`, v)}
        >
          {(v, poner) => (
            <>
              <Texto etiqueta="Idea clave" largo valor={v.idea} cambiar={(x) => poner({ ...v, idea: x })} />
              {v.acciones.map((t, i) => (
                <Texto key={i} etiqueta={i ? `Pregunta ${i}` : "Qué se pierde"} largo valor={t} cambiar={(x) => poner({ ...v, acciones: con(v.acciones, i, x) })} />
              ))}
              <Texto etiqueta="Pregunta para la sala" largo valor={v.pregunta} cambiar={(x) => poner({ ...v, pregunta: x })} />
            </>
          )}
        </Bloque>
      ))}
    </>
  );
}

/** Textos y carta de "Qué te deja ganancia". La cantidad de productos queda fija. */
function Decidir({ seccion, c, guardar }: { seccion: string; c: Contenidos; guardar: Guardar }) {
  if (seccion === "El bar") {
    const campos = [
      ["bienvenida", "Bienvenida"],
      ["consigna1", "Consigna de la primera ronda"],
      ["espera", "Mensaje mientras esperan"],
      ["consigna2", "Consigna de la segunda ronda"],
      ["cierre", "Frase de cierre"],
      ["consentimiento", "Consentimiento"],
    ] as const;
    return (
      <>
        <Bloque titulo="Nombre del negocio ficticio" valor={c.negocio as { nombre: string }} guardar={(v) => guardar("negocio", v)}>
          {(v, poner) => <Texto etiqueta="Nombre" valor={v.nombre} cambiar={(x) => poner({ nombre: x })} />}
        </Bloque>
        <Bloque titulo="Textos del formulario" valor={c.textos as Record<string, string>} guardar={(v) => guardar("textos", v)}>
          {(v, poner) => campos.map(([k, etiqueta]) => <Texto key={k} etiqueta={etiqueta} largo valor={v[k]!} cambiar={(x) => poner({ ...v, [k]: x })} />)}
        </Bloque>
      </>
    );
  }
  const productos = c.productos as Producto[];
  const numero = (t: string) => Number(t.replace(/\D/g, "").slice(0, 9));
  return (
    <>
      <p className="text-muted">Lo que se carga en "Dato" lo lee el participante en la segunda ronda. La lectura solo se ve en la sala.</p>
      {productos.map((p, i) => (
        <Bloque
          key={p.id}
          titulo={p.nombre}
          valor={{ ...p, vendidos: String(p.vendidos), ganancia: String(p.ganancia), ...(c[`lectura.${p.id}`] as { lectura: string; pregunta: string }) }}
          guardar={async (v) => {
            const { lectura, pregunta, ...resto } = v;
            const producto = {
              ...resto,
              vendidos: numero(resto.vendidos),
              ganancia: numero(resto.ganancia),
              arrastra: numero(String(resto.arrastra ?? "")),
            };
            return (await guardar("productos", con(productos, i, producto))) && guardar(`lectura.${p.id}`, { lectura, pregunta });
          }}
        >
          {(v, poner) => (
            <>
              <Texto etiqueta="Nombre" valor={v.nombre} cambiar={(x) => poner({ ...v, nombre: x })} />
              <Texto etiqueta="Vendidos en el mes" valor={v.vendidos} cambiar={(x) => poner({ ...v, vendidos: x.replace(/\D/g, "") })} />
              <Texto etiqueta="Ganancia por unidad, en pesos" valor={v.ganancia} cambiar={(x) => poner({ ...v, ganancia: x.replace(/\D/g, "") })} />
              <Texto
                etiqueta="Ganancia que arrastra en adicionales, en pesos (opcional)"
                valor={String(v.arrastra || "")}
                cambiar={(x) => poner({ ...v, arrastra: numero(x) })}
              />
              <Texto etiqueta="Dato" largo valor={v.dato} cambiar={(x) => poner({ ...v, dato: x })} />
              <Texto etiqueta="Lo que mostraban los datos" largo valor={v.lectura} cambiar={(x) => poner({ ...v, lectura: x })} />
              <Texto etiqueta="Pregunta para la sala" largo valor={v.pregunta} cambiar={(x) => poner({ ...v, pregunta: x })} />
            </>
          )}
        </Bloque>
      ))}
    </>
  );
}

const LECTURAS: Record<string, string> = {
  sala: "Participación",
  perfil: "Quiénes participaron",
  niveles: "Niveles",
  frentes: "Los cuatro frentes",
  practicas: "Prácticas instaladas",
  mapa: "Qué tiene resuelto cada rubro",
  busqueda: "¿Los encuentran?",
  costos: "Lo que cuesta",
  quienes: "Tamaño y localidad",
  dispersion: "Índice y costo",
  comparacion: "Comparación",
  indice: "Índice del negocio propio",
  situacion: "Práctica por práctica",
  previo: "Quienes ya habían hecho el diagnóstico",
  digital: "Cómo están en lo digital",
  rubro_plan: "Rubro por rubro",
  plan: "Plan de trabajo",
  recorrido: "Recorrido en la localidad",
};

const DIAG = ["diagnostico"];
const OTROS = ["satisfaccion", "decidir"];
/** Secciones y frases que no salen en los tres tipos. */
const SOLO: Record<string, string[]> = {
  niveles: DIAG, frentes: DIAG, practicas: DIAG, busqueda: DIAG, costos: DIAG, quienes: DIAG, dispersion: DIAG, comparacion: DIAG, anexo: DIAG,
  costo_titulo: DIAG, costo_texto: DIAG, escenarios: DIAG, estimacion: DIAG,
  indice: OTROS, situacion: OTROS, digital: OTROS, nivel_bajo: OTROS, nivel_medio: OTROS, nivel_alto: OTROS,
};

/** Grupos de textos del reporte, además del encabezado y las lecturas. */
const GRUPOS: [string, string][] = [
  ["nombres", "Nombre de cada práctica"],
  ["significa", "Qué implica que falte"],
  ["cortas", "Qué conviene lograr, en pocas palabras (plan por rubro)"],
  ["acciones", "Acciones del plan de trabajo"],
  ["rubros", "Propuesta para cada rubro"],
];

type MarcaReporte = {
  etiqueta: string;
  titulo1: string;
  titulo2: string;
  jornada: string;
  lecturas: Record<string, string>;
} & Record<string, any>;

/** Un título o una frase sin texto no se guarda: así vuelve el inicial. */
function sinVacios(marca: MarcaReporte): MarcaReporte {
  const nueva = { ...marca };
  for (const grupo of ["etiquetas", "titulos", "frases"])
    if (nueva[grupo])
      nueva[grupo] = Object.fromEntries(Object.entries(nueva[grupo] as Record<string, string>).filter(([, t]) => t.trim()));
  return nueva;
}

/** Textos del reporte en PDF. */
function EditorReporte({ actividad, c, guardar }: { actividad: string; c: Contenidos; guardar: Guardar }) {
  const marca = c.reporte as MarcaReporte;
  const rotulo = (clave: string) => {
    if (clave === "_resto") return "Otros rubros (grupos chicos)";
    const rubro = (c.rubros as Opcion[] | undefined)?.find((o) => o.valor === clave)?.nombre;
    return rubro ?? marca.nombres?.[clave] ?? clave;
  };
  return (
    <Bloque titulo="Reporte para el municipio" valor={marca} guardar={(v) => guardar("reporte", v)} preparar={sinVacios}>
      {(v, poner) => (
        <>
          <Texto etiqueta="Etiqueta del encabezado" valor={v.etiqueta} cambiar={(x) => poner({ ...v, etiqueta: x })} />
          <Texto etiqueta="Título, línea 1" valor={v.titulo1} cambiar={(x) => poner({ ...v, titulo1: x })} />
          <Texto etiqueta="Título, línea 2" valor={v.titulo2} cambiar={(x) => poner({ ...v, titulo2: x })} />
          <Texto etiqueta="Qué se trabajó en la jornada" largo filas={4} valor={v.jornada} cambiar={(x) => poner({ ...v, jornada: x })} />
          <p className="text-sm text-muted">
            Entre llaves van datos de la sala, como en el guion: {actividad === "diagnostico" ? "{indice}, {frente}, {costo}, {finalizacion}" : "{indice_propio}, {practica_menos}, {finalizacion}"}.
          </p>
          {Object.entries(v.lecturas).map(([clave, texto]) => (
            <Texto
              key={clave}
              etiqueta={`Lectura: ${LECTURAS[clave] ?? clave}`}
              largo
              filas={3}
              valor={texto}
              cambiar={(x) => poner({ ...v, lecturas: { ...v.lecturas, [clave]: x } })}
            />
          ))}
          <fieldset className="flex flex-col gap-3">
            <legend className="mt-4 font-bold">Títulos de las secciones</legend>
            <p className="text-sm text-muted">Un campo vacío vuelve al texto inicial.</p>
            {Object.entries(SECCIONES_REPORTE)
              .filter(([id]) => !SOLO[id] || SOLO[id].includes(actividad))
              .map(([id, [etiqueta, titulo]]) => (
                <div key={id} className="grid gap-2 sm:grid-cols-[1fr_2fr]">
                  <Texto etiqueta="Etiqueta" valor={v.etiquetas?.[id] ?? etiqueta} cambiar={(x) => poner({ ...v, etiquetas: { ...v.etiquetas, [id]: x } })} />
                  <Texto etiqueta="Título" valor={v.titulos?.[id] ?? titulo} cambiar={(x) => poner({ ...v, titulos: { ...v.titulos, [id]: x } })} />
                </div>
              ))}
          </fieldset>
          <fieldset className="flex flex-col gap-3">
            <legend className="mt-4 font-bold">Frases del reporte</legend>
            <p className="text-sm text-muted">Un campo vacío vuelve al texto inicial.</p>
            {Object.entries(FRASES_REPORTE)
              .filter(([id]) => !SOLO[id] || SOLO[id].includes(actividad))
              .map(([id, [rotuloFrase, inicial]]) => (
                <Texto key={id} etiqueta={rotuloFrase} largo valor={v.frases?.[id] ?? inicial} cambiar={(x) => poner({ ...v, frases: { ...v.frases, [id]: x } })} />
              ))}
          </fieldset>
          {GRUPOS.filter(([grupo]) => v[grupo]).map(([grupo, titulo]) => (
            <fieldset key={grupo} className="flex flex-col gap-3">
              <legend className="mt-4 font-bold">{titulo}</legend>
              {/* jsonb no conserva el orden: p1, p2… p12 se ordenan como números. */}
              {Object.keys(v[grupo])
                .sort((a, b) => a.localeCompare(b, "es", { numeric: true }))
                .map((clave) => (
                  <Texto
                    key={clave}
                    etiqueta={rotulo(clave)}
                    largo={grupo !== "nombres"}
                    valor={v[grupo][clave]}
                    cambiar={(x) => poner({ ...v, [grupo]: { ...v[grupo], [clave]: x } })}
                  />
                ))}
            </fieldset>
          ))}
        </>
      )}
    </Bloque>
  );
}

/** Las tres preguntas sobre el negocio propio. Se editan los textos, no la cantidad. */
function EditorPropio({ c, guardar }: { c: Contenidos; guardar: Guardar }) {
  return (
    <Bloque
      titulo="Preguntas sobre el negocio propio"
      valor={c.propio as { titulo: string; preguntas: { id: string; texto: string; corto: string }[] }}
      guardar={(v) => guardar("propio", v)}
    >
      {(v, poner) => (
        <>
          <Texto etiqueta="Título de la pantalla" valor={v.titulo} cambiar={(x) => poner({ ...v, titulo: x })} />
          {v.preguntas.map((p, i) => (
            <fieldset key={p.id} className="flex flex-col gap-2">
              <Texto etiqueta={`Pregunta ${i + 1}`} largo valor={p.texto} cambiar={(x) => poner({ ...v, preguntas: con(v.preguntas, i, { ...p, texto: x }) })} />
              <Texto etiqueta="En pocas palabras (para seguimiento)" valor={p.corto} cambiar={(x) => poner({ ...v, preguntas: con(v.preguntas, i, { ...p, corto: x }) })} />
            </fieldset>
          ))}
        </>
      )}
    </Bloque>
  );
}

/** Cada bloque se guarda por separado. Un renglón de "Decir" o "Hacer" es un ítem. */
function EditorGuion({ c, guardar }: { c: Contenidos; guardar: Guardar }) {
  const bloques = (c.guion ?? []) as Guionado[];
  const minutos = bloques.reduce((s, b) => s + b.minutos, 0);
  return (
    <>
      <p className="text-muted">
        Duración total: {minutos} minutos, con el break. Entre llaves van datos en vivo de la sala, como {"{respuestas}"}.
      </p>
      {bloques.map((b, i) => (
        <Bloque
          key={b.id}
          titulo={`${i + 1}. ${b.titulo}`}
          valor={{ titulo: b.titulo, quien: b.quien, minutos: String(b.minutos), decir: b.decir.join("\n"), hacer: b.hacer.join("\n") }}
          guardar={(v) => {
            const renglones = (t: string) => t.split("\n").map((x) => x.trim()).filter(Boolean);
            const nuevo = { ...b, titulo: v.titulo, quien: v.quien, minutos: Math.max(0, Math.round(Number(v.minutos)) || 0), decir: renglones(v.decir), hacer: renglones(v.hacer) };
            return guardar("guion", con(bloques, i, nuevo));
          }}
        >
          {(v, poner) => (
            <>
              <Texto etiqueta="Título" valor={v.titulo} cambiar={(x) => poner({ ...v, titulo: x })} />
              <Texto etiqueta="Quién" valor={v.quien} cambiar={(x) => poner({ ...v, quien: x })} />
              <Texto etiqueta="Minutos" valor={v.minutos} cambiar={(x) => poner({ ...v, minutos: x.replace(/\D/g, "") })} />
              <Texto etiqueta="Decir (un renglón por frase)" largo filas={8} valor={v.decir} cambiar={(x) => poner({ ...v, decir: x })} />
              <Texto etiqueta="Hacer (un renglón por tarea)" largo filas={5} valor={v.hacer} cambiar={(x) => poner({ ...v, hacer: x })} />
            </>
          )}
        </Bloque>
      ))}
    </>
  );
}

// ---------- piezas ----------

const con = <T,>(lista: T[], i: number, valor: T): T[] => lista.map((x, j) => (j === i ? valor : x));

/** Recorta espacios y avisa si quedó algún texto vacío. */
function limpiar(valor: unknown): { valor: any; vacio: boolean } {
  if (typeof valor === "string") return { valor: valor.trim(), vacio: !valor.trim() };
  if (valor === null || typeof valor !== "object") return { valor, vacio: false };
  let vacio = false;
  const partes = Object.entries(valor).map(([k, v]) => {
    const r = limpiar(v);
    vacio ||= r.vacio;
    return [k, r.valor] as const;
  });
  return { valor: Array.isArray(valor) ? partes.map(([, v]) => v) : Object.fromEntries(partes), vacio };
}

function Bloque<T>({
  titulo,
  valor,
  guardar,
  opcional = false,
  preparar,
  children,
}: {
  titulo: string;
  valor: T;
  guardar: (v: T) => Promise<boolean>;
  opcional?: boolean;
  /** Ajusta el borrador antes de revisarlo y guardarlo. */
  preparar?: (v: T) => T;
  children: (v: T, poner: (v: T) => void) => ReactNode;
}) {
  const [borrador, setBorrador] = useState(valor);
  const [aviso, setAviso] = useState("");
  const cambiado = JSON.stringify(borrador) !== JSON.stringify(valor);

  const enviar = async () => {
    const limpio = limpiar(preparar ? preparar(borrador) : borrador);
    if (limpio.vacio && !opcional) return setAviso("Hay un campo vacío.");
    setAviso("Guardando…");
    const ok = await guardar(limpio.valor);
    if (ok) setBorrador(limpio.valor);
    setAviso(ok ? "Guardado." : "No se pudo guardar.");
  };

  return (
    <section className="dashed-t flex flex-col gap-4 pt-4">
      <h2 className="text-xl font-extrabold">{titulo}</h2>
      {children(borrador, (v) => {
        setBorrador(v);
        setAviso("");
      })}
      <div className="flex items-center gap-3">
        <button className="btn-solid" onClick={enviar} disabled={!cambiado}>
          Guardar
        </button>
        <span role="status" className="text-sm">
          {aviso || (cambiado ? "Cambios sin guardar" : "")}
        </span>
      </div>
    </section>
  );
}

function Texto({ etiqueta, valor, cambiar, largo = false, filas = 2 }: { etiqueta: string; valor: string; cambiar: (v: string) => void; largo?: boolean; filas?: number }) {
  return (
    <label className="field-label">
      {etiqueta}
      {largo ? (
        <textarea className="field-input !border !border-dashed !px-3" rows={filas} value={valor} onChange={(e) => cambiar(e.target.value)} />
      ) : (
        <input className="field-input" value={valor} onChange={(e) => cambiar(e.target.value)} />
      )}
    </label>
  );
}

function Selector({ etiqueta, valor, cambiar, opciones }: { etiqueta: string; valor: string; cambiar: (v: string) => void; opciones: [string, string][] }) {
  return (
    <label className="field-label">
      {etiqueta}
      <select className="field-input" value={valor} onChange={(e) => cambiar(e.target.value)}>
        {opciones.map(([v, n]) => (
          <option key={v} value={v}>
            {n}
          </option>
        ))}
      </select>
    </label>
  );
}
