// Vistas que se proyectan. Los tamaños van en "em": la pantalla del presentador escala la letra base.
import type { PropsVista } from "../../core/admin/panel";
import { Barra, Tarjeta } from "../diagnostico/Tablero";
import { COLORES, colorDeNota, decimal, peores, type Aspecto, type Estadisticas, type Nps, type Rol } from "./estadisticas";

type Props = PropsVista<Estadisticas>;

function Panorama({ datos, contenidos }: Props) {
  const flojo = peores(datos, contenidos.aspectos)[0]!;
  return (
    <div className="grid h-full grid-cols-3 gap-[1em] chico:h-auto chico:grid-cols-1">
      <Tarjeta titulo="Satisfacción general">
        <div className="flex h-full flex-col items-center justify-center text-center">
          <p className="display text-[8em] leading-[1.15]! tabular-nums">{decimal(datos.satisfaccion)}</p>
          <p className="text-[1.4em]">sobre 5</p>
          <p className="mt-[1em] text-[1.4em]">
            <strong>{datos.conformes}%</strong> de las notas son 4 o 5
          </p>
        </div>
      </Tarjeta>
      <Tarjeta titulo="¿Nos recomiendan? (NPS)">
        <div className="flex h-full flex-col justify-center gap-[1.2em]">
          <p className="display text-center text-[7em] tabular-nums">
            {datos.nps.valor > 0 ? "+" : ""}
            {datos.nps.valor}
          </p>
          <Recomendacion nps={datos.nps} />
          <p className="text-muted">Porcentaje de promotores (9 y 10) menos detractores (0 a 6). Va de -100 a +100.</p>
        </div>
      </Tarjeta>
      <Tarjeta titulo="Lo que más duele">
        <div className="flex h-full flex-col items-center justify-center gap-[0.8em] text-center">
          <p className="display text-[2.8em] text-tierra">{flojo.nombre}</p>
          <p className="display text-[5em] leading-[1.15]! tabular-nums">{decimal(datos.aspectos[flojo.id]!.promedio)}</p>
          <p className="text-[1.3em]">sobre 5</p>
        </div>
      </Tarjeta>
    </div>
  );
}

function Recomendacion({ nps }: { nps: Nps }) {
  const total = nps.promotores + nps.pasivos + nps.detractores;
  const partes = [
    ["Promotores", nps.promotores, COLORES[0]],
    ["Pasivos", nps.pasivos, COLORES[1]],
    ["Detractores", nps.detractores, COLORES[2]],
  ] as const;
  return (
    <div>
      <div className="flex h-[2.4em] overflow-hidden bg-warm">
        {partes.map(([nombre, n, color]) => (
          <span
            key={nombre}
            title={`${nombre}: ${n}`}
            className={`flex items-center justify-center overflow-hidden font-extrabold transition-[width] duration-700 ${color}`}
            style={{ width: `${(n / total) * 100}%` }}
          >
            {n > 0 && n}
          </span>
        ))}
      </div>
      <ul className="mt-[0.5em] flex flex-wrap gap-[1em]">
        {partes.map(([nombre, , color]) => (
          <li key={nombre} className="flex items-center gap-[0.4em]">
            <span className={`size-[0.9em] ${color}`} /> {nombre}
          </li>
        ))}
      </ul>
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
        <div className="flex h-[3.2em] overflow-hidden bg-warm">
          {[
            ["Mal (1 y 2)", r.bajo, COLORES[2]],
            ["Regular (3)", r.medio, COLORES[1]],
            ["Bien (4 y 5)", r.alto, COLORES[0]],
          ].map(([nombre, n, color]) => (
            <span
              key={nombre}
              title={`${nombre}: ${n}`}
              className={`flex items-center justify-center overflow-hidden font-extrabold whitespace-nowrap ${color}`}
              style={{ width: `${(Number(n) / total) * 100}%` }}
            >
              {Number(n) / total >= 0.18 ? `${nombre}: ${n}` : Number(n) > 0 && n}
            </span>
          ))}
        </div>
        <div className="flex flex-col gap-[0.8em] text-[1.5em]">
          {(contenidos.roles as Rol[]).map((rol) => {
            const nota = datos.por_rol.find((x) => x.rol === rol.id)?.aspectos?.[elegido.id];
            return nota === undefined ? (
              <p key={rol.id} className="text-muted">
                {rol.nombre}: pocas respuestas
              </p>
            ) : (
              <Barra key={rol.id} etiqueta={rol.nombre} valor={decimal(nota)} ancho={nota * 20} />
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col justify-around chico:h-auto chico:gap-5">
      {peores(datos, aspectos).map((a) => {
        const nota = datos.aspectos[a.id]!.promedio;
        return (
          <button key={a.id} className="text-left" onClick={() => cambiar({ pregunta: a.id })}>
            <span className="flex justify-between text-[1.7em] font-extrabold">
              {a.nombre} <span className="tabular-nums">{decimal(nota)}</span>
            </span>
            <span className="block h-[1.8em] bg-warm">
              <span className={`block h-full transition-[width] duration-700 ${colorDeNota(nota)}`} style={{ width: `${nota * 20}%` }} />
            </span>
          </button>
        );
      })}
    </div>
  );
}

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
                    <span className="display text-[3em] leading-[1.15]! tabular-nums">{decimal(g.satisfaccion!)}</span>
                    <span className="text-[1.2em] font-bold">
                      NPS {g.nps!.valor > 0 ? "+" : ""}
                      {g.nps!.valor} · {g.n} resp.
                    </span>
                  </p>
                  {(contenidos.aspectos as Aspecto[]).map((a) => (
                    <Barra key={a.id} etiqueta={a.nombre} valor={decimal(g.aspectos![a.id]!)} ancho={g.aspectos![a.id]! * 20} />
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
              <li key={c.id} className="flex flex-col gap-[0.6em] border border-dashed border-muted p-[0.8em]">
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
      {mostrar.map((a) => {
        const accion = contenidos[`accion.${a.id}`];
        return (
          <section key={a.id} className="flex flex-col justify-center gap-[1em] border border-dashed border-muted p-[1.5em]">
            <p className="flex items-baseline justify-between gap-[1em]">
              <span className="display text-[2.6em]">{a.nombre}</span>
              <span className="display text-[2.6em] text-tierra tabular-nums">{decimal(datos.aspectos[a.id]!.promedio)}</span>
            </p>
            <p className="text-[1.4em] font-bold leading-snug">{accion?.idea}</p>
            <ol className="flex flex-col gap-[0.6em]">
              {(accion?.acciones as string[] | undefined)?.map((t, i) => (
                <li key={t} className="flex gap-[0.8em] text-[1.35em] leading-snug">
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
          {rol.nombre} <span className="tabular-nums">{datos.grupos[rol.id] ?? 0}</span>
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
  { id: "acciones", nombre: "Qué hacer", Vista: Acciones },
];
