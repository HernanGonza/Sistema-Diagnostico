import type { ReactNode } from "react";

import { Bauhaus, palettes, ShapeStrip } from "./bauhaus";

export function Logo() {
  return (
    <span className="flex items-center gap-2">
      <img src="/marca.webp" alt="" width={32} height={32} className="size-8 object-contain" />
      <span className="text-xl font-extrabold lowercase tracking-tight">tacuara</span>
    </span>
  );
}

/** Columna centrada para el celular, con el marco punteado de la web. */
export function Pagina({ children, etiqueta, pie = false }: { children: ReactNode; etiqueta?: string; pie?: boolean }) {
  return (
    <div className="dots flex min-h-dvh flex-col">
      <div className="frame mx-auto flex w-full max-w-[30rem] flex-1 flex-col bg-background pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]">
        <header className="dashed-b flex items-center justify-between gap-3 px-5 py-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <Logo />
          {etiqueta && <span className="mono-label text-right text-ink/70">{etiqueta}</span>}
        </header>
        <main className="flex flex-1 flex-col overflow-x-clip">{children}</main>
        {pie && (
          <footer className="dashed-t">
            <ShapeStrip />
            <div className="flex items-center justify-between px-5 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
              <Logo />
              <a href="https://www.tacuara.com.ar" className="mono-label underline">
                tacuara.com.ar
              </a>
            </div>
          </footer>
        )}
      </div>
    </div>
  );
}

/** Enlace bajo el consentimiento; abre aparte para no perder el formulario. */
export function MasInformacion() {
  return (
    <a href="/privacidad" target="_blank" rel="noopener" className="ml-9 inline-block py-2 text-sm underline">
      Más información sobre tus datos
    </a>
  );
}

export function Aviso({ titulo, texto, children }: { titulo: string; texto?: string; children?: ReactNode }) {
  return (
    <Pagina>
      <div className="flex flex-1 flex-col justify-center gap-5 px-5 py-10">
        <Bauhaus kind="listen" palette={palettes.onPaper} className="w-32" />
        <h1 className="display text-[clamp(2rem,11vw,3rem)]">{titulo}</h1>
        {texto && <p className="text-lg leading-snug">{texto}</p>}
        {children}
      </div>
    </Pagina>
  );
}

export function Cargando() {
  return (
    <Pagina>
      <p className="mono-label m-auto py-20" role="status">
        Cargando…
      </p>
    </Pagina>
  );
}
