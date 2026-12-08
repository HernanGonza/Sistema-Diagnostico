// Reporte de un evento en páginas A4, para entregar a quien organizó el curso. Se guarda como PDF desde la impresión.
// Es de la sala, no de personas: la base entrega todo agregado y oculta los grupos de menos de 5.
import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router";

import "./reporte.css";
import { porcentaje } from "../../actividades/diagnostico/estadisticas";
import { paneles } from "./panel";
import { Encabezado, Indice, Paginas, type Seccion } from "./ReporteMarco";
import { Cifras, Lectura, Tabla, Titulo } from "./ReportePiezas";
import { anexo, apartados, cifrasPortada, extras, type Datos } from "./ReporteSecciones";
import { completar, frase, SECCIONES_REPORTE } from "./ReporteTextos";
import { leerContenidos, supabase } from "./supabase";

// Ancho de la hoja en píxeles: en pantallas angostas se achica la vista, no el PDF.
const HOJA = 794;
const escala = () => Math.min(1, (document.documentElement.clientWidth - 16) / HOJA);

export function Reporte() {
  const { id = "" } = useParams();
  const [datos, setDatos] = useState<Datos>();
  const [contenidos, setContenidos] = useState<Record<string, any>>();
  const [delDiagnostico, setDelDiagnostico] = useState<Record<string, any>>();
  const [error, setError] = useState("");
  const [asistentes, setAsistentes] = useState("");
  const [nota, setNota] = useState("");
  const [aviso, setAviso] = useState("");
  const [conPlan, setConPlan] = useState(true);
  const [conValoracion, setConValoracion] = useState(true);
  const [resumido, setResumido] = useState(false);
  const [zoom, setZoom] = useState(escala);

  const cargar = useCallback(async () => {
    const { data, error } = await supabase.rpc("reporte_evento", { p_evento_id: id });
    if (error || !data) return setError("No se pudo armar el reporte.");
    const d = data as Datos;
    const [propios, diagnostico] = await Promise.all([leerContenidos(d.evento.actividad), leerContenidos("diagnostico")]);
    setContenidos(propios);
    setDelDiagnostico(diagnostico);
    setAsistentes(d.evento.asistentes?.toString() ?? "");
    setNota(d.evento.nota ?? "");
    setDatos(d);
  }, [id]);
  useEffect(() => {
    cargar().catch(() => setError("No se pudo armar el reporte."));
  }, [cargar]);
  useEffect(() => {
    const ajustar = () => setZoom(escala());
    window.addEventListener("resize", ajustar);
    return () => window.removeEventListener("resize", ajustar);
  }, []);

  // El título es el nombre que propone el navegador para el archivo.
  useEffect(() => {
    if (!datos) return;
    const antes = document.title;
    const { evento } = datos;
    document.title = ["Reporte Tacuara", paneles[evento.actividad]?.nombre.replace(/[¿?]/g, ""), evento.localidad ?? evento.nombre, evento.fecha]
      .filter(Boolean)
      .join(" - ");
    return () => {
      document.title = antes;
    };
  }, [datos]);

  if (error) return <p className="p-6 font-semibold text-error">{error}</p>;
  if (!datos || !contenidos || !delDiagnostico) return <p className="mono-label p-6">Armando el reporte…</p>;

  const { evento, participacion, stats, jornada } = datos;
  const valoracion = jornada.promedio?.toLocaleString("es-AR", { minimumFractionDigits: 1 });
  const marca = contenidos.reporte;
  const presentes = Number(asistentes) || 0;
  const valores: Record<string, string> = {
    ...(stats.suficiente ? paneles[evento.actividad]!.datosGuion(stats, contenidos) : {}),
    ...extras(datos, contenidos, delDiagnostico),
    respuestas: String(participacion.respuestas),
  };
  const contexto = { datos, c: contenidos, d: delDiagnostico, valores, conPlan: conPlan || resumido };
  const fecha = evento.fecha?.split("-").reverse().join("/");

  const filasSala: [string, React.ReactNode][] = [];
  if (presentes) filasSala.push(["Personas presentes", presentes]);
  filasSala.push(["Se sumaron a la actividad", participacion.registrados]);
  if (evento.actividad === "decidir") filasSala.push(["Completaron la primera ronda", participacion.respuestas]);
  filasSala.push(["Completaron la actividad", participacion.completaron]);
  if (presentes) filasSala.push(["Tasa de participación", `${Math.min(100, porcentaje(participacion.registrados, presentes))}%`]);
  filasSala.push(["Tasa de finalización", `${porcentaje(participacion.completaron, participacion.registrados)}%`]);
  if (valoracion && conValoracion) filasSala.push(["Valoración de la jornada", `${valoracion} sobre 5 (${jornada.respuestas} respuestas)`]);
  if (participacion.volvieron) filasSala.push(["Ya habían venido a otra jornada", participacion.volvieron]);

  const sala = {
    id: "sala",
    partes: [
      <>
        <Tabla numeros columnas={["Indicador", "Resultado"]} filas={filasSala} />
        <Lectura texto={marca.lecturas.sala} valores={valores} />
      </>,
    ],
  };
  const observaciones = nota.trim()
    ? [{ id: "nota", partes: [<p className="r-lectura" style={{ whiteSpace: "pre-line", marginTop: 0 }}>{nota.trim()}</p>] }]
    : [];
  let cuerpo = stats.suficiente ? apartados(contexto) : [];
  if (cuerpo.length) {
    // La primera sección es el resumen: ahí se aclara a quiénes describe.
    cuerpo[0] = { ...cuerpo[0]!, partes: [...cuerpo[0]!.partes, <p className="r-lectura">{frase(marca, "representa")}</p>] };
    cuerpo = resumido
      ? cuerpo.filter((a) => a.id === "resumen" || a.id === "plan")
      : [cuerpo[0]!, sala, ...cuerpo.slice(1), ...observaciones, ...anexo(contexto)];
  }

  // Al final de todo, cuándo conviene volver a medir: 12 meses después del evento (o de hoy, si no tiene fecha).
  const medicion = evento.fecha ? new Date(`${evento.fecha}T12:00:00`) : new Date();
  medicion.setDate(1);
  medicion.setFullYear(medicion.getFullYear() + 1);
  const proxima = medicion.toLocaleDateString("es-AR", { month: "long", year: "numeric" });
  const ultima = cuerpo[cuerpo.length - 1];
  if (ultima)
    cuerpo[cuerpo.length - 1] = {
      ...ultima,
      partes: [...ultima.partes, <p className="r-lectura" style={{ fontWeight: 600 }}>{frase(marca, "proxima", { proxima })}</p>],
    };

  const titulos = cuerpo.map((a) => ({ id: a.id, titulo: completar(marca.titulos?.[a.id]?.trim() || SECCIONES_REPORTE[a.id]![1], valores) }));

  const secciones: Seccion[] = [
    {
      id: "portada",
      partes: [
        <>
          <p className="r-mono" style={{ marginBottom: "4mm", lineHeight: 1.8, color: "#27500A" }}>
            {[evento.nombre, evento.localidad, evento.lugar, fecha].filter(Boolean).join(" · ")}
            {evento.es_prueba && <span style={{ marginLeft: "3mm", color: "#D85A30", whiteSpace: "nowrap" }}>Evento de prueba</span>}
          </p>
          <Cifras datos={cifrasPortada(contexto)} />
          {valoracion && conValoracion && (
            <p className="r-lectura" style={{ fontWeight: 600 }}>
              {frase(marca, "valoracion", { valoracion, cuantos: jornada.respuestas })}
            </p>
          )}
          {!stats.suficiente && (
            <p className="r-lectura">{frase(marca, "sin_respuestas")}</p>
          )}
          {titulos.length > 0 && <Indice titulo={frase(marca, "indice_titulo")} items={titulos} />}
        </>,
      ],
    },
    ...cuerpo.map((a, i) => ({
      id: a.id,
      partes: a.partes.map((p, j) =>
        j ? (
          p
        ) : (
          <>
            <Titulo
              numero={i + 1}
              etiqueta={marca.etiquetas?.[a.id]?.trim() || SECCIONES_REPORTE[a.id]![0]}
              titulo={titulos[i]!.titulo}
            />
            {p}
          </>
        ),
      ),
    })),
  ];

  const guardar = async (cambio: { asistentes?: number | null; nota_reporte?: string | null }) => {
    const { error } = await supabase.from("eventos").update(cambio).eq("id", id);
    setAviso(error ? "No se pudo guardar." : "Guardado.");
  };

  return (
    <div className="reporte" style={{ ["--zoom" as string]: zoom }}>
      <style>{"@page { size: A4; margin: 0; }"}</style>
      <div className="no-print dashed-b flex flex-col gap-3 bg-background p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link className="underline" to="/admin">
            Volver a Eventos
          </Link>
          <button className="btn-solid" onClick={() => document.fonts.ready.then(() => window.print())}>
            Descargar PDF
          </button>
        </div>
        <p className="text-sm">En la ventana que se abre, elegí "Guardar como PDF".</p>
        <div className="flex flex-wrap gap-4">
          <label className="field-label">
            Personas presentes (para la tasa de participación)
            <input
              className="field-input"
              inputMode="numeric"
              value={asistentes}
              onChange={(e) => setAsistentes(e.target.value.replace(/\D/g, "").slice(0, 5))}
              onBlur={() => guardar({ asistentes: asistentes ? Number(asistentes) : null })}
            />
          </label>
          <label className="field-label min-w-64 flex-1">
            Observaciones (opcional, sin nombres de personas ni negocios)
            <textarea
              className="mt-1 w-full border border-dashed bg-background p-2 font-normal"
              rows={2}
              maxLength={1500}
              value={nota}
              onChange={(e) => setNota(e.target.value)}
              onBlur={() => guardar({ nota_reporte: nota.trim() || null })}
            />
          </label>
        </div>
        {presentes > 0 && presentes < participacion.registrados && (
          <p className="text-sm font-semibold text-error">Hay {participacion.registrados} registrados: revisá la cantidad de presentes.</p>
        )}
        <label className="flex items-center gap-2">
          <input type="checkbox" className="size-5" checked={resumido} onChange={(e) => setResumido(e.target.checked)} />
          Versión resumida: portada, resumen y plan de trabajo
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" className="size-5" checked={conPlan || resumido} disabled={resumido} onChange={(e) => setConPlan(e.target.checked)} />
          Incluir el plan por rubro y el plan de trabajo
        </label>
        {!valoracion && (
          <p className="text-sm text-muted">
            Valoración de la jornada: respondieron {jornada.respuestas}. Se muestra en el reporte desde 5 respuestas.
          </p>
        )}
        {valoracion && (
          <label className="flex items-center gap-2">
            <input type="checkbox" className="size-5" checked={conValoracion} onChange={(e) => setConValoracion(e.target.checked)} />
            Incluir la valoración de la jornada ({valoracion} sobre 5, {jornada.respuestas} respuestas)
          </label>
        )}
        <p className="text-sm text-muted" role="status">
          {aviso}
        </p>
      </div>
      <Paginas
        encabezado={<Encabezado etiqueta={marca.etiqueta} titulo1={marca.titulo1} titulo2={marca.titulo2} />}
        banda={[paneles[evento.actividad]?.nombre, evento.localidad].filter(Boolean).join(" · ")}
        secciones={secciones}
      />
    </div>
  );
}
