import { useCallback, useEffect, useRef, useState } from "react";

import { leerContenidos, supabase, type EventoAdmin } from "./supabase";

export type Filtros = { rubro?: string; empleados?: string; localidad?: string; rol?: string };
export type Estado = { vista: string; frente?: string; pregunta?: string; filtros: Filtros; vistos: string[]; ocultos: string[]; inicio?: number; ronda2?: boolean; paso?: number };

const INICIAL: Estado = { vista: "diapo", filtros: {}, vistos: [], ocultos: [] };
const completar = (e: unknown): Estado => ({ ...INICIAL, ...(e as Partial<Estado> | null) });

/**
 * Evento, contenidos y estado de la proyección. El estado se guarda en el evento (sobrevive a recargas)
 * y se avisa por un canal privado: así el celular del capacitador maneja el proyector.
 */
export function usePresentacion(id: string) {
  const [evento, setEvento] = useState<EventoAdmin | null>();
  const [contenidos, setContenidos] = useState<Record<string, any>>();
  const [estado, setEstado] = useState<Estado>(INICIAL);
  const actual = useRef(INICIAL);
  const canal = useRef<ReturnType<typeof supabase.channel>>(undefined);

  const aplicar = useCallback((e: Estado) => {
    actual.current = e;
    setEstado(e);
  }, []);

  const recargar = useCallback(async () => {
    const { data } = await supabase.from("eventos").select("*").eq("id", id).maybeSingle();
    setEvento(data);
    if (data) {
      aplicar(completar(data.estado_presentacion));
      setContenidos(await leerContenidos(data.actividad));
    }
  }, [id, aplicar]);

  useEffect(() => {
    let activo = true;
    recargar();
    (async () => {
      const tema = `presentacion:${id}`;
      for (const viejo of supabase.getChannels().filter((c) => c.topic === `realtime:${tema}`)) {
        await supabase.removeChannel(viejo);
      }
      await supabase.realtime.setAuth();
      if (!activo) return;
      canal.current = supabase
        .channel(tema, { config: { private: true } })
        .on("broadcast", { event: "estado" }, ({ payload }) => aplicar(completar(payload)))
        .subscribe((s) => {
          if (activo && s === "SUBSCRIBED") recargar();
        });
    })();
    // El celular se duerme: al volver, se pide el estado actual.
    const alVolver = () => document.visibilityState === "visible" && recargar();
    document.addEventListener("visibilitychange", alVolver);
    return () => {
      activo = false;
      document.removeEventListener("visibilitychange", alVolver);
      if (canal.current) supabase.removeChannel(canal.current);
      canal.current = undefined;
    };
  }, [id, recargar, aplicar]);

  const cambiar = useCallback(
    (cambio: Partial<Estado>) => {
      const nuevo = { ...actual.current, ...cambio };
      aplicar(nuevo);
      canal.current?.send({ type: "broadcast", event: "estado", payload: nuevo });
      supabase
        .from("eventos")
        .update({ estado_presentacion: nuevo })
        .eq("id", id)
        .then(({ error }) => error && console.error("No se guardó el estado", error.message));
    },
    [id, aplicar],
  );

  return { evento, contenidos, estado, cambiar };
}

/**
 * Estadísticas en vivo: se recalculan con cada respuesta nueva (como mucho una vez por segundo).
 * Si se cae el tiempo real, consulta cada 10 segundos.
 */
export function useEstadisticas<T>(id: string, filtros: Filtros) {
  const [datos, setDatos] = useState<T>();
  const [reconectando, setReconectando] = useState(false);
  const clave = JSON.stringify(filtros);
  const pedir = useRef<() => void>(() => {});
  const turno = useRef(0);

  useEffect(() => {
    pedir.current = async () => {
      const mio = ++turno.current;
      const { data, error } = await supabase.rpc("estadisticas_evento", { p_evento_id: id, p_filtros: JSON.parse(clave) });
      if (mio !== turno.current) return; // llegó una consulta más nueva
      if (error) setReconectando(true);
      else setDatos(data as T);
    };
    pedir.current();
  }, [id, clave]);

  useEffect(() => {
    let activo = true;
    let canal: ReturnType<typeof supabase.channel> | undefined;
    let espera: ReturnType<typeof setTimeout> | undefined;
    let sondeo: ReturnType<typeof setInterval> | undefined;
    const sondear = () => {
      setReconectando(true);
      sondeo ??= setInterval(() => pedir.current(), 10000);
    };
    (async () => {
      await supabase.realtime.setAuth();
      if (!activo) return;
      canal = supabase
        .channel(`respuestas:${id}:${Math.random().toString(36).slice(2)}`)
        .on(
          "postgres_changes",
          // También las modificaciones: la segunda ronda completa una respuesta que ya existe.
          { event: "*", schema: "public", table: "respuestas", filter: `evento_id=eq.${id}` },
          () => {
            espera ??= setTimeout(() => {
              espera = undefined;
              pedir.current();
            }, 1000);
          },
        )
        .subscribe((s) => {
          if (!activo) return;
          if (s !== "SUBSCRIBED") return sondear();
          clearInterval(sondeo);
          sondeo = undefined;
          setReconectando(false);
          pedir.current();
        });
    })();
    return () => {
      activo = false;
      clearTimeout(espera);
      clearInterval(sondeo);
      if (canal) supabase.removeChannel(canal);
    };
  }, [id]);

  return { datos, reconectando };
}
