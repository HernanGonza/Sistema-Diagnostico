// Actividad al comenzar: buscarse en Google y contar lo que se ve. Es obligatoria: de acá sale la respuesta a p1.
import { useState } from "react";

import { Barra, MensajeError } from "../../core/marca/campos";
import { Pagina } from "../../core/marca/Pagina";

export type Busqueda = { rubro: string; nombre: string; faltan: string[]; completa?: boolean };
export type TextosBusqueda = {
  titulo: string;
  instruccion: string;
  pregunta_rubro: string;
  rubro: { valor: string; nombre: string }[];
  pregunta_nombre: string;
  pregunta_faltan: string;
  faltan: { id: string; nombre: string }[];
};

export const BUSQUEDA_VACIA: Busqueda = { rubro: "", nombre: "", faltan: [] };

/** Si aparece hay que marcar qué falta, o decir que está completa. */
export const busquedaCompleta = (b: Busqueda) =>
  !!b.rubro && (b.nombre === "no" || (b.nombre === "si" && (b.faltan.length > 0 || !!b.completa)));

export function PasoBusqueda({
  textos,
  localidad,
  valor,
  cambiar,
  volver,
  seguir,
}: {
  textos: TextosBusqueda;
  localidad: string;
  valor: Busqueda;
  cambiar: (v: Busqueda) => void;
  volver: () => void;
  seguir: () => void;
}) {
  const [termino, setTermino] = useState("");
  const [error, setError] = useState("");
  const consulta = `${termino.trim()} en ${localidad.trim()}, Misiones`;

  const boton = (marcado: boolean, texto: string, elegir: () => void) => (
    <button
      type="button"
      key={texto}
      aria-pressed={marcado}
      onClick={() => {
        setError("");
        elegir();
      }}
      className={`min-h-12 border px-4 text-left font-bold ${marcado ? "border-ink bg-accent" : "border-dashed border-ink/60"}`}
    >
      {texto}
    </button>
  );

  return (
    <Pagina etiqueta="Buscate">
      <div className="flex flex-1 flex-col gap-7 px-5 py-6">
        <div>
          <h1 className="display text-3xl">{textos.titulo}</h1>
          <p className="mt-3 text-lg leading-snug">{textos.instruccion}</p>
          <label className="field-label mt-4 block">
            ¿Qué escribiría un cliente?
            <input
              className="field-input"
              value={termino}
              maxLength={60}
              placeholder="Ej.: ferretería, peluquería, empanadas"
              onChange={(e) => setTermino(e.target.value)}
            />
          </label>
          <div className="mt-4 border-2 border-ink bg-bambu p-4 leading-snug">
            <p className="text-lg font-bold">Antes de tocar: después tenés que volver acá</p>
            <p className="mt-2">Mirá el resultado en Google y, para volver:</p>
            <ul className="mt-1 list-disc pl-5">
              <li>Tocá la flecha de volver (‹) o el botón atrás del celular.</li>
              <li>Si no vuelve, abrí las pestañas (el ícono de los cuadrados) y elegí la anterior.</li>
            </ul>
          </div>
          {termino.trim() ? (
            <a
              className="btn-solid mt-3 w-full"
              href={`https://www.google.com/search?q=${encodeURIComponent(consulta)}`}
              target="_blank"
              rel="noreferrer"
            >
              Buscar en Google
            </a>
          ) : (
            <button type="button" className="btn-solid mt-3 w-full" disabled>
              Buscar en Google
            </button>
          )}
          <p className="mt-2 text-sm text-muted">Cuando vuelvas, contá abajo lo que viste.</p>
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-lg font-bold leading-snug">{textos.pregunta_rubro}</legend>
          {textos.rubro.map((o) => boton(valor.rubro === o.valor, o.nombre, () => cambiar({ ...valor, rubro: o.valor })))}
        </fieldset>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-lg font-bold leading-snug">{textos.pregunta_nombre}</legend>
          {boton(valor.nombre === "si", "Sí, aparece", () => cambiar({ ...valor, nombre: "si" }))}
          {boton(valor.nombre === "no", "No aparece", () => cambiar({ ...valor, nombre: "no", faltan: [], completa: false }))}
        </fieldset>

        {valor.nombre === "si" && (
          <fieldset className="flex flex-col gap-2">
            <legend className="text-lg font-bold leading-snug">{textos.pregunta_faltan}</legend>
            <p className="mb-2 text-sm text-muted">Podés marcar varias.</p>
            {textos.faltan.map((o) => {
              const marcado = valor.faltan.includes(o.id);
              return boton(marcado, o.nombre, () =>
                cambiar({
                  ...valor,
                  completa: false,
                  faltan: marcado ? valor.faltan.filter((x) => x !== o.id) : [...valor.faltan, o.id],
                }),
              );
            })}
            {boton(!!valor.completa, "Nada: está completa y al día", () => cambiar({ ...valor, faltan: [], completa: !valor.completa }))}
          </fieldset>
        )}
      </div>
      <Barra>
        <MensajeError texto={error} />
        <div className="flex gap-3">
          <button type="button" className="btn-dashed" onClick={volver}>
            Volver
          </button>
          <button
            type="button"
            className="btn-solid flex-1"
            onClick={() => (busquedaCompleta(valor) ? seguir() : setError("Contestá las preguntas sobre la búsqueda."))}
          >
            Siguiente
          </button>
        </div>
      </Barra>
    </Pagina>
  );
}
