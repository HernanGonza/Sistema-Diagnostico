// Qué muestra el panel según el tipo de evento. Para sumar una actividad: una entrada acá.
import type { ComponentType } from "react";

import { DIMENSIONES, FRENTES, nombreDe, ordenar } from "../../actividades/diagnostico/estadisticas";
import { VISTAS as VISTAS_DIAGNOSTICO } from "../../actividades/diagnostico/Tablero";
import { Temario as TemarioDiagnostico } from "../../actividades/diagnostico/Temario";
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
  vistas: { id: string; nombre: string; Vista: ComponentType<PropsVista> }[];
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
    nombre: "Diagnóstico digital",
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
    }),
  },
  satisfaccion: {
    nombre: "Satisfacción de clientes",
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
};
