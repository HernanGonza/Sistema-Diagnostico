// Última pantalla de la jornada: cuánto sirvió y, si quiere, que lo contacten.
// Se llega con el QR de la diapositiva "Gracias".
import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router";

import type { Evento } from "../../actividades/registro";
import { guardar, leer } from "../almacen";
import { ErrorApi, rpc } from "../api";
import { Barra, Campo, MensajeError } from "../marca/campos";
import { Aviso, Cargando, Pagina } from "../marca/Pagina";

export function Cierre() {
  const { slug = "" } = useParams();
  const token = leer<string>(`tacuara:${slug}:informe`);
  const [evento, setEvento] = useState<Evento | null>();
  const [sinRed, setSinRed] = useState(false);
  const [valoracion, setValoracion] = useState(0);
  const [charla, setCharla] = useState(false);
  // Sin el informe guardado en este celular, hay que saber quién es.
  const [pedirNumero, setPedirNumero] = useState(!token);
  const [whatsapp, setWhatsapp] = useState("");
  const [error, setError] = useState<{ campo: string; texto: string }>();
  const [enviando, setEnviando] = useState(false);
  const [listo, setListo] = useState(false);

  const cargar = useCallback(() => {
    setSinRed(false);
    rpc<Evento | null>("evento_publico", { p_slug: slug }).then(setEvento, () => setSinRed(true));
  }, [slug]);
  useEffect(cargar, [cargar]);

  const enviar = async () => {
    setEnviando(true);
    setError(undefined);
    try {
      await rpc("valorar_jornada", {
        p_slug: slug,
        p_valoracion: valoracion,
        p_charla: charla,
        p_token: token,
        p_whatsapp: pedirNumero ? whatsapp : null,
      });
      guardar(`tacuara:${slug}:cierre`, true);
      setListo(true);
    } catch (e) {
      const api = e instanceof ErrorApi ? e : new ErrorApi("Algo salió mal. Probá de nuevo.");
      if (api.campo === "whatsapp") setPedirNumero(true);
      setError({ campo: api.campo, texto: api.message });
    }
    setEnviando(false);
  };

  if (sinRed)
    return (
      <Aviso titulo="Sin conexión" texto="Revisá la señal y probá de nuevo.">
        <button className="btn-solid" onClick={cargar}>
          Reintentar
        </button>
      </Aviso>
    );
  if (evento === undefined) return <Cargando />;
  if (!evento) return <Aviso titulo="No existe" texto="Revisá el link o volvé a escanear el QR." />;
  if (listo || leer(`tacuara:${slug}:cierre`)) return <Aviso titulo="Gracias" texto="Ya quedó tu respuesta." />;
  if (!evento.abierto) return <Aviso titulo="Evento cerrado" texto={`"${evento.nombre}" ya no recibe respuestas.`} />;

  return (
    <Pagina etiqueta="Antes de irte">
      <div className="flex flex-1 flex-col gap-7 px-5 py-8">
        <p className="mono-label text-ink/70">{evento.nombre}</p>
        <fieldset>
          <legend className="display text-[clamp(1.8rem,9vw,2.6rem)]">¿Cuánto te sirvió la jornada?</legend>
          <div className="mt-5 grid grid-cols-5 gap-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={valoracion === n}
                onClick={() => setValoracion(n)}
                className={`aspect-square border text-2xl font-extrabold ${
                  valoracion === n ? "border-accent bg-accent text-[#14170f]" : "border-dashed border-muted"
                }`}
              >
                {n}
              </button>
            ))}
          </div>
          <div className="mono-label mt-2 flex justify-between">
            <span>Nada</span>
            <span>Mucho</span>
          </div>
        </fieldset>

        <label className="flex items-start gap-3">
          <input type="checkbox" className="mt-1 size-6 shrink-0" checked={charla} onChange={(e) => setCharla(e.target.checked)} />
          <span className="text-lg leading-snug">
            <span className="font-bold">
              Quiero charlar sobre {evento.actividad === "diagnostico" ? "mi resultado" : "mi negocio"}
            </span>
            <span className="block text-sm text-ink/70">Opcional. Te escribimos por WhatsApp.</span>
          </span>
        </label>

        {pedirNumero && (
          <Campo etiqueta="El WhatsApp con el que te anotaste" id="whatsapp" error={error?.campo === "whatsapp" ? error.texto : undefined}>
            <input
              id="whatsapp"
              className="field-input"
              type="tel"
              inputMode="tel"
              autoComplete="tel-national"
              maxLength={40}
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
            />
          </Campo>
        )}
      </div>
      <Barra>
        {error && error.campo !== "whatsapp" && <MensajeError texto={error.texto} />}
        <button className="btn-solid w-full" disabled={!valoracion || enviando || (pedirNumero && !whatsapp.trim())} onClick={enviar}>
          {enviando ? "Enviando…" : "Enviar"}
        </button>
      </Barra>
    </Pagina>
  );
}
