import { Bauhaus, palettes } from "../../core/marca/bauhaus";
import { Pagina } from "../../core/marca/Pagina";

/** Cierre de la encuesta: el resultado se ve en la pantalla de la sala. */
export default function Informe({ datos }: { datos: { cierre: string } }) {
  return (
    <Pagina etiqueta="Listo" pie>
      <div className="flex flex-1 flex-col justify-center gap-6 px-5 py-10">
        <Bauhaus kind="listen" palette={palettes.onPaper} className="w-32" />
        <h1 className="display text-[clamp(2rem,11vw,3rem)]">Gracias por responder</h1>
        <p className="text-lg">Mirá la pantalla: ahí están las respuestas de toda la sala.</p>
        <p className="dashed-t pt-6 text-2xl font-extrabold leading-tight tracking-tight text-impact">{datos.cierre}</p>
      </div>
    </Pagina>
  );
}
