// Vistas que se proyectan. Los tamaños van en "em": la pantalla del presentador escala la letra base.
import type { PropsVista } from "../../core/admin/panel";
import { atraso, Cifra, Columnas, Dona, Leyenda, Numero } from "../../core/marca/animado";
import { Tarjeta } from "../diagnostico/Tablero";
import { COLORES, decimal, peores, type Aspecto, type Estadisticas, type Nps, type Rol } from "./estadisticas";

type Props = PropsVista<Estadisticas>;

function Panorama({ datos, contenidos }: Props) {
  const flojo = peores(datos, contenidos.aspectos)[0]!;
  return (
    <div className="grid h-full grid-cols-3 gap-[1em] chico:h-auto chico:grid-cols-1">
      <Tarjeta titulo="Satisfacción general">
        <div className="flex h-full flex-col items-center justify-center text-center">
          <Dona partes={[{ nombre: "Satisfacción", valor: datos.satisfaccion, color: "var(--color-accent)" }]} total={5} grosor={11} className="w-[80%] max-w-[20em]">
            <span className="display text-[6em] tabular-nums">
              <Cifra texto={decimal(datos.satisfaccion)} />
            </span>
            <span className="text-[1.4em]">sobre 5</span>
          </Dona>
          <p className="mt-[1em] text-[1.4em]">
            <strong>
              <Numero valor={datos.conformes} />%
            </strong> de las notas son 4 o 5
          </p>
        </div>
      </Tarjeta>
      <Tarjeta titulo="¿Nos recomiendan? (NPS)">
        <div className="flex h-full flex-col justify-center gap-[1.2em]">
          <Recomendacion nps={datos.nps} />
          <p className="text-muted">Porcentaje de promotores (9 y 10) menos detractores (0 a 6). Va de -100 a +100.</p>
        </div>
      </Tarjeta>
      <Tarjeta titulo="Lo que más duele">
        <div className="flex h-full flex-col items-center justify-center gap-[0.8em] text-center">
          <p className="display text-[2.8em] text-tierra">{flojo.nombre}</p>
          <p className="pop display text-[7em] leading-[1.15]! tabular-nums" style={atraso(500)}>
            <Cifra texto={decimal(datos.aspectos[flojo.id]!.promedio)} />
          </p>
          <p className="text-[1.3em]">sobre 5</p>
        </div>
      </Tarjeta>
    </div>
  );
}

const NPS = ["var(--color-accent)", "#f2c14e", "var(--color-tierra)"];

function Recomendacion({ nps }: { nps: Nps }) {
  const partes = [
    ["Promotores", nps.promotores],
    ["Pasivos", nps.pasivos],
    ["Detractores", nps.detractores],
  ] as const;
  return (
    <div className="flex flex-col items-center gap-[1em]">
      <Dona partes={partes.map(([nombre, valor], i) => ({ nombre, valor, color: NPS[i]! }))} className="w-[75%] max-w-[18em]">
        <span className="display text-[5em] tabular-nums">
          {nps.valor > 0 ? "+" : ""}
          {nps.valor < 0 ? "-" : ""}
          <Numero valor={Math.abs(nps.valor)} />
        </span>
      </Dona>
      <Leyenda partes={partes.map(([nombre, n], i) => ({ nombre, color: NPS[i]!, texto: <Numero valor={n} /> }))} />
    </div>
  );
}

function Aspectos({ datos, contenidos, estado, cambiar }: Props) {
  const aspectos: Aspecto[] = contenidos.aspectos;
  const elegido = aspectos.find((a) => a.id === estado.pregunta && datos.aspectos[a.id]);

  if (elegido) {
    const r = datos.aspectos[elegido.id]!;
    const total = r.bajo + r.medio + r.alto;
    return (
      <div className="flex h-full flex-col justify-around gap-[1em] chico:h-auto">
        <button className="mono-label self-start !text-[1em] underline" onClick={() => cambiar({ pregunta: undefined })}>
          Todos los aspectos
        </button>
        <h2 className="text-[2.2em] font-extrabold leading-tight">{elegido.texto}</h2>
        <div className="grid min-h-0 flex-1 grid-cols-2 items-stretch gap-[2em] chico:grid-cols-1">
          <div className="flex items-center justify-center gap-[1.5em] text-[1.4em]">
            <Dona
              partes={[
                { nombre: "Mal (1 y 2)", valor: r.bajo, color: "var(--color-tierra)" },
                { nombre: "Regular (3)", valor: r.medio, color: "#f2c14e" },
                { nombre: "Bien (4 y 5)", valor: r.alto, color: "var(--color-accent)" },
              ]}
              grosor={22}
              className="w-[11em]"
            >
              <span className="display text-[2.4em] tabular-nums">
                <Numero valor={total} />
              </span>
              <span className="text-[0.8em]">notas</span>
            </Dona>
            <Leyenda
              partes={[
                { nombre: "Mal (1 y 2)", color: "var(--color-tierra)", texto: <Numero valor={r.bajo} /> },
                { nombre: "Regular (3)", color: "#f2c14e", texto: <Numero valor={r.medio} /> },
                { nombre: "Bien (4 y 5)", color: "var(--color-accent)", texto: <Numero valor={r.alto} /> },
              ]}
            />
          </div>
          <Columnas
            columnas={(contenidos.roles as Rol[]).map((rol) => {
              const nota = datos.por_rol.find((x) => x.rol === rol.id)?.aspectos?.[elegido.id];
              return {
                id: rol.id,
                etiqueta: nota === undefined ? `${rol.nombre}: pocas respuestas` : rol.nombre,
                texto: nota === undefined ? "–" : <Cifra texto={decimal(nota)} />,
                alto: (nota ?? 0) * 20,
                color: colorNota(nota ?? 0),
              };
            })}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col gap-[0.6em] chico:h-auto chico:overflow-x-auto">
      <p className="text-[1.4em]">Del peor al mejor, sobre 5. Tocá una columna para ver el detalle.</p>
      <div className="min-h-0 flex-1">
        <Columnas
          columnas={peores(datos, aspectos).map((a) => {
            const nota = datos.aspectos[a.id]!.promedio;
            return {
              id: a.id,
              etiqueta: a.nombre,
              texto: <Cifra texto={decimal(nota)} />,
              alto: nota * 20,
              color: colorNota(nota),
              elegir: () => cambiar({ pregunta: a.id }),
            };
          })}
        />
      </div>
    </div>
  );
}

const colorNota = (n: number) => (n < 2.8 ? "var(--color-tierra)" : n < 3.8 ? "#f2c14e" : "var(--color-accent)");

function PorCliente({ datos, contenidos }: Props) {
  return (
    <div className="flex h-full flex-col gap-[0.8em] chico:h-auto">
      <p className="text-[1.4em]">
        El promedio general dice <strong>{decimal(datos.satisfaccion)}</strong>. Mirá lo que esconde.
      </p>
      <div className="grid min-h-0 flex-1 grid-cols-3 gap-[1em] chico:grid-cols-1">
        {(contenidos.roles as Rol[]).map((rol, i) => {
          const g = datos.por_rol.find((x) => x.rol === rol.id);
          return (
            <Tarjeta key={rol.id} titulo={rol.nombre}>
              {!g || g.oculto ? (
                <p className="text-muted">Pocas respuestas en este grupo.</p>
              ) : (
                <div className="flex h-full flex-col justify-between gap-[0.6em]">
                  <p className={`flex items-baseline justify-between px-[0.8em] py-[0.3em] ${COLORES[i]}`}>
                    <span className="display text-[3em] leading-[1.15]! tabular-nums">
                      <Cifra texto={decimal(g.satisfaccion!)} />
                    </span>
                    <span className="text-[1.2em] font-bold">
                      NPS {g.nps!.valor > 0 ? "+" : ""}
                      {g.nps!.valor} · {g.n} resp.
                    </span>
                  </p>
                  {(contenidos.aspectos as Aspecto[]).map((a, j) => (
                    <Puntos key={a.id} etiqueta={a.nombre} nota={g.aspectos![a.id]!} desde={300 + j * 120} />
                  ))}
                </div>
              )}
            </Tarjeta>
          );
        })}
      </div>
    </div>
  );
}

/** Cinco puntos que se llenan según la nota; el último puede quedar a medias. */
function Puntos({ etiqueta, nota, desde }: { etiqueta: string; nota: number; desde: number }) {
  return (
    <div>
      <p className="flex justify-between gap-[0.5em]">
        <span className="truncate">{etiqueta}</span>
        <strong className="tabular-nums">
          <Cifra texto={decimal(nota)} />
        </strong>
      </p>
      <p className="flex gap-[0.35em]" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((i) => (
          <span
            key={i}
            className="pop block size-[1.15em] rounded-full"
            style={{
              background: `linear-gradient(90deg, ${colorNota(nota)} ${Math.max(0, Math.min(1, nota - i)) * 100}%, var(--color-warm) 0)`,
              ...atraso(desde + i * 90),
            }}
          />
        ))}
      </p>
    </div>
  );
}

function Comentarios({ datos, contenidos, estado, cambiar }: Props) {
  const roles: Rol[] = contenidos.roles;
  const visibles = datos.comentarios.filter((c) => !estado.ocultos.includes(c.id));
  const ocultos = datos.comentarios.length - visibles.length;
  return (
    <div className="flex h-full flex-col gap-[0.8em] chico:h-auto">
      <div className="min-h-0 flex-1 overflow-y-auto">
        {!visibles.length && <p className="text-[1.5em] text-muted">Todavía no hay comentarios para mostrar.</p>}
        <ul className="grid grid-cols-3 gap-[1em] chico:grid-cols-1">
          {visibles.map((c) => {
            const i = roles.findIndex((r) => r.id === c.rol);
            return (
              <li key={c.id} className="entra flex flex-col gap-[0.6em] border border-dashed border-muted p-[0.8em]" style={atraso(Math.min(visibles.indexOf(c), 12) * 150)}>
                <p className="flex-1 text-[1.35em] leading-snug break-words">“{c.texto}”</p>
                <p className="flex items-center justify-between gap-[0.5em]">
                  <span className={`px-[0.5em] font-bold ${COLORES[i] ?? ""}`}>{roles[i]?.nombre}</span>
                  <button className="mono-label underline" onClick={() => cambiar({ ocultos: [...estado.ocultos, c.id] })}>
                    Ocultar
                  </button>
                </p>
              </li>
            );
          })}
        </ul>
      </div>
      {ocultos > 0 && (
        <button className="self-start underline" onClick={() => cambiar({ ocultos: [] })}>
          {ocultos === 1 ? "1 comentario oculto" : `${ocultos} comentarios ocultos`} · volver a mostrar
        </button>
      )}
    </div>
  );
}

function Acciones({ datos, contenidos, estado }: Props) {
  const orden = peores(datos, contenidos.aspectos);
  const elegido = orden.find((a) => a.id === estado.pregunta);
  // El elegido desde la guía, o los dos peores.
  const mostrar = elegido ? [elegido] : orden.slice(0, 2);
  return (
    <div className={`grid h-full gap-[1.2em] chico:h-auto chico:grid-cols-1 ${elegido ? "" : "grid-cols-2"}`}>
      {mostrar.map((a, k) => {
        const accion = contenidos[`accion.${a.id}`];
        return (
          <section key={a.id} className="entra flex flex-col justify-center gap-[1em] border border-dashed border-muted p-[1.5em]" style={atraso(k * 250)}>
            <p className="flex items-baseline justify-between gap-[1em]">
              <span className="display text-[2.6em]">{a.nombre}</span>
              <span className="display text-[2.6em] text-tierra tabular-nums">{decimal(datos.aspectos[a.id]!.promedio)}</span>
            </p>
            <p className="text-[1.4em] font-bold leading-snug">{accion?.idea}</p>
            <ol className="flex flex-col gap-[0.6em]">
              {(accion?.acciones as string[] | undefined)?.map((t, i) => (
                <li key={t} className="entra flex gap-[0.8em] text-[1.35em] leading-snug" style={atraso(500 + k * 250 + i * 300)}>
                  <span className="flex size-[1.6em] shrink-0 items-center justify-center bg-accent font-extrabold text-[#14170f]">{i + 1}</span>
                  {t}
                </li>
              ))}
            </ol>
          </section>
        );
      })}
    </div>
  );
}

/** Cuántos respondieron de cada tipo, en la pantalla del QR. */
export function Reparto({ datos, contenidos }: Pick<Props, "datos" | "contenidos">) {
  return (
    <ul className="flex flex-col gap-[0.4em]">
      {(contenidos.roles as Rol[]).map((rol, i) => (
        <li key={rol.id} className={`flex justify-between gap-[1em] px-[0.8em] py-[0.2em] text-[1.3em] font-bold ${COLORES[i]}`}>
          {rol.nombre}{" "}
          <span className="tabular-nums">
            <Numero valor={datos.grupos[rol.id] ?? 0} />
          </span>
        </li>
      ))}
    </ul>
  );
}

export const VISTAS = [
  { id: "panorama", nombre: "Panorama", Vista: Panorama },
  { id: "aspectos", nombre: "Por aspecto", Vista: Aspectos },
  { id: "clientes", nombre: "Tipos de cliente", Vista: PorCliente },
  { id: "comentarios", nombre: "Comentarios", Vista: Comentarios },
  { id: "acciones", nombre: "Qué se pierde", Vista: Acciones },
];
