import { lazy, StrictMode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router";

import { Aviso, Cargando } from "./core/marca/Pagina";
import { Cierre } from "./core/paginas/Cierre";
import { Informe } from "./core/paginas/Informe";
import { Participar } from "./core/paginas/Participar";
import { Privacidad } from "./core/paginas/Privacidad";
import "./styles.css";

// El panel (y supabase-js) solo se descarga al entrar a /admin.
const Admin = lazy(() => import("./core/admin/Admin"));

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/e/:slug" element={<Participar />} />
        <Route path="/r/:token" element={<Informe />} />
        <Route path="/c/:slug" element={<Cierre />} />
        <Route path="/privacidad" element={<Privacidad />} />
        <Route
          path="/admin/*"
          element={
            <Suspense fallback={<Cargando />}>
              <Admin />
            </Suspense>
          }
        />
        <Route path="*" element={<Aviso titulo="Escaneá el QR" texto="Entrá con el código QR que se muestra en el curso." />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
