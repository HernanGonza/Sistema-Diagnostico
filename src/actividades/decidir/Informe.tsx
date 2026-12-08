// Pantalla de espera: consulta cada pocos segundos y abre la segunda ronda cuando el capacitador la habilita.
import { useEffect, useState } from "react";
import { useParams } from "react-router";

import { guardar, leer } from "../../core/almacen";
import { ErrorApi, rpc } from "../../core/api";
import { Bauhaus, palettes } from "../../core/marca/bauhaus";
import { Cargando, Pagina } from "../../core/marca/Pagina";
import { Carta } from "./Eleccion";
import { VACIA, type Eleccion, type Nivel, type Producto, type Propio } from "./estadisticas";
import { PasoPropio } from "./PasoPropio";

type Datos = { completa: boolean; habilitada: boolean; abierto: boolean; r1: Eleccion; cambios: number | null; cierre: string };
type Contenido = { textos: { consigna2: string; espera: string }; productos: Producto[]; propio: Propio };

const CADA = 4000;

export default function Informe({ datos: iniciales }: { datos: Datos }) {
  const { token = "" } = useParams();
  const clave = `tacuara:ronda2:${token}`;
  const [datos, setDatos] = useState(iniciales);
  const [contenido, setContenido] = useState<Contenido>();
  const [r2, setR2] = useState<Eleccion>(() => leer<Eleccion>(clave) ?? VACIA);
  const [propio, setPropio] = useState<Record<string, Nivel>>(() => leer(`${clave}:propio`) ?? {});
  const [enPropio, setEnPropio] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    document.title = "Qué te deja ganancia · Tacuara";
    let activo = true;
    const pedir = () =>
      rpc<Contenido>("contenido_publico", { p_actividad: "decidir" }).then(
        (c) => activo && setContenido(c),
        () => activo && setTimeout(pedir, CADA),
      );
    pedir();
    return () => {
      activo = false;
    };
  }, []);

  // Solo mientras se espera: al abrirse la ronda o terminar, se deja de consultar.
  const esperando = !datos.completa && !datos.habilitada && datos.abierto;
  useEffect(() => {
    if (!esperando) return;
    let activo = true;
    let reloj: ReturnType<typeof setTimeout>;
    // Con mala señal, la consulta siguiente espera a que termine la anterior.
    const consultar = async () => {
      clearTimeout(reloj);
      const d = await rpc<Datos | null>("obtener_informe", { p_token: token }).catch(() => null);
      if (!activo) return;
      if (d) setDatos(d);
      clearTimeout(reloj);
      reloj = setTimeout(consultar, CADA);
    };
    reloj = setTimeout(consultar, CADA);
    const alVolver = () => document.visibilityState === "visible" && consultar();
    document.addEventListener("visibilitychange", alVolver);
    return () => {
      activo = false;
      clearTimeout(reloj);
      document.removeEventListener("visibilitychange", alVolver);
    };
  }, [esperando, token]);

  const abierta = !datos.completa && datos.habilitada && datos.abierto;
  useEffect(() => {
    if (abierta) window.scrollTo(0, 0);
  }, [abierta, enPropio]);

  const enviar = async () => {
    setEnviando(true);
    setError("");
    try {
      await rpc("completar_ronda2", { p_token: token, p_ronda: { ...r2, propio } });
      const nuevos = await rpc<Datos>("obtener_informe", { p_token: token });
      guardar(clave, null);
      guardar(`${clave}:propio`, null);
      setDatos(nuevos);
      window.scrollTo(0, 0);
    } catch (e) {
      const api = e instanceof ErrorApi ? e : new ErrorApi("Algo salió mal. Probá de nuevo.");
      setError(api.reintentable ? "Sin conexión. Tocá de nuevo cuando tengas señal." : api.message);
    }
    setEnviando(false);
  };

  if (abierta) {
    if (!contenido) return <Cargando />;
    if (enPropio)
      return (
        <PasoPropio
          textos={contenido.propio}
          valor={propio}
          cambiar={(v) => {
            setPropio(v);
            guardar(`${clave}:propio`, v);
          }}
          volver={() => setEnPropio(false)}
          enviando={enviando}
          error={error}
          enviar={enviar}
        />
      );
    return (
      <Pagina etiqueta="Segunda ronda">
        <Carta
          conDatos
          antes={datos.r1}
          consigna={contenido.textos.consigna2}
          productos={contenido.productos}
          valor={r2}
          cambiar={(e) => {
            setR2(e);
            guardar(clave, e);
          }}
          enviando={false}
          error=""
          enviar={() => setEnPropio(true)}
        />
      </Pagina>
    );
  }

  return (
    <Pagina etiqueta={datos.completa ? "Listo" : "En pausa"} pie>
      <div className="flex flex-1 flex-col justify-center gap-6 px-5 py-10" role="status">
        <Bauhaus kind="listen" palette={palettes.onPaper} className="w-32" />
        <h1 className="display text-[clamp(2rem,11vw,3rem)]">{datos.completa ? "Gracias por decidir" : "Primera ronda lista"}</h1>
        {datos.completa ? (
          <>
            <p className="text-lg">
              {datos.cambios === 0
                ? "Mantuviste tus cinco decisiones."
                : `Cambiaste ${datos.cambios} de tus cinco decisiones.`}{" "}
              Mirá la pantalla: ahí está lo que hizo toda la sala.
            </p>
            <p className="dashed-t pt-6 text-2xl font-extrabold leading-tight tracking-tight text-impact">{datos.cierre}</p>
          </>
        ) : (
          <p className="text-xl leading-snug font-bold">
            {datos.abierto
              ? (contenido?.textos.espera ?? "Esperá a que continúe la actividad. Dejá esta pantalla abierta.")
              : "La actividad ya terminó."}
          </p>
        )}
      </div>
    </Pagina>
  );
}
