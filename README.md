# Sistema Diagnóstico · Tacuara

Actividades interactivas para cursos presenciales: los asistentes escanean un QR y responden desde el celular, la sala ve
los resultados en la pantalla y, al terminar, se genera un reporte para el municipio.

En producción: <https://capacitaciones.tacuara.com.ar>

## Tipos de evento

Se elige al crear el evento y no se puede cambiar.

- **¿Qué tan digital es tu negocio?** (diagnóstico): cada negocio se busca en Google, responde sobre sus prácticas, calcula cuánto le cuesta
  lo que hace a mano y recibe su informe.
- **Qué piensan tus clientes:** la sala responde como clientes de un bar ficticio. Con el mismo QR, el servidor reparte
  los roles (satisfecho, neutral, insatisfecho). Al final, tres preguntas sobre el negocio propio.
- **Qué te deja ganancia:** cada uno decide sobre la carta del bar viendo solo las ventas. Queda en espera y, cuando se toca
  "Habilitar segunda ronda" (proyector, guía o guion), se le abre la segunda con más datos y tres preguntas sobre su
  negocio.

## Panel de administración

`/admin` pide usuario y contraseña. Los usuarios se crean en el dashboard de Supabase (Authentication → Users) y se
habilitan agregando su `user_id` a la tabla `admins`.

- **Eventos:** crear, editar, abrir o cerrar, QR, finalizar y reabrir. "Vaciar" aparece en eventos de prueba;
  "Borrar" elimina cualquier evento con sus contactos y respuestas, con confirmación.
- **Presentar:** la presentación del curso, con la actividad en vivo intercalada. Flechas, espacio o un control de
  presentación pasan de paso; las teclas numéricas saltan a una vista, `Esc` vuelve, `F` pantalla completa, `G` guía.
  El contenido está en `src/core/admin/charlas.ts`. En "Te encuentran" se puede abrir Google Maps para
  mostrar cómo aparecen los comercios.
- **Guía** y **Guion:** para el celular de los capacitadores. La guía ordena los temas según lo que le salió a la sala;
  el guion dice qué decir y hacer en cada bloque.
- **Reporte:** PDF para el municipio, sin datos de personas: qué pasa en los comercios, qué trabajar con cada rubro y un
  plan de 12 meses. Se guarda desde la impresión del navegador ("Guardar como PDF").
- **Participantes:** contactos para el seguimiento, con WhatsApp, estado, notas y CSV. Se puede borrar un contacto suelto.
- **Contenidos:** todos los textos de los cursos y de los reportes (ver abajo).
- **Estadísticas:** promedios por rubro y localidad de los eventos reales, con CSV.

No se muestran datos de grupos chicos: menos de 3 respuestas en el proyector y menos de 5 en el reporte. En los totales de
costos y horas se recortan los valores extremos.

## Editar los textos

En **Contenidos** se elige el tipo de evento y la sección. Los cambios se ven enseguida, sin volver a publicar.

| Qué | Dónde |
|---|---|
| Preguntas, niveles, textos de resultado y casos del informe individual | Diagnóstico → Preguntas, Niveles, Resultados, Casos |
| Temas de la guía del curso | Diagnóstico → Guía del curso |
| El bar, los roles, las preguntas y las acciones sugeridas | Satisfacción → El bar, Roles, Preguntas, Acciones |
| La carta del bar y la lectura de cada producto | Qué te deja ganancia → El bar, Productos |
| Preguntas "¿Y en tu negocio?" | Satisfacción y Decidir → Tu negocio |
| Guion de los capacitadores | cada tipo → Guion |
| Reporte del municipio: encabezado, títulos, lecturas, frases, interpretaciones, acciones y propuesta por rubro | cada tipo → Reporte |

Las observaciones propias de una jornada se escriben en la pantalla del reporte de ese evento.

## Levantar en local

```bash
npm install
cp .env.example .env.local   # completar con la URL y la clave publicable del proyecto
npm run dev
```

Abrir <http://localhost:5173/e/prueba> (evento de prueba: sus datos no entran en los promedios).
Para probar desde el celular en la misma red wifi: `npm run dev -- --host`.

| Comando | Qué hace |
|---|---|
| `npm run build` | Chequeo de tipos y build a `dist/` |
| `npm run simular -- prueba 50` | 50 participantes que llegan de a poco (solo eventos de prueba) |
| `npm run simular -- prueba-clientes 30` | Lo mismo para la encuesta de satisfacción |
| `npm run simular -- prueba-decidir 30` | Lo mismo para Qué te deja ganancia |
| `npm run test:seguridad` | Verifica que con la clave pública no se lee ninguna tabla |

## Variables de entorno

| Variable | Valor |
|---|---|
| `VITE_SUPABASE_URL` | URL del proyecto de Supabase |
| `VITE_SUPABASE_ANON_KEY` | Clave publicable (pública). La clave secreta no va nunca acá |
| `VITE_URL_PUBLICA` | Opcional: dirección con la que se arman los QR |

## Publicación

Desplegado en Vercel; la rama `develop` es producción. `vercel.json` deja el rewrite de la SPA y un cron diario
(`/api/keepalive`) para que el plan gratuito de Supabase no pause el proyecto.

El plan gratuito de Supabase no hace backups: exportar los datos después de cada curso.

## Base de datos

Proyecto de Supabase "Sistema Diagnostico" (São Paulo). No hay base local: los cambios se hacen con una migración nueva
en `supabase/migrations/`, aplicada al proyecto en la nube.

- Tablas: `eventos`, `participantes`, `respuestas`, `contenidos`, `admins`. Todas con RLS.
- Públicas: `evento_publico`, `contenido_publico`, `guardar_contacto`, `ingresar_sala`, `enviar_respuesta`,
  `completar_ronda2`, `obtener_informe`, `ping`.
- Solo admin: `estadisticas_evento`, `reporte_evento`.
- Tests: pegar los archivos de `supabase/tests/` en el SQL Editor (no dejan datos).
- Los textos están en la tabla `contenidos`. Un caso que empiece con `[completar` no se muestra.

## Sumar una actividad

1. Carpeta nueva en `src/actividades/` con `Formulario` e `Informe`, y su línea en `registro.ts`.
2. Migración: ampliar el check de `eventos.actividad`, crear las funciones de validación y cálculo, y sumar el caso en
   `guardar_contacto`, `enviar_respuesta` y `obtener_informe`.
3. Su panel (proyector, guía, guion y reporte) en `src/core/admin/`.
