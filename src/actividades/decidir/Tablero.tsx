// Vistas que se proyectan. Los tamaños van en "em": la pantalla del presentador escala la letra base.
import type { PropsVista } from "../../core/admin/panel";
import type { Estado } from "../../core/admin/presentacion";
import { pesos } from "../../core/admin/supabase";
import { porcentaje } from "../diagnostico/estadisticas";
import { Barra, Tarjeta } from "../diagnostico/Tablero";
import { CATEGORIAS, NIVELES, total, type Estadisticas, type PreguntaPropia, type Producto, type Votos } from "./estadisticas";

type Props = PropsVista<Estadisticas>;

export function BotonRonda2({ estado, cambiar }: { estado: Estado; cambiar: (c: Partial<Estado>) => void }) {
  return estado.ronda2 ? (
    <p className="flex flex-wrap items-center gap-3 font-extrabold text-impact">
      Segunda ronda habilitada
      <button className="text-sm font-normal text-muted underline" onClick={() => cambiar({ ronda2: false })}>
        Volver a cerrarla
      </button>
    </p>
  ) : (
    <button className="btn-solid" onClick={() => cambiar({ ronda2: true, vista: "ronda2", pregunta: undefined })}>
      Habilitar segunda ronda
    </button>
  );
}

function Reparto({ votos, productos, base }: { votos: Votos; productos: Producto[]; base: number }) {
  return (
    <div className="grid min-h-0 flex-1 grid-cols-3 gap-[1em] chico:grid-cols-1">
      {CATEGORIAS.map((c) => {
        const v = votos[c.id] ?? {};
        const filas = productos.filter((p) => v[p.id]).sort((a, b) => v[b.id]! - v[a.id]!);
        return (
          <Tarjeta key={c.id} titulo={c.titulo}>
            <div className="flex flex-col gap-[0.5em]">
              {filas.slice(0, 7).map((p) => (
                <Barra key={p.id} etiqueta={p.nombre} valor={`${porcentaje(v[p.id]!, base)}%`} ancho={porcentaje(v[p.id]!, base)} />
              ))}
            </div>
          </Tarjeta>
        );
      })}
    </div>
  );
}

function Ronda1({ datos, contenidos, estado, cambiar }: Props) {
  return (
    <div className="flex h-full flex-col gap-[0.8em] chico:h-auto">
      <p className="text-[1.3em]">Decidiendo solo con las ventas. Porcentaje de la sala que eligió cada producto.</p>
      <Reparto votos={datos.r1} productos={contenidos.productos} base={datos.total} />
      <div className="flex justify-end">
        <BotonRonda2 estado={estado} cambiar={cambiar} />
      </div>
    </div>
  );
}

function Ronda2({ datos, contenidos, estado, cambiar }: Props) {
  if (!datos.r2)
    return (
      <div className="flex h-full flex-col items-center justify-center gap-[1.5em] text-center">
        <p className="display text-[2.6em]">{estado.ronda2 ? "Respondiendo la segunda ronda" : "La segunda ronda está cerrada"}</p>
        {estado.ronda2 && (
          <p className="text-[1.8em]">
            {datos.total2} de {datos.total} ya terminaron
          </p>
        )}
        <BotonRonda2 estado={estado} cambiar={cambiar} />
      </div>
    );
  return (
    <div className="flex h-full flex-col gap-[0.8em] chico:h-auto">
      <p className="text-[1.3em]">
        Con todos los datos a la vista. {datos.total2} de {datos.total} ya decidieron.
      </p>
      <Reparto votos={datos.r2} productos={contenidos.productos} base={datos.total2} />
    </div>
  );
}

function Cambios({ datos, contenidos }: Props) {
  if (!datos.r2)
    return <p className="display flex h-full items-center justify-center text-center text-[2.4em]">Esperando la segunda ronda</p>;
  const productos: Producto[] = contenidos.productos;
  const antes = (c: "falta" | "promocionar" | "sacar", id: string) => porcentaje(datos.r1[c]?.[id] ?? 0, datos.total);
  const despues = (c: "falta" | "promocionar" | "sacar", id: string) => porcentaje(datos.r2![c]?.[id] ?? 0, datos.total2);
  return (
    <div className="grid h-full grid-cols-[1fr_2fr] gap-[1em] chico:h-auto chico:grid-cols-1">
      <div className="flex flex-col justify-around bg-ink p-[1.5em] text-center text-background">
        <div>
          <p className="display text-[6em] leading-[1.15]! text-accent tabular-nums">{porcentaje(datos.cambiaron!, datos.total2)}%</p>
          <p className="text-[1.4em]">cambió al menos una decisión</p>
        </div>
        <div>
          <p className="display text-[4em] leading-[1.15]! tabular-nums">{datos.cambios!.toLocaleString("es-AR")}</p>
          <p className="text-[1.3em]">decisiones de 5, en promedio</p>
        </div>
      </div>
      <div className="grid min-h-0 grid-cols-3 gap-[0.8em] chico:grid-cols-1">
        {CATEGORIAS.map((c) => {
          const filas = productos
            .map((p) => ({ ...p, a: antes(c.id, p.id), d: despues(c.id, p.id) }))
            .filter((p) => p.a !== p.d)
            .sort((x, y) => Math.abs(y.d - y.a) - Math.abs(x.d - x.a))
            .slice(0, 5);
          return (
            <Tarjeta key={c.id} titulo={c.titulo}>
              <ul className="flex flex-col gap-[0.8em]">
                {filas.map((p) => (
                  <li key={p.id}>
                    <p className="truncate">{p.nombre}</p>
                    <p className="text-[1.3em] tabular-nums">
                      {p.a}% → <strong className={p.d > p.a ? "text-impact" : "text-tierra"}>{p.d}%</strong>
                    </p>
                  </li>
                ))}
                {!filas.length && <li className="text-muted">Sin cambios.</li>}
              </ul>
            </Tarjeta>
          );
        })}
      </div>
    </div>
  );
}

function Numeros({ contenidos }: Props) {
  const filas = [...(contenidos.productos as Producto[])].sort((a, b) => total(b) - total(a));
  const maximo = Math.max(1, ...filas.map((p) => total(p) + (p.arrastra ?? 0)));
  const columnas = "grid grid-cols-[minmax(0,2fr)_1fr_1fr_minmax(0,3fr)] items-center gap-[0.8em]";
  return (
    <div className="flex h-full flex-col justify-around chico:h-auto chico:gap-2">
      <p className={`${columnas} mono-label !text-[0.8em]`}>
        <span>Producto</span>
        <span className="text-right">Vendidos</span>
        <span className="text-right">Por unidad</span>
        <span>Ganancia del mes</span>
      </p>
      {filas.map((p) => (
        <div key={p.id} className={columnas}>
          <span className="min-w-0">
            <span className="block truncate font-extrabold">{p.nombre}</span>
            {!!p.arrastra && <span className="block truncate text-[0.75em] text-impact">+ {pesos.format(p.arrastra)} en adicionales</span>}
          </span>
          <span className="text-right tabular-nums">{p.vendidos}</span>
          <span className="text-right tabular-nums">{pesos.format(p.ganancia)}</span>
          <span className="flex items-center gap-[0.5em]">
            <span className="flex h-[1.1em] flex-1 bg-warm">
              <span className="block h-full bg-accent" style={{ width: `${(total(p) / maximo) * 100}%` }} />
              {!!p.arrastra && <span className="block h-full bg-accent/40" style={{ width: `${(p.arrastra / maximo) * 100}%` }} />}
            </span>
            <strong className="w-[5.5em] text-right tabular-nums">{pesos.format(total(p))}</strong>
          </span>
        </div>
      ))}
    </div>
  );
}

function Lecturas({ contenidos, estado, cambiar }: Props) {
  const productos: Producto[] = contenidos.productos;
  const p = productos.find((x) => x.id === estado.pregunta);
  if (!p)
    return (
      <div className="flex h-full flex-col gap-[1em] chico:h-auto">
        <p className="text-[1.4em]">¿Qué mostraban los datos de cada uno?</p>
        <div className="grid flex-1 grid-cols-5 gap-[0.8em] chico:grid-cols-2">
          {productos.map((x) => (
            <button key={x.id} className="border border-dashed border-muted p-[0.5em] text-[1.3em] font-extrabold" onClick={() => cambiar({ pregunta: x.id })}>
              {x.nombre}
            </button>
          ))}
        </div>
      </div>
    );
  return (
    <div className="flex h-full flex-col justify-around gap-[1em] chico:h-auto">
      <button className="mono-label self-start !text-[1em] underline" onClick={() => cambiar({ pregunta: undefined })}>
        Todos los productos
      </button>
      <h2 className="display text-[3.6em]">{p.nombre}</h2>
      <div className="flex flex-wrap gap-[2em] text-[1.5em]">
        <p>
          <strong>{p.vendidos}</strong> vendidos
        </p>
        <p>
          <strong>{pesos.format(p.ganancia)}</strong> por unidad
        </p>
        <p>
          <strong>{pesos.format(total(p))}</strong> en el mes
        </p>
        {!!p.arrastra && (
          <p className="text-impact">
            <strong>+ {pesos.format(p.arrastra)}</strong> en adicionales
          </p>
        )}
      </div>
      <p className="text-[1.5em] text-muted">{p.dato}</p>
      <p className="bg-ink p-[1em] text-[2em] font-bold leading-snug text-background">{contenidos[`lectura.${p.id}`]?.lectura}</p>
    </div>
  );
}

function Negocio({ datos, contenidos }: Props) {
  if (!datos.propio)
    return <p className="display flex h-full items-center justify-center text-center text-[2.4em]">Aparece al terminar la segunda ronda</p>;
  const base = datos.total_propio!;
  return (
    <div className="flex h-full flex-col gap-[1em] chico:h-auto">
      <p className="text-[1.4em]">Ahora, en el negocio de cada uno. {base} respuestas.</p>
      <div className="grid min-h-0 flex-1 grid-cols-3 gap-[1em] chico:grid-cols-1">
        {(contenidos.propio.preguntas as PreguntaPropia[]).map((p) => {
          const r = datos.propio![p.id]!;
          return (
            <div key={p.id} className="flex flex-col justify-between gap-[1em] border border-dashed border-muted p-[1em]">
              <p className="text-[1.3em] font-extrabold leading-snug">{p.texto}</p>
              <p className="text-center">
                <span className="display block text-[5em] leading-[1.15]! text-tierra tabular-nums">{porcentaje(r.no, base)}%</span>
                <span className="text-[1.2em]">respondió que no</span>
              </p>
              <div className="flex flex-col gap-[0.4em]">
                {NIVELES.map((n) => (
                  <Barra key={n.id} etiqueta={n.nombre} valor={`${porcentaje(r[n.id], base)}%`} ancho={porcentaje(r[n.id], base)} />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export const VISTAS = [
  { id: "ronda1", nombre: "Primera ronda", Vista: Ronda1 },
  { id: "ronda2", nombre: "Segunda ronda", Vista: Ronda2 },
  { id: "cambios", nombre: "Qué cambió", Vista: Cambios },
  { id: "numeros", nombre: "Los números", Vista: Numeros },
  { id: "lecturas", nombre: "Producto por producto", Vista: Lecturas },
  { id: "negocio", nombre: "En tu negocio", Vista: Negocio },
];
