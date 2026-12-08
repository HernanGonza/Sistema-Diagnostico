// Datos y primera ronda. La segunda se hace en la pantalla final, cuando el capacitador la habilita.
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router";

import { guardar, leer, uuid } from "../../core/almacen";
import { ErrorApi, rpc } from "../../core/api";
import { Bauhaus, palettes } from "../../core/marca/bauhaus";
import { Barra, Campo, CampoRubro, MensajeError } from "../../core/marca/campos";
import { Aviso, Cargando, MasInformacion, Pagina } from "../../core/marca/Pagina";
import type { Evento } from "../registro";
import { Carta } from "./Eleccion";
import { VACIA, type Eleccion, type Producto } from "./estadisticas";

type Contenido = {
  negocio: { nombre: string };
  textos: { bienvenida: string; consentimiento: string; consigna1: string };
  productos: Producto[];
  rubros: { valor: string; nombre: string }[];
};
type Participante = { nombre: string; negocio: string; rubro?: string; whatsapp: string; email: string; consentimiento: boolean };
type Borrador = { envioId: string; paso: "bienvenida" | "datos" | "ronda"; participante: Participante; r1: Eleccion };

const borradorNuevo = (): Borrador => ({
  envioId: uuid(),
  paso: "bienvenida",
  participante: { nombre: "", negocio: "", whatsapp: "", email: "", consentimiento: false },
  r1: VACIA,
});

export default function Formulario({ evento }: { evento: Evento }) {
  const clave = `tacuara:${evento.slug}`;
  const navegar = useNavigate();
  const [contenido, setContenido] = useState<Contenido>();
  const [sinContenido, setSinContenido] = useState(false);
  const [borrador, setBorrador] = useState<Borrador>(() => leer<Borrador>(clave) ?? borradorNuevo());
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [enviando, setEnviando] = useState(false);

  const cargar = useCallback(() => {
    setSinContenido(false);
    rpc<Contenido>("contenido_publico", { p_actividad: "decidir" }).then(setContenido, () => setSinContenido(true));
  }, []);
  useEffect(cargar, [cargar]);
  useEffect(() => {
    document.title = "Qué te deja ganancia · Tacuara";
    // Quien ya respondió y vuelve a escanear va directo a su pantalla, donde sigue la actividad.
    const token = leer<string>(`${clave}:informe`);
    if (token)
      rpc("obtener_informe", { p_token: token }).then(
        (d) => (d ? navegar(`/r/${token}`, { replace: true }) : guardar(`${clave}:informe`, null)),
        () => {},
      );
  }, [clave, navegar]);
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

  if (borrador.paso === "bienvenida")
    return (
      <Pagina etiqueta="Capacitación">
        <div className="flex flex-1 flex-col justify-center gap-6 px-5 py-8">
          <Bauhaus kind="diagnose" palette={palettes.onPaper} className="w-36" />
          <p className="mono-label text-ink/70">{evento.nombre}</p>
          <p className="text-xl leading-tight font-extrabold">
            Qué te deja ganancia
            <span className="mt-1 block text-base font-normal">Lo que más vendés no siempre es lo que más te deja.</span>
          </p>
          <h1 className="display text-[clamp(2.2rem,12.5vw,3.6rem)]">
            Hoy <span className="text-impact">{contenido.negocio.nombre}</span> es tuyo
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

  if (borrador.paso === "datos") {
    const p = borrador.participante;
    const cambiar = (campo: keyof Participante, valor: string | boolean) => {
      setErrores((e) => ({ ...e, [campo]: "" }));
      setBorrador((b) => ({ ...b, participante: { ...b.participante, [campo]: valor } }));
    };

    const seguir = async (e: FormEvent) => {
      e.preventDefault();
      const faltan: Record<string, string> = {};
      for (const campo of ["nombre", "negocio", "whatsapp", "email"] as const) {
        if (!p[campo].trim()) faltan[campo] = "Completá este campo.";
      }
      if (!p.rubro) faltan.rubro = "Elegí un rubro.";
      const digitos = p.whatsapp.replace(/\D/g, "").length;
      if (!faltan.whatsapp && (digitos < 10 || digitos > 15))
        faltan.whatsapp = "Poné el número con la característica. Ej.: 376 4123456";
      if (!faltan.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(p.email.trim())) faltan.email = "Revisá el email.";
      if (!p.consentimiento) faltan.consentimiento = "Necesitamos tu consentimiento para continuar.";
      if (Object.keys(faltan).length) {
        setErrores(faltan);
        document.getElementById(Object.keys(faltan)[0]!)?.focus();
        return;
      }
      // El contacto se guarda ya, aunque después no se termine. Sin señal no se frena a nadie.
      setEnviando(true);
      try {
        await rpc("guardar_contacto", { p_slug: evento.slug, p_envio_id: borrador.envioId, p_participante: p }, 5000);
      } catch (error) {
        if (error instanceof ErrorApi && error.campo) {
          setEnviando(false);
          setErrores({ [error.campo]: error.message });
          return;
        }
      }
      setEnviando(false);
      setBorrador((b) => ({ ...b, paso: "ronda" }));
    };

    const texto = (campo: "nombre" | "negocio" | "whatsapp" | "email", etiqueta: string, extra: object) => (
      <Campo etiqueta={etiqueta} id={campo} error={errores[campo]}>
        <input
          id={campo}
          className="field-input"
          value={p[campo]}
          onChange={(e) => cambiar(campo, e.target.value)}
          aria-invalid={!!errores[campo]}
          {...extra}
        />
      </Campo>
    );

    return (
      <Pagina etiqueta="Tus datos">
        <form className="flex flex-1 flex-col" onSubmit={seguir} noValidate>
          <div className="flex flex-1 flex-col gap-5 px-5 py-6">
            <h1 className="display text-3xl">Antes de abrir el bar</h1>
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
            <button className="btn-solid w-full" disabled={enviando}>
              {enviando ? "Un momento…" : "Ver la carta"}
            </button>
          </Barra>
        </form>
      </Pagina>
    );
  }

  const enviar = async () => {
    setEnviando(true);
    setErrores({});
    try {
      // Mismo envioId si se vuelve a tocar: no se duplica.
      const token = await rpc<string>("enviar_respuesta", {
        p_slug: evento.slug,
        p_envio_id: borrador.envioId,
        p_datos: { participante: borrador.participante, r1: borrador.r1 },
      });
      guardar(`${clave}:informe`, token);
      guardar(clave, null);
      navegar(`/r/${token}`, { replace: true });
    } catch (error) {
      const api = error instanceof ErrorApi ? error : new ErrorApi("Algo salió mal. Probá de nuevo.");
      if (api.campo === "whatsapp" || api.campo === "email") setBorrador((b) => ({ ...b, paso: "datos" }));
      setErrores({ [api.campo || "general"]: api.reintentable ? "Sin conexión. Tocá de nuevo cuando tengas señal." : api.message });
      setEnviando(false);
    }
  };

  return (
    <Pagina etiqueta="Primera ronda">
      <Carta
        consigna={contenido.textos.consigna1}
        productos={contenido.productos}
        valor={borrador.r1}
        cambiar={(r1) => setBorrador((b) => ({ ...b, r1 }))}
        enviando={enviando}
        error={errores.general ?? ""}
        enviar={enviar}
      />
    </Pagina>
  );
}
