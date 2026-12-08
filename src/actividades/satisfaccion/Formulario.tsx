// La sala responde como cliente de un negocio ficticio, con el rol que le asigna el servidor.
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router";

import { guardar, leer, uuid } from "../../core/almacen";
import { ErrorApi, rpc } from "../../core/api";
import { Bauhaus, palettes } from "../../core/marca/bauhaus";
import { Barra, Campo, CampoRubro, MensajeError } from "../../core/marca/campos";
import { Aviso, Cargando, MasInformacion, Pagina } from "../../core/marca/Pagina";
import type { Nivel, Propio } from "../decidir/estadisticas";
import { PasoPropio } from "../decidir/PasoPropio";
import type { Evento } from "../registro";

type Contenido = {
  negocio: { nombre: string };
  textos: { bienvenida: string; consentimiento: string; recomendar: string; comentario: string };
  roles: { id: string; nombre: string; historia: string }[];
  aspectos: { id: string; nombre: string; texto: string }[];
  rubros: { valor: string; nombre: string }[];
  propio: Propio;
};

type Participante = { nombre: string; negocio: string; rubro?: string; whatsapp: string; email: string; consentimiento: boolean };

type Borrador = {
  envioId: string;
  paso: "bienvenida" | "datos" | "encuesta" | "propio";
  participante: Participante;
  rol?: string;
  notas: Record<string, number>;
  recomienda?: number;
  comentario: string;
  propio?: Record<string, Nivel>;
};

const borradorNuevo = (): Borrador => ({
  envioId: uuid(),
  paso: "bienvenida",
  participante: { nombre: "", negocio: "", whatsapp: "", email: "", consentimiento: false },
  notas: {},
  comentario: "",
});

export default function Formulario({ evento }: { evento: Evento }) {
  const clave = `tacuara:${evento.slug}`;
  const navegar = useNavigate();
  const [contenido, setContenido] = useState<Contenido>();
  const [sinContenido, setSinContenido] = useState(false);
  const [borrador, setBorrador] = useState<Borrador>(() => leer<Borrador>(clave) ?? borradorNuevo());
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [enviando, setEnviando] = useState<"" | "enviando" | "reintentando">("");
  const montado = useRef(true);

  const cargar = useCallback(() => {
    setSinContenido(false);
    rpc<Contenido>("contenido_publico", { p_actividad: "satisfaccion" }).then(setContenido, () => setSinContenido(true));
  }, []);
  useEffect(cargar, [cargar]);
  useEffect(() => {
    montado.current = true;
    document.title = "Encuesta · Tacuara";
    return () => {
      montado.current = false;
    };
  }, []);
  useEffect(() => {
    if (borrador.paso !== "bienvenida") guardar(clave, borrador);
  }, [clave, borrador]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [borrador.paso]);

  if (sinContenido)
    return (
      <Aviso titulo="Sin conexión" texto="Lo que ya completaste está guardado.">
        <button className="btn-solid" onClick={cargar}>
          Reintentar
        </button>
      </Aviso>
    );
  if (!contenido) return <Cargando />;
  if (!evento.abierto) return <Aviso titulo="Evento cerrado" texto={`"${evento.nombre}" ya no recibe respuestas.`} />;

  const rol = contenido.roles.find((r) => r.id === borrador.rol);
  const paso = (borrador.paso === "encuesta" || borrador.paso === "propio") && !rol ? "datos" : borrador.paso;

  if (paso === "bienvenida")
    return (
      <Pagina etiqueta="Hoy sos cliente">
        <div className="flex flex-1 flex-col justify-center gap-6 px-5 py-8">
          <Bauhaus kind="listen" palette={palettes.onPaper} className="w-36" />
          <p className="mono-label text-ink/70">{evento.nombre}</p>
          <p className="text-xl leading-tight font-extrabold">
            Qué piensan tus clientes
            <span className="mt-1 block text-base font-normal">Por qué alguien deja de volver sin quejarse.</span>
          </p>
          <h1 className="display text-[clamp(2.2rem,12.5vw,3.6rem)]">
            Hoy sos cliente de <span className="text-impact">{contenido.negocio.nombre}</span>
          </h1>
          <p className="text-lg leading-snug">{contenido.textos.bienvenida}</p>
        </div>
        <Barra>
          <button className="btn-solid w-full" onClick={() => setBorrador((b) => ({ ...b, paso: "datos" }))}>
            Empezar
          </button>
        </Barra>
      </Pagina>
    );

  if (paso === "datos") {
    const p = borrador.participante;
    const cambiar = (campo: keyof Participante, valor: string | boolean) => {
      setErrores((e) => ({ ...e, [campo]: "" }));
      setBorrador((b) => ({ ...b, participante: { ...b.participante, [campo]: valor } }));
    };

    // El rol lo da el servidor: para seguir hace falta señal.
    const ingresar = async (e: FormEvent) => {
      e.preventDefault();
      const faltan: Record<string, string> = {};
      for (const campo of ["nombre", "negocio", "whatsapp", "email"] as const) {
        // Un borrador guardado antes de pedir el email no lo tiene.
        if (!p[campo]?.trim()) faltan[campo] = "Completá este campo.";
      }
      const digitos = p.whatsapp.replace(/\D/g, "").length;
      if (!faltan.whatsapp && (digitos < 10 || digitos > 15))
        faltan.whatsapp = "Poné el número con la característica. Ej.: 376 4123456";
      if (!faltan.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(p.email.trim())) faltan.email = "Revisá el email.";
      if (!p.rubro) faltan.rubro = "Elegí un rubro.";
      if (!p.consentimiento) faltan.consentimiento = "Necesitamos tu consentimiento para continuar.";
      if (Object.keys(faltan).length) {
        setErrores(faltan);
        document.getElementById(Object.keys(faltan)[0]!)?.focus();
        return;
      }
      setErrores({});
      setEnviando("enviando");
      try {
        const nuevoRol = await rpc<string>("ingresar_sala", {
          p_slug: evento.slug,
          p_envio_id: borrador.envioId,
          p_participante: p,
        });
        setBorrador((b) => ({ ...b, rol: nuevoRol, paso: "encuesta" }));
      } catch (error) {
        const api = error instanceof ErrorApi ? error : new ErrorApi("Algo salió mal. Probá de nuevo.");
        setErrores({ [api.campo || "general"]: api.reintentable ? "Sin conexión. Tocá de nuevo cuando tengas señal." : api.message });
      }
      setEnviando("");
    };

    const texto = (campo: "nombre" | "negocio" | "whatsapp" | "email", etiqueta: string, extra: object) => (
      <Campo etiqueta={etiqueta} id={campo} error={errores[campo]}>
        <input
          id={campo}
          className="field-input"
          value={p[campo] ?? ""}
          onChange={(e) => cambiar(campo, e.target.value)}
          aria-invalid={!!errores[campo]}
          {...extra}
        />
      </Campo>
    );

    return (
      <Pagina etiqueta="Tus datos">
        <form className="flex flex-1 flex-col" onSubmit={ingresar} noValidate>
          <div className="flex flex-1 flex-col gap-5 px-5 py-6">
            <h1 className="display text-3xl">Antes de entrar al bar</h1>
            {texto("nombre", "Nombre y apellido", { autoComplete: "name", maxLength: 80, enterKeyHint: "next" })}
            {texto("negocio", "Nombre de tu negocio", { autoComplete: "organization", maxLength: 80, enterKeyHint: "next" })}
            <CampoRubro valor={p.rubro} opciones={contenido.rubros} error={errores.rubro} cambiar={(v) => cambiar("rubro", v)} />
            {texto("whatsapp", "WhatsApp", { type: "tel", autoComplete: "tel", placeholder: "376 4123456", maxLength: 25, enterKeyHint: "next" })}
            {texto("email", "Email", { type: "email", autoComplete: "email", maxLength: 120, enterKeyHint: "done" })}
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
            <MensajeError texto={errores.general} />
            <button className="btn-solid w-full" disabled={!!enviando}>
              {enviando ? "Un momento…" : "Ver qué cliente soy"}
            </button>
          </Barra>
        </form>
      </Pagina>
    );
  }

  // ---------- Encuesta, con la historia arriba de todo ----------
  // Primero la encuesta del bar; después, tres preguntas sobre el negocio propio, y ahí se envía todo.
  const seguir = (e: FormEvent) => {
    e.preventDefault();
    const faltan: Record<string, string> = {};
    for (const a of contenido.aspectos) if (!borrador.notas[a.id]) faltan[a.id] = "Elegí un valor.";
    if (borrador.recomienda === undefined) faltan.recomienda = "Elegí un valor.";
    if (Object.keys(faltan).length) {
      setErrores({ ...faltan, general: "Te faltan respuestas." });
      document.getElementById(`p-${Object.keys(faltan)[0]}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setErrores({});
    setBorrador((b) => ({ ...b, paso: "propio" }));
  };

  const enviar = async () => {
    setErrores({});
    setEnviando("enviando");
    for (let intento = 1; montado.current; intento++) {
      try {
        // Mismo envioId en cada reintento: si ya se había guardado, no se duplica.
        const token = await rpc<string>("enviar_respuesta", {
          p_slug: evento.slug,
          p_envio_id: borrador.envioId,
          p_datos: {
            participante: borrador.participante,
            notas: borrador.notas,
            recomienda: borrador.recomienda,
            comentario: borrador.comentario,
            propio: borrador.propio,
          },
        });
        guardar(`${clave}:informe`, token); // lo usa la pantalla de cierre de la jornada
        guardar(clave, null);
        navegar(`/r/${token}`, { replace: true });
        return;
      } catch (error) {
        const api = error instanceof ErrorApi ? error : new ErrorApi("Algo salió mal. Probá de nuevo.");
        if (!api.reintentable) {
          setEnviando("");
          const enDatos = ["rubro", "whatsapp", "email"].includes(api.campo);
          if (enDatos || api.campo === "rol") setBorrador((b) => ({ ...b, paso: "datos", rol: undefined }));
          setErrores({ [enDatos ? api.campo : "general"]: api.message });
          return;
        }
        setEnviando("reintentando");
        await new Promise((listo) => setTimeout(listo, Math.min(intento * 2000, 10000)));
      }
    }
  };

  const escala = (id: string, desde: number, hasta: number, actual: number | undefined, elegir: (v: number) => void) => (
    <div className="mt-3 grid gap-1.5" style={{ gridTemplateColumns: `repeat(${hasta - desde === 4 ? 5 : 6}, minmax(0, 1fr))` }} role="group" aria-labelledby={`t-${id}`}>
      {Array.from({ length: hasta - desde + 1 }, (_, i) => i + desde).map((v) => (
        <button
          type="button"
          key={v}
          aria-pressed={actual === v}
          onClick={() => {
            setErrores((x) => ({ ...x, [id]: "", general: "" }));
            elegir(v);
          }}
          className={`min-h-12 border text-lg font-bold ${actual === v ? "border-ink bg-accent" : "border-dashed border-ink/60"}`}
        >
          {v}
        </button>
      ))}
    </div>
  );

  if (paso === "propio")
    return (
      <PasoPropio
        textos={contenido.propio}
        valor={borrador.propio ?? {}}
        cambiar={(propio) => setBorrador((b) => ({ ...b, propio }))}
        volver={() => setBorrador((b) => ({ ...b, paso: "encuesta" }))}
        enviando={!!enviando}
        error={enviando === "reintentando" ? "Sin conexión, reintentando… No cierres esta pantalla." : (errores.general ?? "")}
        enviar={enviar}
      />
    );

  return (
    <Pagina etiqueta={rol!.nombre}>
      <form className="flex flex-1 flex-col" onSubmit={seguir} noValidate>
        <section className="bg-ink px-5 py-6 text-background">
          <p className="mono-label text-accent">Leé esto antes de responder</p>
          <h1 className="display mt-2 text-3xl">Sos un {rol!.nombre.toLowerCase()}</h1>
          <p className="mt-3 text-lg leading-snug">{rol!.historia}</p>
        </section>
        <div className="flex flex-1 flex-col gap-8 px-5 py-6">
          <p className="mono-label text-muted">Del 1 (muy mal) al 5 (muy bien)</p>
          {contenido.aspectos.map((a) => (
            <div key={a.id} id={`p-${a.id}`}>
              <p id={`t-${a.id}`} className="text-lg font-bold leading-snug">
                {a.texto}
              </p>
              {escala(a.id, 1, 5, borrador.notas[a.id], (v) => setBorrador((b) => ({ ...b, notas: { ...b.notas, [a.id]: v } })))}
              <MensajeError texto={errores[a.id]} />
            </div>
          ))}
          <div id="p-recomienda">
            <p id="t-recomienda" className="text-lg font-bold leading-snug">
              {contenido.textos.recomendar}
            </p>
            {escala("recomienda", 0, 10, borrador.recomienda, (v) => setBorrador((b) => ({ ...b, recomienda: v })))}
            <MensajeError texto={errores.recomienda} />
          </div>
          <label className="block text-lg font-bold leading-snug">
            {contenido.textos.comentario}
            <span className="block text-sm font-normal text-muted">Opcional. Se muestra en la pantalla sin tu nombre.</span>
            <textarea
              className="mt-2 w-full border border-dashed border-ink/60 p-3 text-base font-normal"
              rows={3}
              maxLength={200}
              value={borrador.comentario}
              onChange={(e) => setBorrador((b) => ({ ...b, comentario: e.target.value }))}
            />
          </label>
        </div>
        <Barra>
          <MensajeError texto={errores.general} />
          <button className="btn-solid w-full">Seguir</button>
        </Barra>
      </form>
    </Pagina>
  );
}
