import { lazy, type ComponentType, type LazyExoticComponent } from "react";

export type Evento = { slug: string; nombre: string; abierto: boolean; actividad: string; es_prueba: boolean };

type Actividad = {
  Formulario: LazyExoticComponent<ComponentType<{ evento: Evento }>>;
  /* Cada informe define la forma de sus datos. */
  Informe: LazyExoticComponent<ComponentType<{ datos: any }>>;
};

/** Para sumar una actividad (ej. satisfacción de clientes): una carpeta nueva y una línea acá. */
export const actividades: Record<string, Actividad> = {
  diagnostico: {
    Formulario: lazy(() => import("./diagnostico/Formulario")),
    Informe: lazy(() => import("./diagnostico/Informe")),
  },
};
