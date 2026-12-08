import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";

import { guardar, leer, uuid } from "../../core/almacen";
import { ErrorApi, rpc } from "../../core/api";
import { Bauhaus, palettes } from "../../core/marca/bauhaus";
import { Barra, Campo, MensajeError } from "../../core/marca/campos";
import { Aviso, Cargando, MasInformacion, Pagina } from "../../core/marca/Pagina";
import type { Evento } from "../registro";
import { BUSQUEDA_VACIA, busquedaCompleta, PasoBusqueda, type Busqueda, type TextosBusqueda } from "./PasoBusqueda";

type Opcion = { valor: string; nombre: string };
type Contenido = {
  textos: { bienvenida: string; consentimiento: string };
  opciones: { valor: number; nombre: string }[];
  preguntas: { id: string; frente: string; texto: string }[];
  calculadora: { id: string; texto: string; ayuda: string; maximo: number; pesos?: boolean }[];
  rubros: Opcion[];
  empleados: Opcion[];
  localidades: string[];
  busqueda: TextosBusqueda;
};

type Participante = {
  nombre: string;
  negocio: string;
  rubro: string;
  empleados: string;
  localidad: string;
  whatsapp: string;
  email: string;
  consentimiento: boolean;
};

type Borrador = {
  envioId: string;
  /** 0 bienvenida, 1 datos, 2 búsqueda en Google, 3..n+2 preguntas, n+3 calculadora */
  paso: number;
  participante: Participante;
  respuestas: Record<string, number>;
  calculadora: Record<string, string>;
  /** Un borrador guardado antes de esta actividad no la tiene. */
  busqueda?: Busqueda;
};

type Errores = Record<string, string>;

const borradorNuevo = (): Borrador => ({
  envioId: uuid(),
  paso: 0,
  participante: {
    nombre: "",
    negocio: "",
    rubro: "",
    empleados: "",
    localidad: "",
    whatsapp: "",
    email: "",
    consentimiento: false,
  },
  respuestas: {},
  calculadora: {},
});

export default function Formulario({ evento }: { evento: Evento }) {
  const clave = `tacuara:${evento.slug}`;
  const navegar = useNavigate();
  const [contenido, setContenido] = useState<Contenido>();
  const [sinContenido, setSinContenido] = useState(false);
  const [borrador, setBorrador] = useState<Borrador>(() => leer<Borrador>(clave) ?? borradorNuevo());
  const [errores, setErrores] = useState<Errores>({});
  const [enviando, setEnviando] = useState<"" | "enviando" | "reintentando">("");
  const [guardando, setGuardando] = useState(false);
  const montado = useRef(true);
  const avanzando = useRef(false);

  const cargar = useCallback(() => {
    setSinContenido(false);
    rpc<Contenido>("contenido_publico", { p_actividad: "diagnostico" }).then(setContenido, () =>
      setSinContenido(true),
    );
  }, []);
  useEffect(cargar, [cargar]);
  useEffect(() => {
    montado.current = true;
    return () => {
      montado.current = false;
    };
  }, []);
  useEffect(() => {
    if (borrador.paso > 0) guardar(clave, borrador);
  }, [clave, borrador]);
  // Con llaves: scrollTo devuelve una promesa en navegadores nuevos y React la tomaría como limpieza.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [borrador.paso]);

  const ir = (paso: number) => {
    setErrores({});
    setBorrador((b) => ({ ...b, paso }));
  };

  if (sinContenido)
    return (
      <Aviso titulo="Sin conexión" texto="Lo que ya completaste está guardado.">
        <button className="btn-solid" onClick={cargar}>
          Reintentar
        </button>
      </Aviso>
    );
  if (!contenido) return <Cargando />;

  // p1 ("aparece en Google") no se pregunta: el servidor la calcula con la búsqueda.
  const preguntas = contenido.preguntas.filter((q) => q.id !== "p1");
  const pasoCalculadora = preguntas.length + 3;
  const paso = Math.min(borrador.paso, pasoCalculadora);
  const token = leer<string>(`${clave}:informe`);
  const verInforme = token && (
    <Link to={`/r/${token}`} className="btn-dashed">
      Ver mi último informe
    </Link>
  );

  if (!evento.abierto)
    return (
      <Aviso titulo="Evento cerrado" texto={`"${evento.nombre}" ya no recibe respuestas.`}>
        {verInforme}
      </Aviso>
    );

  if (paso === 0)
    return (
      <Pagina etiqueta="Capacitación">
        <div className="flex flex-1 flex-col justify-center gap-6 px-5 py-8">
          <Bauhaus kind="diagnose" palette={palettes.onPaper} className="w-36" />
          <p className="mono-label text-ink/70">{evento.nombre}</p>
          <h1 className="display text-[clamp(2.2rem,12.5vw,3.6rem)]">
            ¿Qué tan digital es <span className="text-impact">tu negocio?</span>
          </h1>
          <p className="text-xl leading-snug font-extrabold">Si te encuentran, cómo cobrás y cuánto perdés haciendo todo a mano.</p>
          <p className="text-lg leading-snug">{contenido.textos.bienvenida}</p>
          <p className="mono-label">
            6 minutos · {preguntas.length + contenido.calculadora.length} preguntas
          </p>
        </div>
        <Barra>
          {verInforme}
          <button className="btn-solid w-full" onClick={() => ir(1)}>
            Empezar
          </button>
        </Barra>
      </Pagina>
    );

  // ---------- Datos ----------
  if (paso === 1) {
    const p = borrador.participante;
    const cambiar = (campo: keyof Participante, valor: string | boolean) => {
      setErrores((e) => ({ ...e, [campo]: "" }));
      setBorrador((b) => ({ ...b, participante: { ...b.participante, [campo]: valor } }));
    };

    const seguir = async (e: FormEvent) => {
      e.preventDefault();
      const faltan: Errores = {};
      for (const campo of ["nombre", "negocio", "rubro", "empleados", "localidad", "whatsapp"] as const) {
        if (!p[campo].trim()) faltan[campo] = "Completá este campo.";
      }
      const digitos = p.whatsapp.replace(/\D/g, "").length;
      if (!faltan.whatsapp && (digitos < 10 || digitos > 15))
        faltan.whatsapp = "Poné el número con la característica. Ej.: 376 4123456";
      if (p.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(p.email.trim())) faltan.email = "Revisá el email.";
      if (!p.consentimiento) faltan.consentimiento = "Necesitamos tu consentimiento para continuar.";
      if (Object.keys(faltan).length) {
        setErrores(faltan);
        document.getElementById(Object.keys(faltan)[0]!)?.focus();
        return;
      }
      // El contacto se guarda ya, aunque después no se termine. Sin señal no se frena a nadie.
      setGuardando(true);
      try {
        await rpc("guardar_contacto", { p_slug: evento.slug, p_envio_id: borrador.envioId, p_participante: p }, 5000);
      } catch (error) {
        if (error instanceof ErrorApi && error.campo) {
          setGuardando(false);
          setErrores({ [error.campo]: error.message });
          document.getElementById(error.campo)?.focus();
          return;
        }
      }
      if (!montado.current) return;
      setGuardando(false);
      ir(2);
    };

    const texto = (campo: Exclude<keyof Participante, "consentimiento">, etiqueta: string, extra: object) => (
      <Campo etiqueta={etiqueta} id={campo} error={errores[campo]}>
        <input
          id={campo}
          className="field-input"
          value={p[campo]}
          onChange={(e) => cambiar(campo, e.target.value)}
          aria-invalid={!!errores[campo]}
          enterKeyHint="next"
          {...extra}
        />
      </Campo>
    );
    const lista = (campo: "rubro" | "empleados", etiqueta: string, opciones: Opcion[]) => (
      <Campo etiqueta={etiqueta} id={campo} error={errores[campo]}>
        <select
          id={campo}
          className="field-input"
          value={p[campo]}
          onChange={(e) => cambiar(campo, e.target.value)}
          aria-invalid={!!errores[campo]}
        >
          <option value="">Elegí una opción</option>
          {opciones.map((o) => (
            <option key={o.valor} value={o.valor}>
              {o.nombre}
            </option>
          ))}
        </select>
      </Campo>
    );

    return (
      <Pagina etiqueta="Tus datos">
        <form className="flex flex-1 flex-col" onSubmit={seguir} noValidate>
          <div className="flex flex-1 flex-col gap-5 px-5 py-6">
            <h1 className="display text-3xl">Contanos de tu negocio</h1>
            {texto("nombre", "Nombre y apellido", { autoComplete: "name", maxLength: 80 })}
            {texto("negocio", "Nombre del negocio", { autoComplete: "organization", maxLength: 80 })}
            {lista("rubro", "Rubro", contenido.rubros)}
            {lista("empleados", "Cuántas personas trabajan", contenido.empleados)}
            {texto("localidad", "Localidad", { list: "localidades", maxLength: 60 })}
            <datalist id="localidades">
              {contenido.localidades.map((l) => (
                <option key={l} value={l} />
              ))}
            </datalist>
            {texto("whatsapp", "WhatsApp", {
              type: "tel",
              autoComplete: "tel",
              placeholder: "376 4123456",
              maxLength: 25,
            })}
            {texto("email", "Email (opcional)", {
              type: "email",
              autoComplete: "email",
              maxLength: 120,
              enterKeyHint: "done",
            })}
            <div>
              <label className="flex min-h-12 items-start gap-3 text-[0.95rem] leading-snug">
                <input
                  id="consentimiento"
                  type="checkbox"
                  className="mt-0.5 size-6 shrink-0 accent-(--color-accent)"
                  checked={p.consentimiento}
                  onChange={(e) => cambiar("consentimiento", e.target.checked)}
                />
                {contenido.textos.consentimiento}
              </label>
              <MensajeError texto={errores.consentimiento} />
              <MasInformacion />
            </div>
          </div>
          <Barra>
            <button className="btn-solid w-full" disabled={guardando}>
              {guardando ? "Guardando…" : "Siguiente"}
            </button>
          </Barra>
        </form>
      </Pagina>
    );
  }

  const busqueda = borrador.busqueda ?? BUSQUEDA_VACIA;
  if (paso === 2)
    return (
      <PasoBusqueda
        textos={contenido.busqueda}
        localidad={borrador.participante.localidad}
        valor={busqueda}
        cambiar={(v) => setBorrador((b) => ({ ...b, busqueda: v }))}
        volver={() => ir(1)}
        seguir={() => ir(3)}
      />
    );

  // ---------- Test: una pregunta por pantalla ----------
  if (paso < pasoCalculadora) {
    const numero = paso - 2;
    const pregunta = preguntas[numero - 1]!;
    const elegir = (valor: number) => {
      if (avanzando.current) return;
      avanzando.current = true;
      setBorrador((b) => ({ ...b, respuestas: { ...b.respuestas, [pregunta.id]: valor } }));
      setTimeout(() => {
        avanzando.current = false;
        ir(paso + 1);
      }, 180);
    };
    return (
      <Pagina etiqueta={`Pregunta ${numero} de ${preguntas.length}`}>
        <Progreso valor={numero} total={preguntas.length} />
        <div key={pregunta.id} className="aparecer flex flex-1 flex-col justify-between gap-8 px-5 py-8">
          <h1 id="pregunta" className="text-[clamp(1.6rem,8vw,2.25rem)] font-extrabold leading-tight tracking-tight">
            {pregunta.texto}
          </h1>
          <div className="flex flex-col gap-3" role="group" aria-labelledby="pregunta">
            {contenido.opciones.map((o) => {
              const marcada = borrador.respuestas[pregunta.id] === o.valor;
              return (
                <button
                  key={o.valor}
                  aria-pressed={marcada}
                  onClick={() => elegir(o.valor)}
                  className={`min-h-16 border px-5 text-left text-lg font-bold ${
                    marcada ? "border-ink bg-accent" : "border-dashed border-ink/60 bg-background active:bg-warm"
                  }`}
                >
                  {o.nombre}
                </button>
              );
            })}
          </div>
        </div>
        <Barra>
          <button className="btn-dashed w-full" onClick={() => ir(paso - 1)}>
            Volver
          </button>
        </Barra>
      </Pagina>
    );
  }

  // ---------- Calculadora y envío ----------
  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    const faltan: Errores = {};
    const numeros: Record<string, number> = {};
    for (const campo of contenido.calculadora) {
      const crudo = borrador.calculadora[campo.id] ?? "";
      const valor = Number(crudo);
      if (!crudo) faltan[campo.id] = "Escribí un número (puede ser 0).";
      else if (valor > campo.maximo) faltan[campo.id] = `Como máximo ${campo.maximo.toLocaleString("es-AR")}.`;
      numeros[campo.id] = valor;
    }
    if (Object.keys(faltan).length) {
      setErrores(faltan);
      document.getElementById(Object.keys(faltan)[0]!)?.focus();
      return;
    }
    if (!busquedaCompleta(busqueda)) return ir(2);
    const sinResponder = preguntas.findIndex((q) => borrador.respuestas[q.id] === undefined);
    if (sinResponder >= 0) return ir(sinResponder + 3);

    setErrores({});
    setEnviando("enviando");
    for (let intento = 1; montado.current; intento++) {
      try {
        // Mismo envioId en cada reintento: si ya se había guardado, vuelve el mismo informe.
        const nuevo = await rpc<string>("enviar_respuesta", {
          p_slug: evento.slug,
          p_envio_id: borrador.envioId,
          p_datos: {
            participante: borrador.participante,
            respuestas: borrador.respuestas,
            calculadora: numeros,
            busqueda,
          },
        });
        guardar(`${clave}:informe`, nuevo);
        guardar(clave, null);
        navegar(`/r/${nuevo}`, { replace: true });
        return;
      } catch (error) {
        const api = error instanceof ErrorApi ? error : new ErrorApi("Algo salió mal. Probá de nuevo.");
        if (!api.reintentable) {
          setEnviando("");
          if (api.campo in borrador.participante) {
            setBorrador((b) => ({ ...b, paso: 1 }));
          }
          setErrores({ [api.campo || "general"]: api.message });
          return;
        }
        setEnviando("reintentando");
        await new Promise((listo) => setTimeout(listo, Math.min(intento * 2000, 10000)));
      }
    }
  };

  return (
    <Pagina etiqueta="Último paso">
      <form className="flex flex-1 flex-col" onSubmit={enviar} noValidate>
        <div className="flex flex-1 flex-col gap-7 px-5 py-6">
          <div>
            <h1 className="display text-3xl">Hagamos cuentas</h1>
            <p className="mt-2 text-muted">Con un número aproximado alcanza.</p>
          </div>
          {contenido.calculadora.map((campo, i) => (
            <div key={campo.id}>
              <label htmlFor={campo.id} className="block text-lg font-bold leading-snug">
                {campo.texto}
              </label>
              <div className="flex items-center gap-2">
                {campo.pesos && <span className="text-lg font-bold">$</span>}
                <input
                  id={campo.id}
                  className="field-input"
                  inputMode="numeric"
                  autoComplete="off"
                  enterKeyHint={i === contenido.calculadora.length - 1 ? "done" : "next"}
                  aria-invalid={!!errores[campo.id]}
                  aria-describedby={`${campo.id}-ayuda`}
                  value={borrador.calculadora[campo.id] ?? ""}
                  onChange={(e) => {
                    const limpio = e.target.value.replace(/\D/g, "").slice(0, 9);
                    setErrores((x) => ({ ...x, [campo.id]: "" }));
                    setBorrador((b) => ({ ...b, calculadora: { ...b.calculadora, [campo.id]: limpio } }));
                  }}
                />
              </div>
              <p id={`${campo.id}-ayuda`} className="mt-1 text-sm text-muted">
                {campo.ayuda}
              </p>
              <MensajeError texto={errores[campo.id]} />
            </div>
          ))}
        </div>
        <Barra>
          <MensajeError texto={errores.general} />
          {enviando === "reintentando" && (
            <p className="mono-label text-center" role="status">
              Sin conexión, reintentando… No cierres esta pantalla.
            </p>
          )}
          <div className="flex gap-3">
            <button type="button" className="btn-dashed" onClick={() => ir(paso - 1)} disabled={!!enviando}>
              Volver
            </button>
            <button className="btn-solid flex-1" disabled={!!enviando}>
              {enviando ? "Enviando…" : "Ver mi resultado"}
            </button>
          </div>
        </Barra>
      </form>
    </Pagina>
  );
}

function Progreso({ valor, total }: { valor: number; total: number }) {
  return (
    <div className="h-2 bg-warm" role="progressbar" aria-valuenow={valor} aria-valuemin={0} aria-valuemax={total} aria-label="Avance del test">
      <div className="h-full bg-accent transition-[width] duration-300" style={{ width: `${(valor / total) * 100}%` }} />
    </div>
  );
}
