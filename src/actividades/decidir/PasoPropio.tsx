// Tres preguntas sobre el negocio propio, al final de la segunda ronda. Sirven para la sala y el seguimiento.
import { Barra, MensajeError } from "../../core/marca/campos";
import { Pagina } from "../../core/marca/Pagina";
import { NIVELES, type Nivel, type Propio } from "./estadisticas";

type Props = {
  textos: Propio;
  valor: Record<string, Nivel>;
  cambiar: (v: Record<string, Nivel>) => void;
  volver: () => void;
  enviando: boolean;
  error: string;
  enviar: () => void;
};

export function PasoPropio({ textos, valor, cambiar, volver, enviando, error, enviar }: Props) {
  const listo = textos.preguntas.every((p) => valor[p.id]);
  return (
    <Pagina etiqueta="Último paso">
      <div className="flex flex-1 flex-col gap-7 px-5 py-6">
        <h1 className="display text-3xl">{textos.titulo}</h1>
        {textos.preguntas.map((p) => (
          <div key={p.id} role="group" aria-labelledby={`propio-${p.id}`}>
            <p id={`propio-${p.id}`} className="text-lg font-bold leading-snug">
              {p.texto}
            </p>
            <div className="mt-3 flex gap-2">
              {NIVELES.map((n) => (
                <button
                  key={n.id}
                  aria-pressed={valor[p.id] === n.id}
                  onClick={() => cambiar({ ...valor, [p.id]: n.id })}
                  className={`min-h-12 flex-1 border px-2 font-bold ${
                    valor[p.id] === n.id ? "border-ink bg-accent" : "border-dashed border-ink/60 bg-background"
                  }`}
                >
                  {n.nombre}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <Barra>
        <MensajeError texto={error} />
        <div className="flex gap-3">
          <button className="btn-dashed" onClick={volver} disabled={enviando}>
            Volver
          </button>
          <button className="btn-solid flex-1" onClick={enviar} disabled={!listo || enviando}>
            {enviando ? "Enviando…" : "Terminar"}
          </button>
        </div>
      </Barra>
    </Pagina>
  );
}
