import { Suspense, useCallback, useEffect, useState } from "react";
import { useParams } from "react-router";

import { actividades } from "../../actividades/registro";
import { rpc } from "../api";
import { Aviso, Cargando } from "../marca/Pagina";

export function Informe() {
  const { token = "" } = useParams();
  const [datos, setDatos] = useState<{ actividad: string } | null>();
  const [error, setError] = useState(false);

  const cargar = useCallback(() => {
    setError(false);
    rpc<{ actividad: string } | null>("obtener_informe", { p_token: token }).then(setDatos, () => setError(true));
  }, [token]);
  useEffect(cargar, [cargar]);

  if (error)
    return (
      <Aviso titulo="Sin conexión" texto="Tu informe está guardado. Probá de nuevo cuando tengas señal.">
        <button className="btn-solid" onClick={cargar}>
          Reintentar
        </button>
      </Aviso>
    );
  if (datos === undefined) return <Cargando />;
  const actividad = datos && actividades[datos.actividad];
  if (!datos || !actividad) return <Aviso titulo="Informe no encontrado" texto="Revisá que el link esté completo." />;
  return (
    <Suspense fallback={<Cargando />}>
      <actividad.Informe datos={datos} />
    </Suspense>
  );
}
