// Guía del capacitador: temas ordenados por la brecha de la sala. No se proyecta.
import type { PropsVista } from "./Tablero";
import { pesos } from "../../core/admin/supabase";
import { masFaltan, nombreDe, porcentaje, type Pregunta } from "./estadisticas";

export function Temario({ datos, contenidos, estado, cambiar }: PropsVista) {
  if (!datos.suficiente)
    return <p className="p-4">Hacen falta al menos 3 respuestas (con los filtros activos) para armar el temario.</p>;

  const temas = (contenidos.preguntas as Pregunta[])
    .map((p) => {
      const r = datos.preguntas[p.id]!;
      return {
        ...p,
        ...contenidos[`tema.${p.id}`],
        id: p.id,
        brecha: 100 - r.promedio,
        pctNo: porcentaje(r.no, r.no + r.parcial + r.si),
        visto: estado.vistos.includes(p.id),
      };
    })
    .sort((a, b) => Number(a.visto) - Number(b.visto) || b.brecha - a.brecha);
  const primero = temas.find((t) => !t.visto);
  const rubroCaro = datos.segmentos.rubro.filter((s) => !s.oculto).sort((a, b) => b.costo! - a.costo!)[0];

  return (
    <div className="flex flex-col gap-3 p-3 text-base">
      {primero && (
        <p className="bg-accent p-3 text-lg font-extrabold text-[#14170f]">Empezá por: {primero.titulo}</p>
      )}
      <ol className="flex flex-col gap-2">
        {temas.map((t) => (
          <li key={t.id} className={`border border-dashed border-muted ${t.visto ? "opacity-55" : ""}`}>
            <details>
              <summary className="flex min-h-14 cursor-pointer items-center gap-3 p-3">
                <span
                  className={`size-4 shrink-0 rounded-full ${t.brecha >= 60 ? "bg-tierra" : t.brecha >= 35 ? "bg-[#f2c14e]" : "bg-accent"}`}
                  aria-label={`Brecha ${t.brecha}`}
                />
                <span className="flex-1 font-bold leading-tight">{t.titulo}</span>
                <span className="mono-label shrink-0">{t.pctNo}% No</span>
              </summary>
              <div className="flex flex-col gap-2 px-3 pb-3">
                <p className="font-bold">{t.idea}</p>
                <ul className="list-disc pl-5">
                  {(t.puntos as string[] | undefined)?.map((p) => <li key={p}>{p}</li>)}
                </ul>
                <p>
                  <span className="mono-label block text-muted">Preguntale a la sala</span>
                  {t.pregunta}
                </p>
                <p>
                  <span className="mono-label block text-muted">Ejemplo</span>
                  {t.caso}
                </p>
              </div>
            </details>
            <div className="flex gap-2 px-3 pb-3">
              <button
                className="btn-solid flex-1 !text-sm"
                onClick={() => cambiar({ vista: "frentes", frente: t.frente, pregunta: t.id })}
              >
                Mostrar en pantalla
              </button>
              <button
                className="btn-dashed !text-sm"
                onClick={() =>
                  cambiar({ vistos: t.visto ? estado.vistos.filter((v) => v !== t.id) : [...estado.vistos, t.id] })
                }
              >
                {t.visto ? "Volver a ver" : "Ya lo vimos"}
              </button>
            </div>
          </li>
        ))}
      </ol>
      {datos.busqueda && (
        <section className="border border-dashed border-muted p-3">
          <h3 className="font-extrabold">Se buscaron en Google</h3>
          <p>No apareció por lo que vende: {porcentaje(datos.busqueda.rubro.no, datos.busqueda.total)}%.</p>
          <p>No aparece por el nombre: {porcentaje(datos.busqueda.total - datos.busqueda.con_ficha, datos.busqueda.total)}%.</p>
          {masFaltan(datos.busqueda, contenidos.busqueda)[0]!.n > 0 && (
            <p>Lo que más falta en lo que muestra Google: {masFaltan(datos.busqueda, contenidos.busqueda)[0]!.nombre.toLowerCase()}.</p>
          )}
          <button className="btn-dashed mt-2 w-full" onClick={() => cambiar({ vista: "busqueda" })}>
            Mostrar en pantalla
          </button>
        </section>
      )}
      <section className="border border-dashed border-muted p-3">
        <h3 className="font-extrabold">Para comentar la calculadora</h3>
        <p>La sala pierde {pesos.format(datos.costos.total)} por mes.</p>
        <p>En promedio, {datos.costos.horas.toLocaleString("es-AR")} horas por semana en tareas manuales.</p>
        {rubroCaro && (
          <p>
            El rubro que más pierde: {nombreDe(contenidos, "rubro", rubroCaro.valor)} ({pesos.format(rubroCaro.costo!)}).
          </p>
        )}
        <button className="btn-dashed mt-2 w-full" onClick={() => cambiar({ vista: "costo" })}>
          Mostrar en pantalla
        </button>
      </section>
    </div>
  );
}
