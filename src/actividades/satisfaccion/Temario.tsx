// Guía del capacitador: aspectos del peor al mejor según la sala. No se proyecta.
import type { PropsVista } from "../../core/admin/panel";
import { colorDeNota, decimal, peores, type Estadisticas, type Rol } from "./estadisticas";

export function Temario({ datos, contenidos, estado, cambiar }: PropsVista<Estadisticas>) {
  if (!datos.suficiente) return <p className="p-4">Hacen falta al menos 3 respuestas (con los filtros activos) para armar la guía.</p>;

  const temas = peores(datos, contenidos.aspectos)
    .map((a) => ({ ...a, nota: datos.aspectos[a.id]!.promedio, visto: estado.vistos.includes(a.id), ...contenidos[`accion.${a.id}`], id: a.id }))
    .sort((a, b) => Number(a.visto) - Number(b.visto));
  const primero = temas.find((t) => !t.visto);

  return (
    <div className="flex flex-col gap-3 p-3 text-base">
      <section className="border border-dashed border-muted p-3">
        <h3 className="font-extrabold">Para abrir: el promedio engaña</h3>
        <p>General: {decimal(datos.satisfaccion)} sobre 5.</p>
        {(contenidos.roles as Rol[]).map((r) => {
          const g = datos.por_rol.find((x) => x.rol === r.id);
          return (
            <p key={r.id}>
              {r.nombre}: {g?.satisfaccion === undefined ? "pocas respuestas" : decimal(g.satisfaccion)}
            </p>
          );
        })}
        <button className="btn-dashed mt-2 w-full" onClick={() => cambiar({ vista: "clientes" })}>
          Mostrar en pantalla
        </button>
      </section>
      {primero && <p className="bg-accent p-3 text-lg font-extrabold text-[#14170f]">Empezá por: {primero.nombre}</p>}
      <ol className="flex flex-col gap-2">
        {temas.map((t) => (
          <li key={t.id} className={`border border-dashed border-muted ${t.visto ? "opacity-55" : ""}`}>
            <details>
              <summary className="flex min-h-14 cursor-pointer items-center gap-3 p-3">
                <span className={`size-4 shrink-0 rounded-full ${colorDeNota(t.nota)}`} />
                <span className="flex-1 font-bold leading-tight">{t.nombre}</span>
                <span className="mono-label shrink-0">{decimal(t.nota)}</span>
              </summary>
              <div className="flex flex-col gap-2 px-3 pb-3">
                <p className="font-bold">{t.idea}</p>
                <ul className="list-disc pl-5">
                  {(t.acciones as string[] | undefined)?.map((x) => <li key={x}>{x}</li>)}
                </ul>
                <p>
                  <span className="mono-label block text-muted">Preguntale a la sala</span>
                  {t.pregunta}
                </p>
              </div>
            </details>
            <div className="flex flex-wrap gap-2 px-3 pb-3">
              <button className="btn-solid flex-1 !text-sm" onClick={() => cambiar({ vista: "aspectos", pregunta: t.id })}>
                Ver resultado
              </button>
              <button className="btn-solid flex-1 !text-sm" onClick={() => cambiar({ vista: "acciones", pregunta: t.id })}>
                Ver preguntas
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
