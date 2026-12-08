// Demostración de los presentadores: cómo aparecen los comercios en Google Maps. La hacen ellos desde la pantalla,
// porque no todos los asistentes saben buscar en el mapa. Los participantes solo se buscan en Google.
import { useState } from "react";

export function DemoMapa({ localidad }: { localidad: string | null }) {
  const [termino, setTermino] = useState("");
  const consulta = [termino.trim(), localidad ? `en ${localidad}, Misiones` : ""].filter(Boolean).join(" ");
  return (
    <form
      className="flex flex-wrap items-center gap-[0.8em] border border-dashed border-muted p-[0.6em]"
      onSubmit={(e) => {
        e.preventDefault();
        if (termino.trim()) window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(consulta)}`, "_blank", "noreferrer");
      }}
    >
      <label className="flex min-w-0 flex-1 flex-wrap items-center gap-[0.8em]">
        <span className="font-extrabold">Así se ve en Google Maps</span>
        <input
          className="min-w-0 flex-1 border-b border-ink bg-transparent px-[0.3em] py-[0.2em]"
          value={termino}
          maxLength={60}
          placeholder="Qué buscaría un cliente. Ej.: farmacia"
          onChange={(e) => setTermino(e.target.value)}
        />
      </label>
      <button className="border border-accent bg-accent px-[0.8em] py-[0.3em] font-extrabold text-[#14170f] disabled:opacity-50 chico:min-h-11" disabled={!termino.trim()}>
        Abrir el mapa
      </button>
    </form>
  );
}
