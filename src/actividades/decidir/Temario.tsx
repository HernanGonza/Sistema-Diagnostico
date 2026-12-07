// Guía del capacitador: habilitar la segunda ronda y recorrer los productos. No se proyecta.
import type { PropsVista } from "../../core/admin/panel";
import { pesos } from "../../core/admin/supabase";
import { total, type Estadisticas, type Producto } from "./estadisticas";
import { BotonRonda2 } from "./Tablero";

export function Temario({ datos, contenidos, estado, cambiar }: PropsVista<Estadisticas>) {
  const temas = [...(contenidos.productos as Producto[])]
    .map((p) => ({ ...p, ...contenidos[`lectura.${p.id}`], id: p.id as string, visto: estado.vistos.includes(p.id) }))
    .sort((a, b) => Number(a.visto) - Number(b.visto));

  return (
    <div className="flex flex-col gap-3 p-3 text-base">
      <section className="border-2 border-ink p-3">
        <p className="mb-2">
          Primera ronda: {datos.total_sala} · Segunda: {datos.total2}
        </p>
        <BotonRonda2 estado={estado} cambiar={cambiar} />
      </section>
      <ol className="flex flex-col gap-2">
        {temas.map((t) => (
          <li key={t.id} className={`border border-dashed border-muted ${t.visto ? "opacity-55" : ""}`}>
            <details>
              <summary className="flex min-h-14 cursor-pointer items-center gap-3 p-3">
                <span className="flex-1 font-bold leading-tight">{t.nombre}</span>
                <span className="mono-label shrink-0">{pesos.format(total(t))}</span>
              </summary>
              <div className="flex flex-col gap-2 px-3 pb-3">
                <p className="font-bold">{t.lectura}</p>
                <p>
                  <span className="mono-label block text-muted">Preguntale a la sala</span>
                  {t.pregunta}
                </p>
              </div>
            </details>
            <div className="flex gap-2 px-3 pb-3">
              <button className="btn-solid flex-1 !text-sm" onClick={() => cambiar({ vista: "lecturas", pregunta: t.id })}>
                Mostrar en pantalla
              </button>
              <button
                className="btn-dashed !text-sm"
                onClick={() => cambiar({ vistos: t.visto ? estado.vistos.filter((v) => v !== t.id) : [...estado.vistos, t.id] })}
              >
                {t.visto ? "Volver a ver" : "Ya lo vimos"}
              </button>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
