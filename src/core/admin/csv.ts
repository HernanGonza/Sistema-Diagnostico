/** CSV para Excel en español: separado por ";" y con BOM para los acentos. */
export function aCsv(filas: (string | number | null)[][]): string {
  const celda = (v: string | number | null) => {
    let t = String(v ?? "");
    // Los textos vienen de un formulario público: que Excel no los ejecute como fórmula.
    if (/^[=+\-@\t\r]/.test(t)) t = `'${t}`;
    return /[";\n\r]/.test(t) ? `"${t.replaceAll('"', '""')}"` : t;
  };
  return "﻿" + filas.map((f) => f.map(celda).join(";")).join("\r\n");
}

export function descargar(nombre: string, contenido: string) {
  const enlace = document.createElement("a");
  enlace.href = URL.createObjectURL(new Blob([contenido], { type: "text/csv;charset=utf-8" }));
  enlace.download = nombre;
  enlace.click();
  setTimeout(() => URL.revokeObjectURL(enlace.href), 1000);
}
