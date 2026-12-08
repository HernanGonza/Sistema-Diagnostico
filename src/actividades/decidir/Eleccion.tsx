// La carta para elegir. En la primera ronda solo se ven las ventas; en la segunda, todo.
import { useState } from "react";

import { Barra, MensajeError } from "../../core/marca/campos";
import { CATEGORIAS, completa, total, type Categoria, type Eleccion, type Producto } from "./estadisticas";

const pesos = (n: number) => `$${n.toLocaleString("es-AR")}`;

export function Carta({
  consigna,
  productos,
  valor,
  cambiar,
  conDatos = false,
  antes,
  enviando,
  error,
  enviar,
}: {
  consigna: string;
  productos: Producto[];
  valor: Eleccion;
  cambiar: (e: Eleccion) => void;
  conDatos?: boolean;
  /** Lo elegido en la primera ronda, como referencia. */
  antes?: Eleccion;
  enviando: boolean;
  error: string;
  enviar: () => void;
}) {
  const [aviso, setAviso] = useState("");

  const tocar = (id: string, categoria: Categoria, cupo: number) => {
    const puesta = valor[categoria].includes(id);
    if (!puesta && valor[categoria].length >= cupo) {
      setAviso(`Ya elegiste ${cupo}. Quitá uno para cambiar.`);
      return;
    }
    setAviso("");
    // Cada producto va en una sola categoría.
    const limpia = Object.fromEntries(CATEGORIAS.map((c) => [c.id, valor[c.id].filter((x) => x !== id)])) as Eleccion;
    if (!puesta) limpia[categoria] = [...limpia[categoria], id];
    cambiar(limpia);
  };

  return (
    <>
      <div className="flex flex-1 flex-col gap-4 px-5 py-6">
        <p className="text-lg leading-snug font-bold">{consigna}</p>
        <p className="text-sm text-muted">Elegí 2 que no pueden faltar, 2 para promocionar y 1 para sacar de la carta.</p>
        {conDatos && <p className="text-sm text-muted">La ganancia es el precio menos lo que cuesta venderlo. Todavía no descuenta alquiler, luz ni sueldos.</p>}
        <ul className="flex flex-col gap-3">
          {productos.map((p) => {
            const previa = CATEGORIAS.find((c) => antes?.[c.id].includes(p.id));
            return (
              <li key={p.id} className="border border-dashed border-ink/50 p-3">
                <p className="flex items-baseline justify-between gap-3">
                  <span className="text-lg font-extrabold">{p.nombre}</span>
                  <span className="shrink-0 text-sm">
                    <strong>{p.vendidos}</strong> vendidos
                  </span>
                </p>
                {conDatos && (
                  <>
                    <p className="mt-1 text-sm">
                      Ganancia: {pesos(p.ganancia)} por unidad · <strong>{pesos(total(p))} en el mes</strong>
                    </p>
                    <p className="mt-1 text-sm text-muted">{p.dato}</p>
                    {previa && <p className="mono-label mt-1">Antes: {previa.nombre}</p>}
                  </>
                )}
                <div className="mt-2 grid grid-cols-[1.25fr_1.1fr_0.8fr] gap-1.5">
                  {CATEGORIAS.map((c) => {
                    const marcada = valor[c.id].includes(p.id);
                    return (
                      <button
                        type="button"
                        key={c.id}
                        aria-pressed={marcada}
                        aria-label={`${p.nombre}: ${c.nombre}`}
                        onClick={() => tocar(p.id, c.id, c.cupo)}
                        className={`min-h-11 border px-1 text-xs leading-tight font-bold ${
                          marcada ? `border-ink ${c.color}` : "border-dashed border-ink/60"
                        }`}
                      >
                        {c.nombre}
                      </button>
                    );
                  })}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      <Barra>
        <p className="flex justify-between gap-2 text-sm font-bold" role="status">
          {CATEGORIAS.map((c) => (
            <span key={c.id} className={valor[c.id].length === c.cupo ? "text-impact" : ""}>
              {c.nombre} {valor[c.id].length}/{c.cupo}
            </span>
          ))}
        </p>
        <MensajeError texto={aviso || error} />
        <button
          type="button"
          className="btn-solid w-full"
          disabled={enviando}
          onClick={() => (completa(valor) ? enviar() : setAviso("Todavía te faltan elecciones."))}
        >
          {enviando ? "Enviando…" : "Confirmar"}
        </button>
      </Barra>
    </>
  );
}
