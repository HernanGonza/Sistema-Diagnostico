import { Suspense, useCallback, useEffect, useState } from "react";
import { useParams } from "react-router";

import { actividades, type Evento } from "../../actividades/registro";
import { rpc } from "../api";
import { Aviso, Cargando } from "../marca/Pagina";

export function Participar() {
  const { slug = "" } = useParams();
  const [evento, setEvento] = useState<Evento | null>();
  const [error, setError] = useState(false);

  const cargar = useCallback(() => {
    setError(false);
    rpc<Evento | null>("evento_publico", { p_slug: slug }).then(setEvento, () => setError(true));
  }, [slug]);
  useEffect(cargar, [cargar]);

  if (error)
    return (
      <Aviso titulo="Sin conexión" texto="Revisá la señal y probá de nuevo.">
        <button className="btn-solid" onClick={cargar}>
          Reintentar
        </button>
      </Aviso>
    );
  if (evento === undefined) return <Cargando />;
  const actividad = evento && actividades[evento.actividad];
  if (!evento || !actividad) return <Aviso titulo="No existe" texto="Revisá el link o volvé a escanear el QR." />;
  return (
    <Suspense fallback={<Cargando />}>
      <actividad.Formulario evento={evento} />
    </Suspense>
  );
}
