// Guía para el celular o la tablet del capacitador: además, control remoto de la proyección.
import { useParams } from "react-router";

import type { Estadisticas } from "../../actividades/diagnostico/estadisticas";
import { VISTAS } from "../../actividades/diagnostico/Tablero";
import { Temario } from "../../actividades/diagnostico/Temario";
import { Aviso, Cargando } from "../marca/Pagina";
import { useEstadisticas, usePresentacion } from "./presentacion";

export function Guia() {
  const { id = "" } = useParams();
  const { evento, contenidos, estado, cambiar } = usePresentacion(id);
  const { datos, reconectando } = useEstadisticas<Estadisticas>(id, estado.filtros);

  if (evento === null) return <Aviso titulo="No existe" texto="Ese evento no está en la base." />;
  if (!evento || !contenidos || !datos) return <Cargando />;

  return (
    <div className="mx-auto min-h-dvh max-w-[40rem] pb-[env(safe-area-inset-bottom)]">
      <header className="sticky top-0 z-10 border-b border-ink bg-background p-3">
        <p className="mono-label">
          {evento.nombre} · {datos.total_sala} respuestas
          {reconectando && <span className="text-tierra"> · reconectando</span>}
        </p>
        <nav className="mt-2 grid grid-cols-5 gap-1" aria-label="Qué se proyecta">
          {[{ id: "recepcion", nombre: "QR" }, ...VISTAS].map((v) => (
            <button
              key={v.id}
              onClick={() => cambiar({ vista: v.id, frente: undefined, pregunta: undefined })}
              className={`min-h-12 border px-1 text-xs leading-tight font-bold ${
                estado.vista === v.id ? "border-accent bg-accent" : "border-dashed border-muted"
              }`}
            >
              {v.nombre}
            </button>
          ))}
        </nav>
        {Object.values(estado.filtros).some(Boolean) && (
          <button className="mt-2 text-sm underline" onClick={() => cambiar({ filtros: {} })}>
            Hay filtros activos. Limpiar
          </button>
        )}
      </header>
      <Temario datos={datos} contenidos={contenidos} estado={estado} cambiar={cambiar} />
    </div>
  );
}
