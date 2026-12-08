// Simula participantes que llegan de a poco, para ver la proyección en vivo.
// Uso: npm run simular -- [slug] [cantidad] [--rapido]. Solo acepta eventos "de prueba".
const url = process.env.VITE_SUPABASE_URL;
const headers = { apikey: process.env.VITE_SUPABASE_ANON_KEY, "content-type": "application/json" };
const args = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const slug = args[0] ?? "prueba";
const cantidad = Number(args[1] ?? 50);
const rapido = process.argv.includes("--rapido");

const rpc = async (fn, cuerpo) => {
  const r = await fetch(`${url}/rest/v1/rpc/${fn}`, { method: "POST", headers, body: JSON.stringify(cuerpo) });
  const t = await r.text();
  if (!r.ok) throw new Error(t);
  return t ? JSON.parse(t) : null;
};

const evento = await rpc("evento_publico", { p_slug: slug });
if (!evento?.es_prueba) {
  console.error(`"${slug}" no existe o no está marcado como evento de prueba. No se carga nada.`);
  process.exit(1);
}

const azar = (n) => Math.floor(Math.random() * n);
const elegir = (pesos) => {
  let x = Math.random() * pesos.reduce((s, [, p]) => s + p, 0);
  return pesos.find(([, p]) => (x -= p) < 0)?.[0] ?? pesos[0][0];
};
// Probabilidad de "Sí" por pregunta: deja frentes flojos y fuertes distinguibles.
const si = [0.3, 0.25, 0.45, 0.8, 0.6, 0.3, 0.4, 0.1, 0.45, 0.25, 0.2, 0.35];

// Satisfacción: nota base de cada aspecto según el rol que toca, parecido a las historias.
const perfiles = {
  satisfecho: { atencion: 5, espera: 4, calidad: 5, precio: 4, ambiente: 4, pago: 3, recomienda: 9, comentarios: ["Muy rica la picada", "Volvería con amigos", "La cuenta tardó un poco"] },
  neutral: { atencion: 3, espera: 2, calidad: 3, precio: 2, ambiente: 3, pago: 4, recomienda: 6, comentarios: ["Correcto, sin más", "Un poco caro para lo que es", "Tardaron bastante"] },
  insatisfecho: { atencion: 2, espera: 1, calidad: 2, precio: 3, ambiente: 2, pago: 1, recomienda: 2, comentarios: ["40 minutos esperando", "No aceptan billetera virtual", "No se podía hablar por la música"] },
};
const entre = (v, min, max) => Math.min(max, Math.max(min, v));
const unRubro = () =>
  elegir([["comercio", 5], ["gastronomia", 4], ["oficios", 3], ["agro", 2], ["salud", 2], ["turismo", 1], ["otro", 1]]);
const unNivel = () => elegir([["si", 2], ["medio", 3], ["no", 5]]);

async function clienteDelBar(i) {
  const envio = crypto.randomUUID();
  const participante = {
    nombre: `Simulado ${i}`,
    negocio: `Negocio de prueba ${i}`,
    rubro: unRubro(),
    whatsapp: `3755${String(azar(1000000)).padStart(6, "0")}`,
    email: `simulado${i}@example.com`,
    consentimiento: true,
  };
  const rol = await rpc("ingresar_sala", { p_slug: slug, p_envio_id: envio, p_participante: participante });
  const perfil = perfiles[rol];
  const nota = (base) => entre(base + azar(3) - 1, 1, 5);
  await rpc("enviar_respuesta", {
    p_slug: slug,
    p_envio_id: envio,
    p_datos: {
      participante,
      notas: Object.fromEntries(["atencion", "espera", "calidad", "precio", "ambiente", "pago"].map((a) => [a, nota(perfil[a])])),
      recomienda: entre(perfil.recomienda + azar(3) - 1, 0, 10),
      comentario: Math.random() < 0.4 ? perfil.comentarios[azar(3)] : null,
      propio: { preguntan: unNivel(), resenas: unNivel(), cambios: unNivel() },
    },
  });
}

// Decidir con datos: primera ronda para todos. La segunda, solo si ya está habilitada desde la presentación.
const carta = ["cafe", "cerveza", "menu", "hamburguesa", "pizza", "vino_casa", "picada", "trago", "licuados", "vino_alta"];
const elegirCinco = (inclinacion) => {
  const quedan = [...carta];
  const sacar = (preferidos) => {
    const id = elegir(quedan.map((p) => [p, preferidos.includes(p) ? 6 : 1]));
    return quedan.splice(quedan.indexOf(id), 1)[0];
  };
  const [falta, promo, fuera] = inclinacion;
  return { falta: [sacar(falta), sacar(falta)], promocionar: [sacar(promo), sacar(promo)], sacar: [sacar(fuera)] };
};
const intuicion = [["cafe", "hamburguesa", "cerveza"], ["menu", "hamburguesa"], ["vino_alta", "licuados"]];
const conDatos = [["picada", "pizza", "cerveza"], ["trago", "pizza"], ["vino_alta"]];

async function duenoDelBar(i) {
  const token = await rpc("enviar_respuesta", {
    p_slug: slug,
    p_envio_id: crypto.randomUUID(),
    p_datos: {
      participante: {
        nombre: `Simulado ${i}`,
        negocio: `Negocio de prueba ${i}`,
        rubro: unRubro(),
        whatsapp: `3755${String(azar(1000000)).padStart(6, "0")}`,
        email: `simulado${i}@example.com`,
        consentimiento: true,
      },
      r1: elegirCinco(intuicion),
    },
  });
  const propio = { ganancia: unNivel(), costo: unNivel(), parada: unNivel() };
  await rpc("completar_ronda2", { p_token: token, p_ronda: { ...elegirCinco(conDatos), propio } }).catch((e) => {
    if (!e.message.includes("habilitada")) throw e;
  });
}

for (let i = 1; i <= cantidad; i++) {
  if (evento.actividad === "decidir") {
    await duenoDelBar(i).then(
      () => console.log(`${i}/${cantidad}`),
      (e) => console.error(`${i}/${cantidad} falló: ${e.message}`),
    );
    await new Promise((r) => setTimeout(r, rapido ? 100 : 1000 + azar(2000)));
    continue;
  }
  if (evento.actividad === "satisfaccion") {
    await clienteDelBar(i).then(
      () => console.log(`${i}/${cantidad}`),
      (e) => console.error(`${i}/${cantidad} falló: ${e.message}`),
    );
    await new Promise((r) => setTimeout(r, rapido ? 100 : 1000 + azar(2000)));
    continue;
  }
  const nivel = Math.random() * 0.6 - 0.3;
  const respuestas = Object.fromEntries(
    si.map((p, j) => {
      const x = Math.random();
      return [`p${j + 1}`, x < p + nivel ? 2 : x < p + nivel + 0.3 ? 1 : 0];
    }),
  );
  const hallado = elegir([["si", 3], ["abajo", 3], ["no", 4]]);
  const conFicha = hallado !== "no" || Math.random() < 0.5;
  const busqueda = {
    rubro: hallado,
    nombre: conFicha ? "si" : "no",
    faltan: conFicha ? ["horarios", "fotos", "telefono", "ubicacion", "resenas", "respuestas"].filter((_, j) => Math.random() < [0.4, 0.5, 0.15, 0.1, 0.35, 0.6][j]) : [],
  };
  try {
    await rpc("enviar_respuesta", {
      p_slug: slug,
      p_envio_id: crypto.randomUUID(),
      p_datos: {
        participante: {
          nombre: `Simulado ${i}`,
          negocio: `Negocio de prueba ${i}`,
          rubro: unRubro(),
          empleados: elegir([["1", 4], ["2-5", 5], ["6-20", 2], ["20+", 0.5]]),
          localidad: elegir([["Aristóbulo del Valle", 8], ["Campo Grande", 2], ["Dos de Mayo", 1]]),
          whatsapp: `3755${String(azar(1000000)).padStart(6, "0")}`,
          consentimiento: true,
        },
        respuestas,
        busqueda,
        calculadora: {
          horas: 2 + azar(20),
          valor_hora: 3000 + azar(8) * 1000,
          consultas_perdidas: azar(15),
          ticket: 5000 + azar(10) * 5000,
          conversion: 1 + azar(6),
        },
      },
    });
    console.log(`${i}/${cantidad}`);
  } catch (e) {
    console.error(`${i}/${cantidad} falló: ${e.message}`);
  }
  await new Promise((r) => setTimeout(r, rapido ? 100 : 1000 + azar(2000)));
}
