import type { Session } from "@supabase/supabase-js";
import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { NavLink, Route, Routes } from "react-router";

import { Aviso, Cargando, Logo } from "../marca/Pagina";
import { Contenidos } from "./Contenidos";
import { Estadisticas } from "./Estadisticas";
import { Eventos } from "./Eventos";
import { Guia } from "./Guia";
import { Guion } from "./Guion";
import { Participantes } from "./Participantes";
import { Presentar } from "./Presentar";
import { Reporte } from "./Reporte";
import { supabase } from "./supabase";

export default function Admin() {
  const [sesion, setSesion] = useState<Session | null>();
  const [esAdmin, setEsAdmin] = useState<boolean>();

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_evento, s) => setSesion(s));
    return () => data.subscription.unsubscribe();
  }, []);

  const usuario = sesion?.user.id;
  useEffect(() => {
    setEsAdmin(undefined);
    if (usuario) supabase.rpc("es_admin").then(({ data }) => setEsAdmin(data === true));
  }, [usuario]);

  if (sesion === undefined) return <Cargando />;
  if (!sesion) return <Ingreso />;
  if (esAdmin === undefined) return <Cargando />;
  if (!esAdmin)
    return (
      <Aviso titulo="Acceso denegado" texto="Tu usuario no es administrador.">
        <button className="btn-dashed" onClick={() => supabase.auth.signOut()}>
          Salir
        </button>
      </Aviso>
    );

  return (
    <Routes>
      <Route
        index
        element={
          <Panel>
            <Eventos />
          </Panel>
        }
      />
      <Route
        path="participantes"
        element={
          <Panel>
            <Participantes />
          </Panel>
        }
      />
      <Route
        path="contenidos"
        element={
          <Panel>
            <Contenidos />
          </Panel>
        }
      />
      <Route
        path="estadisticas"
        element={
          <Panel>
            <Estadisticas />
          </Panel>
        }
      />
      <Route path="eventos/:id/presentar" element={<Presentar />} />
      <Route path="eventos/:id/guia" element={<Guia />} />
      <Route path="eventos/:id/guion" element={<Guion />} />
      <Route path="eventos/:id/reporte" element={<Reporte />} />
    </Routes>
  );
}

function Panel({ children }: { children: ReactNode }) {
  const enlace = ({ isActive }: { isActive: boolean }) =>
    `border-b-2 py-1 font-bold ${isActive ? "border-accent" : "border-transparent text-muted"}`;
  // La barra queda fija. Su alto cambia si los enlaces pasan a dos renglones: se mide para que no tape el contenido.
  const [alto, setAlto] = useState(0);
  const medir = useCallback((barra: HTMLElement | null) => {
    if (!barra) return;
    const observador = new ResizeObserver(() => setAlto(barra.offsetHeight));
    observador.observe(barra);
    return () => observador.disconnect();
  }, []);
  return (
    <div className="min-h-dvh" style={{ paddingTop: alto }}>
      <header ref={medir} className="dashed-b fixed inset-x-0 top-0 z-20 flex flex-wrap items-center gap-x-8 gap-y-2 bg-background px-5 py-3 print:static">
        <Logo />
        <nav className="order-last flex w-full flex-wrap gap-x-4 text-sm sm:order-none sm:w-auto sm:gap-5 sm:text-base">
          <NavLink to="/admin" end className={enlace}>
            Eventos
          </NavLink>
          <NavLink to="/admin/participantes" className={enlace}>
            Participantes
          </NavLink>
          <NavLink to="/admin/contenidos" className={enlace}>
            Contenidos
          </NavLink>
          <NavLink to="/admin/estadisticas" className={enlace}>
            Estadísticas
          </NavLink>
        </nav>
        <button className="mono-label ml-auto underline" onClick={() => supabase.auth.signOut()}>
          Salir
        </button>
      </header>
      <main className="mx-auto max-w-[90rem] px-5 py-6">{children}</main>
    </div>
  );
}

function Ingreso() {
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  const entrar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setEnviando(true);
    setError("");
    const { error } = await supabase.auth.signInWithPassword({
      email: String(f.get("email")),
      password: String(f.get("password")),
    });
    setEnviando(false);
    if (error) setError(error.status === 400 ? "Email o contraseña incorrectos." : "No se pudo ingresar. Probá de nuevo.");
  };

  return (
    <Aviso titulo="Ingresar">
      <form onSubmit={entrar} className="flex flex-col gap-5">
        <label className="field-label">
          Email
          <input name="email" type="email" autoComplete="username" required className="field-input" />
        </label>
        <label className="field-label">
          Contraseña
          <input name="password" type="password" autoComplete="current-password" required className="field-input" />
        </label>
        {error && (
          <p role="alert" className="font-semibold text-error">
            {error}
          </p>
        )}
        <button className="btn-solid" disabled={enviando}>
          {enviando ? "Entrando…" : "Entrar"}
        </button>
      </form>
    </Aviso>
  );
}
