// Editor de los textos del diagnóstico. Se editan textos: la cantidad de preguntas y sus frentes quedan fijas
// para que los datos viejos sigan siendo comparables.
import { useCallback, useEffect, useState, type ReactNode } from "react";

import { FRENTES, nombreDe, ordenar, type Frente, type Pregunta } from "../../actividades/diagnostico/estadisticas";
import { leerContenidos, supabase, type Opcion } from "./supabase";

const ACTIVIDAD = "diagnostico";
const SECCIONES = ["Preguntas", "Niveles", "Resultados", "Casos", "Guía del curso", "Generales"] as const;

type Contenidos = Record<string, any>;
type Guardar = (clave: string, valor: unknown) => Promise<boolean>;

export function Contenidos() {
  const [contenidos, setContenidos] = useState<Contenidos>();
  const [seccion, setSeccion] = useState<(typeof SECCIONES)[number]>("Preguntas");
  const [error, setError] = useState("");

  useEffect(() => {
    leerContenidos(ACTIVIDAD).then(setContenidos, () => setError("No se pudieron cargar los textos."));
  }, []);

  /** valor undefined: borra la clave. */
  const guardar = useCallback<Guardar>(async (clave, valor) => {
    const { error } =
      valor === undefined
        ? await supabase.from("contenidos").delete().eq("actividad", ACTIVIDAD).eq("clave", clave)
        : await supabase
            .from("contenidos")
            .upsert({ actividad: ACTIVIDAD, clave, valor, updated_at: new Date().toISOString() });
    if (error) return false;
    setContenidos((c) => {
      const nuevo = { ...c };
      if (valor === undefined) delete nuevo[clave];
      else nuevo[clave] = valor;
      return nuevo;
    });
    return true;
  }, []);

  return (
    <>
      <h1 className="display text-4xl">Contenidos</h1>
      <p className="mt-2 text-muted">Los cambios se ven enseguida: también en los informes ya generados.</p>
      <nav className="mt-4 flex flex-wrap gap-2">
        {SECCIONES.map((s) => (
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
      {contenidos && (
        <div className="mt-6 flex max-w-3xl flex-col gap-8">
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

function Preguntas({ c, guardar }: { c: Contenidos; guardar: Guardar }) {
  return (
    <>
      <Bloque titulo="Test" valor={c.preguntas as Pregunta[]} guardar={(v) => guardar("preguntas", v)}>
        {(v, poner) =>
          v.map((p, i) => (
            <Texto
              key={p.id}
              etiqueta={`${i + 1}. ${c.frentes[p.frente]}`}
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
  children,
}: {
  titulo: string;
  valor: T;
  guardar: (v: T) => Promise<boolean>;
  opcional?: boolean;
  children: (v: T, poner: (v: T) => void) => ReactNode;
}) {
  const [borrador, setBorrador] = useState(valor);
  const [aviso, setAviso] = useState("");
  const cambiado = JSON.stringify(borrador) !== JSON.stringify(valor);

  const enviar = async () => {
    const limpio = limpiar(borrador);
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
