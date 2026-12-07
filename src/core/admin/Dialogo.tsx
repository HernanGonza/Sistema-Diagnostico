// Ventanas del panel con el estilo de Tacuara. Reemplazan a las del navegador.
import { useEffect, useRef, useState, type ReactNode } from "react";

export function Dialogo({ children, cerrar }: { children: ReactNode; cerrar: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
  }, []);
  return (
    <dialog ref={ref} onClose={cerrar} className="m-auto w-[min(34rem,92vw)] border border-ink p-6 backdrop:bg-ink/60">
      {children}
    </dialog>
  );
}

export type Pedido = {
  titulo: string;
  texto: ReactNode;
  /** Texto del botón que confirma. */
  accion: string;
  /** Se puede volver atrás: sin la advertencia ni el botón en rojo. */
  reversible?: boolean;
  /** Devuelve un mensaje si falló; la ventana queda abierta y lo muestra. */
  hacer: () => Promise<string | void>;
};

/** Pide confirmación. "Cancelar" queda primero y es el foco inicial. */
export function Confirmacion({ titulo, texto, accion, reversible, hacer, cerrar }: Pedido & { cerrar: () => void }) {
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");

  const confirmar = async () => {
    setOcupado(true);
    setError("");
    const fallo = await hacer();
    if (!fallo) return cerrar();
    setError(fallo);
    setOcupado(false);
  };

  return (
    <Dialogo cerrar={cerrar}>
      <p className={`mono-label ${reversible ? "text-muted" : "text-tierra"}`}>{reversible ? "Confirmar" : "No se puede deshacer"}</p>
      <h2 className="display mt-2 text-2xl break-words">{titulo}</h2>
      <div className="mt-3 flex flex-col gap-2 leading-snug">{texto}</div>
      {error && (
        <p className="mt-3 font-semibold text-error" role="alert">
          {error}
        </p>
      )}
      <div className="dashed-t mt-5 flex flex-wrap justify-end gap-3 pt-4">
        <button className="btn-dashed" onClick={cerrar} disabled={ocupado}>
          Cancelar
        </button>
        <button className={`btn-solid ${reversible ? "" : "!bg-error !text-white hover:!bg-ink"}`} onClick={confirmar} disabled={ocupado}>
          {ocupado ? "Un momento…" : accion}
        </button>
      </div>
    </Dialogo>
  );
}
