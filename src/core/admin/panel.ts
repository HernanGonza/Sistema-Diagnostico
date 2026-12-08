// Qué muestra el panel según el tipo de evento. Para sumar una actividad: una entrada acá.
import type { ComponentType } from "react";

import { DIMENSIONES, FRENTES, masFaltan, nombreDe, ordenar, porcentaje } from "../../actividades/diagnostico/estadisticas";
import { VISTAS as VISTAS_DIAGNOSTICO } from "../../actividades/diagnostico/Tablero";
import { Temario as TemarioDiagnostico } from "../../actividades/diagnostico/Temario";
import { masVotado, type Producto } from "../../actividades/decidir/estadisticas";
import { VISTAS as VISTAS_DECIDIR } from "../../actividades/decidir/Tablero";
import { Temario as TemarioDecidir } from "../../actividades/decidir/Temario";
import { decimal, peores, type PorRol } from "../../actividades/satisfaccion/estadisticas";
import { Reparto, VISTAS as VISTAS_SATISFACCION } from "../../actividades/satisfaccion/Tablero";
import { Temario as TemarioSatisfaccion } from "../../actividades/satisfaccion/Temario";
import type { Estado, Filtros } from "./presentacion";
import { pesos } from "./supabase";

export type PropsVista<D = any> = {
  datos: D;
  contenidos: Record<string, any>;
  estado: Estado;
  cambiar: (c: Partial<Estado>) => void;
};

type Panel = {
  nombre: string;
  /** Color de la etiqueta, para distinguir los eventos de un vistazo. */
  color: string;
  /** Demo: herramienta de los presentadores arriba de la vista, haya o no respuestas. */
  vistas: { id: string; nombre: string; Vista: ComponentType<PropsVista>; Demo?: ComponentType<{ localidad: string | null }> }[];
  Temario: ComponentType<PropsVista>;
  filtros: {
    id: keyof Filtros;
    nombre: string;
    /** Valores presentes en la sala → opciones [valor, texto] ya ordenadas. */
    opciones: (contenidos: Record<string, any>, valores: string[]) => [string, string][];
  }[];
  contador: [string, string];
  /** Datos de la sala que el guion escribe donde dice {clave}. */
  datosGuion: (datos: any, contenidos: Record<string, any>) => Record<string, string>;
  /** Detalle extra en la pantalla del QR. */
  Recepcion?: ComponentType<{ datos: any; contenidos: Record<string, any> }>;
};

export const paneles: Record<string, Panel> = {
  diagnostico: {
    nombre: "¿Qué tan digital es tu negocio?",
    color: "bg-accent text-[#14170f]",
    vistas: VISTAS_DIAGNOSTICO,
    Temario: TemarioDiagnostico,
    filtros: DIMENSIONES.map(([id, nombre]) => ({
      id,
      nombre,
      opciones: (c, valores) => ordenar(c, id, valores).map((v) => [v, nombreDe(c, id, v)]),
    })),
    contador: ["negocio ya respondió", "negocios ya respondieron"],
    datosGuion: (d, c) => ({
      indice: String(d.indice),
      frente: String(c.frentes[[...FRENTES].sort((a, b) => d.frentes[a] - d.frentes[b])[0]!]).toLowerCase(),
      costo: pesos.format(d.costos.total),
      horas: d.costos.horas.toLocaleString("es-AR"),
      ...(d.busqueda
        ? {
            no_aparecen: `${porcentaje(d.busqueda.rubro.no, d.busqueda.total)}%`,
            ...(d.busqueda.con_ficha ? { incompletas: `${porcentaje(d.busqueda.incompletas, d.busqueda.con_ficha)}%` } : {}),
            ...(masFaltan(d.busqueda, c.busqueda)[0]!.n ? { falta_mas: masFaltan(d.busqueda, c.busqueda)[0]!.nombre.toLowerCase() } : {}),
          }
        : {}),
    }),
  },
  satisfaccion: {
    nombre: "Qué piensan tus clientes",
    color: "bg-ink text-background",
    vistas: VISTAS_SATISFACCION,
    Temario: TemarioSatisfaccion,
    filtros: [
      {
        id: "rol",
        nombre: "Tipo de cliente",
        // En el orden de los roles, no en el de llegada.
        opciones: (c, valores) =>
          (c.roles as { id: string; nombre: string }[]).filter((r) => valores.includes(r.id)).map((r) => [r.id, r.nombre]),
      },
    ],
    contador: ["cliente ya respondió", "clientes ya respondieron"],
    datosGuion: (d, c) => {
      const flojo = peores(d, c.aspectos)[0]!;
      const malo = (d.por_rol as PorRol[]).find((x) => x.rol === "insatisfecho");
      return {
        promedio: decimal(d.satisfaccion),
        nps: (d.nps.valor > 0 ? "+" : "") + d.nps.valor,
        aspecto: flojo.nombre.toLowerCase(),
        nota: decimal(d.aspectos[flojo.id].promedio),
        ...(malo?.satisfaccion !== undefined ? { insatisfecho: decimal(malo.satisfaccion) } : {}),
      };
    },
    Recepcion: Reparto,
  },
  decidir: {
    nombre: "Qué te deja ganancia",
    color: "bg-tierra text-white",
    vistas: VISTAS_DECIDIR,
    Temario: TemarioDecidir,
    filtros: [],
    contador: ["persona ya decidió", "personas ya decidieron"],
    datosGuion: (d, c) => {
      const productos: Producto[] = c.productos;
      const nombre = (p?: Producto) => p?.nombre.toLowerCase();
      const valores: Record<string, string | undefined> = {
        falta1: nombre(masVotado(d.r1, "falta", productos)),
        sacar1: nombre(masVotado(d.r1, "sacar", productos)),
        promocionar2: nombre(masVotado(d.r2, "promocionar", productos)),
        cambiaron: d.r2 ? `${porcentaje(d.cambiaron, d.total2)}%` : undefined,
        cambios: d.r2 ? d.cambios.toLocaleString("es-AR") : undefined,
      };
      for (const [id, r] of Object.entries<{ no: number }>(d.propio ?? {})) valores[`no_${id}`] = `${porcentaje(r.no, d.total_propio)}%`;
      return Object.fromEntries(Object.entries(valores).filter(([, v]) => v !== undefined)) as Record<string, string>;
    },
  },
};
