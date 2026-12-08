import type { ReactNode } from "react";

import { Pagina } from "../marca/Pagina";

const CONTACTO = "hola@tacuara.com.ar";

function Bloque({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="mono-label">{titulo}</h2>
      {children}
    </section>
  );
}

/** Información que pide el artículo 6 de la Ley 25.326; se enlaza desde el consentimiento. */
export function Privacidad() {
  return (
    <Pagina etiqueta="Tus datos" pie>
      <div className="flex flex-col gap-7 px-5 py-8 leading-snug">
        <h1 className="display text-[clamp(2rem,10vw,2.75rem)]">Qué hacemos con tus datos</h1>

        <Bloque titulo="Responsable">
          <p>
            Consultora Tacuara, Posadas, Misiones.
            <br />
            <a className="underline" href="https://www.tacuara.com.ar">
              www.tacuara.com.ar
            </a>
            <br />
            <a className="underline" href={`mailto:${CONTACTO}`}>
              {CONTACTO}
            </a>
          </p>
        </Bloque>

        <Bloque titulo="Qué guardamos">
          <p>
            Lo que completás en el formulario: tu nombre, datos de tu negocio, tus medios de contacto y tus respuestas.
            Quedan en una base de datos de Tacuara, en servicios en la nube que pueden estar fuera de Argentina.
          </p>
        </Bloque>

        <Bloque titulo="Para qué">
          <p>Para hacer la actividad, mostrarte tu resultado cuando lo hay y contactarte después.</p>
        </Bloque>

        <Bloque titulo="Quién los ve">
          <p>
            Tacuara. No se los damos ni vendemos a terceros. En la pantalla del curso y en el informe para quien organiza
            la jornada aparecen resultados generales, sin identificar a nadie. Si escribís un comentario, se puede mostrar
            en la sala sin tu nombre.
          </p>
        </Bloque>

        <Bloque titulo="Es voluntario">
          <p>
            Nadie está obligado a completar el formulario. Para participar de la actividad desde el celular hacen falta
            los datos marcados como obligatorios y aceptar el consentimiento. Si no querés, podés seguir el curso igual.
          </p>
        </Bloque>

        <Bloque titulo="Tus derechos">
          <p>
            Podés pedir ver, corregir o borrar tus datos escribiendo a{" "}
            <a className="underline" href={`mailto:${CONTACTO}`}>
              {CONTACTO}
            </a>
            . El acceso es gratuito a intervalos no menores a seis meses, salvo que acredites un interés legítimo (Ley
            25.326, art. 14).
          </p>
          <p className="text-sm text-ink/70">
            LA AGENCIA DE ACCESO A LA INFORMACIÓN PÚBLICA, en su carácter de Órgano de Control de la Ley N° 25.326, tiene
            la atribución de atender las denuncias y reclamos que interpongan quienes resulten afectados en sus derechos
            por incumplimiento de las normas vigentes en materia de protección de datos personales.
          </p>
        </Bloque>
      </div>
    </Pagina>
  );
}
