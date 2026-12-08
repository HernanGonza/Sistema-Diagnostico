# Sistema Diagnóstico · Tacuara

Actividades interactivas para los cursos: los asistentes escanean un QR, responden desde el celular y ven su informe.
Primera actividad: **Diagnóstico de Madurez Digital**.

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
| `npm run test:seguridad` | Verifica que con la clave pública no se lee ninguna tabla |

## Panel y curso

`/admin` pide usuario y contraseña. Los usuarios se crean en el dashboard de Supabase (Authentication → Users) y
se habilitan agregando su `user_id` a la tabla `admins`.

- **Eventos:** crear, abrir o cerrar, descargar el QR. "Vaciar" aparece solo en eventos de prueba.
  "Borrar" elimina cualquier evento con sus contactos y respuestas, con confirmación.
- **Reporte:** PDF para el municipio, sin datos de personas: qué pasa en los comercios, qué trabajar con cada rubro y un
  plan de 12 meses. Se guarda desde la impresión del navegador. Textos en Contenidos → Reporte. "Finalizar" cierra el evento; "Reabrir" lo vuelve a abrir.
- **Participantes:** ordenados por costo (a quién llamar primero), con WhatsApp, estado, notas y CSV.
- **Presentar:** teclas `1`–`5` y flechas cambian de vista, `Esc` vuelve, `F` pantalla completa, `G` guía.
- **Guía:** abrirla en el celular, con el mismo usuario. "Mostrar en pantalla" maneja el proyector.

- **Guion:** lo que dice y hace cada presentador, bloque por bloque, con reloj y datos de la sala. Se edita en Contenidos.
- En el diagnóstico, antes de las preguntas cada uno se busca en Google Maps; se proyecta en "Te encuentran".
  La pregunta p1 no se muestra: el servidor la calcula con esa búsqueda.
- En "Decidir con datos", junto con la segunda ronda se responden tres preguntas sobre el negocio propio
  (vista "En tu negocio", nivel y mensaje de WhatsApp en Participantes).
- **Contenidos:** preguntas, niveles, textos de resultado, casos, guía del curso y textos generales.
- **Estadísticas:** promedios por rubro y localidad de todos los eventos reales, con CSV.

En el proyector, ningún segmento con menos de 3 respuestas muestra datos.

## Tipos de evento

Se elige al crear el evento y no se puede cambiar.

- **Diagnóstico digital:** cada negocio responde sobre sí mismo y recibe su informe.
- **Satisfacción de clientes:** la sala responde como clientes de un bar ficticio. Con el mismo QR, el servidor
  reparte los roles (satisfecho, neutral, insatisfecho) a medida que entran. Para participar se pide nombre,
  negocio, WhatsApp y email. Los comentarios se proyectan sin nombre y se pueden ocultar.

- **Decidir con datos:** cada uno decide sobre la carta del bar viendo solo las ventas. Queda en espera, y cuando se
  toca "Habilitar segunda ronda" (proyector, guía o guion) se le abre la segunda con más datos.
  Simulador: `npm run simular -- prueba-decidir 30`.

## Variables de entorno

| Variable | Valor |
|---|---|
| `VITE_SUPABASE_URL` | URL del proyecto de Supabase |
| `VITE_SUPABASE_ANON_KEY` | Clave publicable (pública). La clave secreta no va nunca acá |
| `VITE_URL_PUBLICA` | Opcional: dirección con la que se arman los QR |

## Base de datos

Proyecto de Supabase "Sistema Diagnostico" (São Paulo). No hay base local: los cambios se hacen con una
migración nueva en `supabase/migrations/`, aplicada al proyecto en la nube.

- Tablas: `eventos`, `participantes`, `respuestas`, `contenidos`, `admins`. Todas con RLS.
- Públicas: `evento_publico`, `contenido_publico`, `guardar_contacto`, `enviar_respuesta`, `obtener_informe`, `ping`.
- Solo admin: `estadisticas_evento`.
- Tests: pegar los archivos de `supabase/tests/` en el SQL Editor (no dejan datos).
- Textos del curso (preguntas, niveles, resultados, casos): tabla `contenidos`. Un caso que empiece con
  `[completar` no se muestra.

## Sumar una actividad

1. Carpeta nueva en `src/actividades/` con `Formulario` e `Informe`, y su línea en `registro.ts`.
2. Migración: ampliar el check de `eventos.actividad`, crear las funciones de validación y cálculo, y sumar el
   caso en `guardar_contacto`, `enviar_respuesta` y `obtener_informe`.

## Publicación (pendiente)

Vercel, con las dos variables de entorno. `vercel.json` ya deja el rewrite de la SPA y un cron diario
(`/api/keepalive`) para que el plan gratuito de Supabase no pause el proyecto. El subdominio está por definir.
El plan gratuito no hace backups: exportar los datos después de cada curso.
