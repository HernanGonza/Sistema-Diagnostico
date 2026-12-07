// Piezas de formulario que comparten las actividades.
import type { ReactNode } from "react";

/** Botonera fija abajo. */
export function Barra({ children }: { children: ReactNode }) {
  return (
    <div className="dashed-t sticky bottom-0 flex flex-col gap-3 bg-background px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      {children}
    </div>
  );
}

export function MensajeError({ texto }: { texto?: string }) {
  if (!texto) return null;
  return (
    <p className="mt-1 text-sm font-semibold text-error" role="alert">
      {texto}
    </p>
  );
}

export function Campo({ etiqueta, id, error, children }: { etiqueta: string; id: string; error?: string; children: ReactNode }) {
  return (
    <div className="scroll-mb-28">
      <label htmlFor={id} className="field-label">
        {etiqueta}
      </label>
      {children}
      <MensajeError texto={error} />
    </div>
  );
}
