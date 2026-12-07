# Sistema Diagnóstico · Tacuara — cómo quedó

Estado al 07/12/2026. Pensado para dar contexto completo a un asistente que no ve el código.

## 1. Qué es y para qué

Aplicación web de **Tacuara**, consultora de transformación digital de Misiones (Argentina), para usar en vivo en capacitaciones presenciales. Los asistentes escanean un QR y responden desde el celular; los capacitadores proyectan los resultados de la sala; después se usa el panel para contactar a los asistentes.

- Primer curso: **enero de 2027, Aristóbulo del Valle**; después probablemente Campo Grande.
- **Hoy hay dos tipos de evento, y solo dos:** `Diagnóstico digital` y `Satisfacción de clientes` (curso "Conocer al cliente con datos").

### Criterios que mandan en todo
- El curso no vende nada de forma explícita. La idea de contratar a Tacuara tiene que **quedar en el aire**: sin menciones a "esto lo diseñamos nosotros", sin botones de venta en lo que ve el participante.
- **No se enseña a armar la herramienta** (por ejemplo, la encuesta). El objetivo es que contraten a Tacuara para armarla.
- Interactivo pero **individual**: nada de dinámicas de grupo.
- Textos en español rioplatense con voseo y tono profesional. No usar expresiones que puedan herir (por ejemplo, "de pueblo").
- Solo planes gratuitos.

## 2. Tecnología e infraestructura

| Pieza | Detalle |
|---|---|
| Frontend | Vite 8, React 19, TypeScript, React Router, Tailwind 4 |
| Librerías | `@supabase/supabase-js` (solo panel), `qrcode`, `html-to-image` |
| Base de datos | Supabase, proyecto "Sistema Diagnostico", São Paulo, plan gratuito. Postgres, Auth y Realtime |
| Hosting | Vercel, proyecto `sistema-diagnostico`. Rama `develop` = producción |
| Dirección | https://diagnostico.tacuara.com.ar (DNS en DonWeb). También responde `sistema-diagnostico-sooty.vercel.app` |
| Repositorio | GitHub, `Sistema-Diagnostico`, rama `develop`. Los commits y push los hace Hernán |
| Variables | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (clave publicable), `VITE_URL_PUBLICA` (opcional, para los QR) |
| Cron | `/api/keepalive`, diario, para que Supabase gratuito no pause el proyecto |
| Local | `npm run dev`. **No hay base local ni Docker**: las migraciones se aplican directo en la nube y se guardan en `supabase/migrations/` |

Reglas: la clave secreta de Supabase no va nunca en el frontend; no se tocan tablas de otros proyectos (Metr1ka, la web de Tacuara).

Nota: Vercel Hobby es para uso no comercial; queda como decisión a revisar.

## 3. Rutas

| Ruta | Quién | Qué es |
|---|---|---|
| `/e/:slug` | Participante | Formulario del evento (según su tipo) |
| `/r/:token` | Participante | Informe o pantalla de cierre |
| `/admin` | Capacitador | Eventos |
| `/admin/participantes` | Capacitador | Seguimiento de contactos |
| `/admin/contenidos` | Capacitador | Edición de textos y guion |
| `/admin/estadisticas` | Capacitador | Promedios de todos los diagnósticos |
| `/admin/eventos/:id/presentar` | Proyector | Tablero en vivo |
| `/admin/eventos/:id/guia` | Celular | Temario adaptado a la sala y control remoto |
| `/admin/eventos/:id/guion` | Celular | Guion de los presentadores |

## 4. Base de datos y seguridad

Tablas, todas con RLS:

| Tabla | Contenido |
|---|---|
| `eventos` | slug, actividad (`diagnostico` o `satisfaccion`), nombre, fecha, lugar, localidad, abierto, es_prueba, estado_presentacion |
| `participantes` | nombre, negocio, rubro, empleados, localidad, whatsapp, email, consentimiento, estado_seguimiento, notas, grupo (rol) |
| `respuestas` | segmentos, datos, resultado, token del informe, envio_id |
| `contenidos` | (actividad, clave) → JSON editable |
| `admins` | usuarios habilitados |

- El público (rol `anon`) **no lee ni escribe tablas**. Solo ejecuta: `evento_publico`, `contenido_publico`, `guardar_contacto`, `ingresar_sala`, `enviar_respuesta`, `obtener_informe`, `ping`.
- `estadisticas_evento` y `es_admin`: solo usuarios con sesión; las estadísticas exigen ser admin.
- `contenido_publico` solo entrega: preguntas, opciones, calculadora, rubros, empleados, localidades, textos, negocio, aspectos, roles. **El guion, la guía, las acciones y los casos no son públicos.**
- Admin: Supabase Auth + fila en `admins`. Los usuarios se crean desde el dashboard de Supabase.
- Todas las validaciones y cálculos se hacen en la base.
- Canal de tiempo real de la presentación privado, solo para admins.

### Robustez
- El borrador se guarda en el celular; si se corta la señal, el envío se reintenta sin duplicar.
- Un mismo WhatsApp no puede enviar dos veces en 10 minutos en el mismo evento.
- Tope de 150 envíos por minuto por evento.
- El WhatsApp se normaliza a `+549` + 10 dígitos.

## 5. Panel de administración

### Eventos
Agrupados por localidad (alfabético, "Sin localidad" al final), con etiqueta de color según el tipo. Al crear se elige el tipo (no se puede cambiar después), nombre, link, fecha, lugar, localidad (79 municipios sugeridos), abierto y "de prueba". Botones: Abierto/Cerrado, Presentar, QR (PNG, SVG, copiar link), Guía (muestra un QR para abrirla en el celular), Guion, Editar y, solo en eventos de prueba, Vaciar (borra respuestas y contactos, y reinicia lo marcado).

El QR usa la dirección desde la que se entra al panel: generarlo desde `diagnostico.tacuara.com.ar`.

### Presentar (proyector)
- Primera vista: **Recepción**, con QR, dirección y contador en vivo.
- Teclado: `1`–`9` y flechas cambian de vista, `Esc` vuelve, `F` pantalla completa, `G` guía. Modo claro u oscuro.
- Filtros según el tipo de evento. Se actualiza solo con cada respuesta; si se cae el tiempo real, consulta cada 10 segundos.
- **Privacidad:** nunca muestra nombres; con menos de 3 respuestas un grupo no muestra datos.
- Adaptado también a celular.

### Guía (celular)
Temas ordenados según lo que le salió peor a la sala, con botón "Mostrar en pantalla" y "Ya lo vimos". Maneja el proyector a distancia.

### Guion (celular)
Apartado separado de la guía. 11 bloques por curso, con minutos, quién habla, qué decir y qué hacer. **A** conduce; **B** maneja la pantalla y atiende la sala. 105 minutos de capacitación más 15 de break. Reloj con atraso, botón para poner en pantalla la vista del bloque, marcar como hecho, ver todo e imprimir. El avance y el reloj se comparten entre celulares. Los datos entre llaves se completan en vivo con **las respuestas del evento abierto** (sin importar el filtro del proyector); con menos de 3 respuestas se ven puntos suspensivos, salvo la cantidad.

### Participantes
Todos los contactos, ordenados por costo mensual del diagnóstico (a quién llamar primero). Filtros por evento, rubro, localidad y nivel. Botón de WhatsApp con mensaje editable por tipo de curso (variables `{nombre}`, `{negocio}`, `{frente}`, `{costo}`; el mensaje se guarda en ese navegador), email, estado (Nuevo, Contactado, Diagnóstico agendado, Propuesta enviada, Cliente, Descartado), notas, "También en" si el mismo WhatsApp asistió a otro evento y exportación CSV.

### Contenidos
Selector por tipo de evento.
- Diagnóstico: Preguntas, Niveles, Resultados, Casos, Guía del curso, Generales, Guion.
- Satisfacción: El bar, Roles, Preguntas, Acciones, Guion.

En el guion se editan título, quién, minutos, "decir" y "hacer" de cada bloque. Desde el panel no se agregan ni quitan bloques, ni se cambia la vista asociada o la marca "si hay tiempo".

### Estadísticas
Solo diagnóstico digital: promedios por rubro y localidad de todos los eventos reales (opción de incluir los de prueba), con CSV.

---

# 6. Tipo de evento 1: Diagnóstico digital

Cada asistente responde sobre **su propio negocio** y recibe su informe.

## Flujo del participante
1. Bienvenida (4 minutos, 17 preguntas). Pestaña con nombre del evento.
2. Datos: nombre, negocio, rubro, cantidad de personas, localidad, WhatsApp, **email opcional** y consentimiento. El contacto se guarda en este paso, aunque no termine.
3. 12 preguntas, una por pantalla: No (0), A veces o en parte (1), Sí (2).
4. Calculadora: 5 números.
5. Informe.

## Cálculo
- 4 frentes de 3 preguntas: Clientes, Operación, Datos, Personas. Puntaje de cada uno de 0 a 100.
- Índice general = puntos sobre 24, llevado a 100.
- Niveles: 1 (0–20), 2 (21–40), 3 (41–60), 4 (61–80), 5 (81–100).
- Frente más flojo: el de menor puntaje; en empate gana el primero en el orden anterior.
- Costo de tiempo por mes = horas semanales × valor hora × 4,3.
- Ventas perdidas por mes = consultas sin responder × (conversión/10) × ticket × 4,3 × 0,5.
- Costo total = suma, redondeada a miles.

## Informe
Medidor del índice, nivel y escala, cuatro frentes, comparación con el promedio (desde 5 casos; por rubro si hay 5, si no general; más la localidad si hay 5), costo mensual, texto de resultado según nivel y frente flojo (20 textos), caso ejemplo del frente flojo, próximo paso, y botones Compartir, Guardar como imagen y Descargar PDF. Los eventos de prueba no entran en los promedios de los reales.

## Vistas del proyector
Recepción · **Panorama** (índice promedio, negocios por nivel, radar de frentes, plata perdida por la sala) · **Frentes** (se baja de frente a pregunta, con desglose por rubro, tamaño y localidad) · **Quiénes están** (índice por rubro, tamaño y localidad; tocar filtra) · **Lo que cuesta** (total, tiempo, ventas, promedio, horas y costo por rubro).

Filtros: rubro, tamaño, localidad.

---

# 7. Tipo de evento 2: Satisfacción de clientes

Toda la sala responde como **clientes de un bar ficticio**, "Bar La Pausa", para ver en vivo qué se aprende al preguntar.

## Flujo del participante
1. Bienvenida.
2. Datos: nombre, negocio, WhatsApp, **email obligatorio** y consentimiento.
3. El servidor le asigna un rol (satisfecho, neutral o insatisfecho) al que menos gente tiene. Mismo QR para todos. Quien reingresa con el mismo WhatsApp conserva el rol; los abandonos liberan el cupo a los 15 minutos.
4. Encuesta en una sola página, con la historia del rol arriba: 6 aspectos del 1 al 5, recomendación del 0 al 10 y comentario opcional (200 caracteres, se proyecta sin nombre).
5. Pantalla de cierre: "Gracias por responder", "Mirá la pantalla…" y la pregunta de cierre. No hay informe individual.

## Cálculo
- Satisfacción = promedio de las 6 notas.
- NPS = % de 9 y 10 menos % de 0 a 6.
- "Conformes" = % de notas 4 o 5.

## Vistas del proyector
Recepción (con cuántos hay de cada tipo) · **Panorama** (satisfacción, NPS, lo que más duele) · **Por aspecto** (de peor a mejor, con detalle por tipo de cliente) · **Tipos de cliente** (los tres lado a lado: "el promedio engaña") · **Comentarios** (con botón Ocultar) · **Qué hacer** (acciones para los dos peores o el elegido).

Filtro: tipo de cliente.

---

# 8. Contenidos actuales (editables desde el panel)

## Diagnóstico digital

**Bienvenida:** En 4 minutos vas a saber en qué nivel de madurez digital está tu negocio, cuánto te cuesta hoy lo que se hace a mano y por dónde empezar.

**Consentimiento:** Acepto que Tacuara guarde mis respuestas para enviarme mi resultado y contactarme. Mis datos no se comparten con terceros.

**Rubros:** Comercio minorista, Gastronomía, Turismo y alojamiento, Servicios profesionales, Oficios, Salud y estética, Industria y producción, Agro, Otro.

**Tamaño:** Solo yo, 2 a 5, 6 a 20, Más de 20.

### Niveles
1. **Analógico** — Casi todo depende del papel y de la memoria.
2. **Inicial** — Hay algunas herramientas digitales, usadas por separado.
3. **Conectado** — Lo básico está en marcha, con huecos que cuestan tiempo y ventas.
4. **Organizado** — Los procesos principales están ordenados y dejan datos.
5. **Inteligente** — Los datos guían las decisiones y las herramientas trabajan juntas.

### Preguntas y temas de la guía

#### p1 · Clientes · Te buscan y no te encuentran
- Pregunta del test: ¿Tu negocio aparece en Google Maps con horarios y fotos actualizados?
- Idea: Si no estás bien en Google Maps, el cliente elige al de al lado
- Puntos: Reclamar o crear la ficha del negocio en Google; Horarios, fotos y teléfono al día, también en feriados; Pedir reseñas y responderlas, incluso las malas
- Pregunta a la sala: ¿Cuántos buscaron hoy algo en Google Maps antes de salir?
- Ejemplo en vivo: Mostrar en vivo la ficha de un comercio de la zona y qué le falta.

#### p2 · Clientes · WhatsApp como mostrador
- Pregunta del test: ¿Usás WhatsApp Business con catálogo y respuestas rápidas?
- Idea: El WhatsApp del negocio atiende más clientes que el mostrador, pero casi nadie lo ordena
- Puntos: Número del negocio separado del personal, con WhatsApp Business; Catálogo con precios para no repetir lo mismo; Respuestas rápidas, mensaje de ausencia y etiquetas
- Pregunta a la sala: ¿Cuántas consultas les quedaron sin responder esta semana?
- Ejemplo en vivo: Armar en pantalla tres respuestas rápidas con preguntas de la sala.

#### p3 · Clientes · Estar presente en redes
- Pregunta del test: ¿Publicás en redes al menos una vez por semana?
- Idea: No se trata de publicar mucho, sino de que el cliente vea que el negocio está vivo
- Puntos: Una publicación por semana sostenida vale más que diez de golpe; Mostrar productos, personas y detrás de escena; Dejar armado el mes en una hora
- Pregunta a la sala: ¿Cuándo fue la última vez que publicaron?
- Ejemplo en vivo: Armar entre todos un calendario de cuatro publicaciones.

#### p4 · Operación · Cobrar sin fricción
- Pregunta del test: ¿Cobrás con QR, link de pago o tarjeta?
- Idea: Cada forma de pago que falta es una venta que se pierde
- Puntos: QR interoperable, link de pago y tarjeta; Comparar comisiones y plazos de acreditación; Conciliar lo cobrado todos los días
- Pregunta a la sala: ¿Alguien se fue sin comprar porque no aceptaban su forma de pago?
- Ejemplo en vivo: Generar un link de pago de prueba y mostrar cómo llega al cliente.

#### p5 · Operación · Facturar sin perder horas
- Pregunta del test: ¿Facturás de forma electrónica desde el celular o la compu?
- Idea: La factura no debería ser un trámite de fin de mes
- Puntos: Facturar en el momento de la venta, desde el celular; Guardar los datos de clientes y productos frecuentes; Revisar con el contador qué conviene según la categoría
- Pregunta a la sala: ¿Cuánto tiempo por semana se les va en facturar?
- Ejemplo en vivo: Comparar el tiempo de facturar al momento contra juntar todo a fin de mes.

#### p6 · Operación · El stock que avisa
- Pregunta del test: ¿Llevás el stock o los pedidos en una planilla o sistema, no en papel?
- Idea: El stock en la cabeza o en el cuaderno sale caro: faltantes y mercadería parada
- Puntos: Una planilla simple con entradas, salidas y mínimo; Alerta cuando un producto baja del mínimo; Detectar lo que no rota y decidir qué hacer
- Pregunta a la sala: ¿Les pasó no tener algo que un cliente pedía?
- Ejemplo en vivo: Abrir una planilla modelo y cargar tres productos de alguien de la sala.

#### p7 · Datos · Saber qué se vende
- Pregunta del test: ¿Sabés cuáles son tus 5 productos o servicios más vendidos del mes?
- Idea: Sin saber qué se vende más, se compra y se promociona a ciegas
- Puntos: Registrar cada venta por producto; Mirar los cinco más vendidos y los cinco que más margen dejan; Decidir compras y promociones con esa lista
- Pregunta a la sala: ¿Podrían decir ya mismo sus 5 productos más vendidos del mes?
- Ejemplo en vivo: Pedir a alguien su lista de memoria y discutir cómo comprobarla.

#### p8 · Datos · Escuchar al cliente
- Pregunta del test: ¿Les preguntaste alguna vez a tus clientes qué opinan, con una encuesta?
- Idea: El cliente insatisfecho no se queja: no vuelve
- Puntos: Encuesta corta, de tres preguntas como máximo; Pedirla en el momento justo, con un QR o por WhatsApp; Contar qué se cambió a partir de las respuestas
- Pregunta a la sala: ¿Cuándo fue la última vez que le preguntaron a un cliente qué opina?
- Ejemplo en vivo: Usar este mismo curso como ejemplo de encuesta con QR.

#### p9 · Datos · Los números del mes
- Pregunta del test: ¿Revisás tus números (ventas, gastos, margen) al menos una vez por mes?
- Idea: Vender más no sirve si no se sabe cuánto queda
- Puntos: Separar la plata del negocio de la personal; Ventas, gastos y margen en una sola hoja; Una fecha fija por mes para revisarlo
- Pregunta a la sala: ¿Saben cuánto ganaron el mes pasado?
- Ejemplo en vivo: Calcular en pantalla el margen de un producto con precios de la sala.

#### p10 · Personas · El equipo organizado
- Pregunta del test: ¿Tu equipo se organiza con alguna herramienta además del WhatsApp personal?
- Idea: El grupo de WhatsApp personal no es un sistema de trabajo
- Puntos: Un solo lugar para tareas y pedidos; Cada tarea con responsable y fecha; Herramientas gratuitas: calendario y tablero compartido
- Pregunta a la sala: ¿Cuántas veces se perdió un pedido entre mensajes?
- Ejemplo en vivo: Armar un tablero de tres columnas con un pedido real.

#### p11 · Personas · Cuidar las cuentas
- Pregunta del test: ¿Tus cuentas importantes tienen verificación en dos pasos?
- Idea: Perder el WhatsApp o el Instagram del negocio puede frenarlo por semanas
- Puntos: Verificación en dos pasos en WhatsApp, correo y redes; Contraseñas distintas, guardadas en un gestor; Nunca compartir códigos que llegan por mensaje
- Pregunta a la sala: ¿Conocen a alguien a quien le robaron una cuenta?
- Ejemplo en vivo: Activar entre todos, en el momento, la verificación en dos pasos de WhatsApp.

#### p12 · Personas · La IA en el negocio
- Pregunta del test: ¿Usás alguna herramienta de inteligencia artificial para tu trabajo?
- Idea: La IA no reemplaza el orden: primero se ordena, después se potencia
- Puntos: Redactar respuestas, publicaciones y descripciones; Revisar siempre lo que produce antes de usarlo; No cargar datos personales de clientes
- Pregunta a la sala: ¿Quién ya usó alguna IA para su negocio y para qué?
- Ejemplo en vivo: Redactar en vivo una publicación para el negocio de un voluntario.

### Calculadora
- ¿Cuántas horas por semana se van en tareas manuales que se repiten? (Anotar pedidos, pasar datos, buscar papeles, responder siempre lo mismo. Ej.: 10 Máximo 80)
- ¿Cuánto vale aproximadamente una hora de trabajo en tu negocio? (En pesos. Ej.: 5000 Máximo 200000)
- ¿Cuántas consultas por semana quedan sin responder o se responden tarde? (Por WhatsApp, redes o teléfono. Ej.: 8 Máximo 500)
- ¿Cuánto gasta en promedio un cliente cuando te compra? (En pesos. Ej.: 25000 Máximo 10000000)
- De cada 10 consultas, ¿cuántas terminan en venta? (Un número de 0 a 10. Ej.: 3 Máximo 10)

### Próximo paso del informe
Antes de incorporar nuevas herramientas, conviene hacer un diagnóstico detallado de tus procesos.

### Casos del informe (inventados)
- **Clientes:** Ejemplo ilustrativo: una rotisería respondía los pedidos por WhatsApp cuando podía. Armó un catálogo con precios, sumó respuestas rápidas y completó su ficha de Google Maps. En dos meses dejó de repetir el menú a mano y las consultas sin responder bajaron de 20 a 4 por semana.
- **Datos:** Ejemplo ilustrativo: una tienda de ropa compraba según lo que recordaba haber vendido. Empezó a anotar ventas por producto y a revisarlas una vez por mes. Descubrió que cinco artículos explicaban la mitad de la facturación y dejó de reponer los que casi no salían.
- **Operación:** Ejemplo ilustrativo: una ferretería anotaba el stock en un cuaderno y hacía las facturas al cierre. Pasó a registrar cada venta en el momento, con una planilla y facturación desde el celular. El cierre del día pasó de una hora y media a veinte minutos.
- **Personas:** Ejemplo ilustrativo: en un centro de estética los turnos vivían en el teléfono personal de la dueña. Pasaron a una agenda compartida y activaron la verificación en dos pasos. El equipo confirma turnos sin consultarla y las cuentas del negocio quedaron protegidas.

### Textos de resultado (nivel × frente más flojo)

#### Nivel 1 Analógico · Clientes
Hoy tus clientes llegan sobre todo porque ya te conocen o porque pasan por la puerta. Quien te busca desde el celular probablemente no encuentra tu horario, tus fotos ni lo que ofrecés, y termina eligiendo al que sí aparece.

Para empezar no hace falta invertir en publicidad. Una ficha de Google Maps completa, un WhatsApp Business con catálogo y una publicación por semana ya cambian cómo te ven. Son cosas que se hacen desde el teléfono y no tienen costo.

#### Nivel 1 Analógico · Operación
Gran parte del trabajo diario se resuelve a mano: cobrar, anotar pedidos, controlar lo que queda, hacer las facturas. Funciona, pero depende de que alguien se acuerde de todo y le quita horas a atender y vender.

El primer salto es chico y se nota rápido: aceptar pagos con QR o link, facturar desde el celular y pasar los pedidos del cuaderno a una planilla simple. Conviene ordenar una cosa por vez y sostenerla antes de sumar otra.

#### Nivel 1 Analógico · Datos
Muchas decisiones se toman por intuición: qué comprar, qué precio poner, qué conviene ofrecer. La experiencia vale mucho, pero sin números a mano es difícil saber qué deja ganancia y qué solo da trabajo.

Alcanza con empezar a registrar lo básico: cuánto entra, cuánto sale y qué se vende más. Con un mes de anotaciones ordenadas ya aparecen respuestas. Preguntarles a tus clientes qué opinan completa lo que los números no muestran.

#### Nivel 1 Analógico · Personas
El negocio depende mucho de lo que cada uno recuerda y de los mensajes que van y vienen por el teléfono personal. Además, si las cuentas importantes tienen solo una contraseña, un robo o un olvido puede dejarte sin WhatsApp o sin redes justo cuando más los necesitás.

Empezá por proteger: activá la verificación en dos pasos hoy mismo. Después acordá un lugar único donde anotar tareas y pedidos, aunque sea una lista compartida. Con eso se pierden menos cosas en el camino.

#### Nivel 2 Inicial · Clientes
Tu negocio ya usa algunas herramientas, pero tus clientes todavía no te encuentran ni te contactan con facilidad. Puede que tengas redes o WhatsApp, y que estén desactualizados, incompletos o respondidos cuando se puede.

Ahí hay una oportunidad concreta: que la información esté al día en todos lados, que el catálogo evite repetir lo mismo diez veces y que las respuestas rápidas sostengan la atención cuando estás ocupado. Cada consulta que se responde a tiempo es una venta que no se enfría.

#### Nivel 2 Inicial · Operación
Ya diste algunos pasos digitales, pero la operación diaria todavía se apoya en tareas que se repiten: pasar datos de un lado a otro, revisar el stock a ojo, armar comprobantes al final del día.

Cuando cobros, facturación y pedidos quedan registrados en el momento, se reducen los errores y deja de hacer falta reconstruir todo después. Mirá cuál de esas tareas te lleva más tiempo y empezá por esa.

#### Nivel 2 Inicial · Datos
Tenés herramientas en marcha y cada una guarda información, pero casi no se usa para decidir. Es común saber cuánto se vendió y no saber cuánto quedó, o qué producto sostiene el negocio.

Una revisión mensual de ventas, gastos y margen, aunque sea en una planilla, cambia la conversación. Sumá una encuesta corta a tus clientes y vas a tener dos miradas: qué pasa con tus números y por qué.

#### Nivel 2 Inicial · Personas
Hay herramientas dando vueltas, pero cada persona las usa a su manera. Lo importante termina en chats personales y, cuando alguien falta, cuesta saber en qué quedó cada cosa.

Conviene acordar reglas simples: dónde se anota un pedido, quién responde y cómo se avisa que está listo. Sumá la verificación en dos pasos en las cuentas del negocio. Con ese orden, incorporar herramientas nuevas después es mucho más fácil.

#### Nivel 3 Conectado · Clientes
Tu negocio tiene una base digital que ya rinde. Lo que más puede mejorar es el camino del cliente: cómo te descubre, cómo pregunta y cuánto tarda en recibir respuesta.

Revisá ese recorrido como si fueras un cliente nuevo. Buscate en Google, escribí a tu propio WhatsApp fuera de horario, mirá tu última publicación. Los huecos que encuentres son ventas que hoy dependen de la paciencia del otro. Con respuestas automáticas, catálogo al día y presencia constante se cubren en buena parte.

#### Nivel 3 Conectado · Operación
Lo básico está en marcha y lo digital ya forma parte del día a día. La traba suele estar en la operación: sistemas que no se hablan, datos que se cargan dos veces y controles que todavía se hacen a mano.

El paso siguiente no es sumar más aplicaciones, sino conectar lo que ya tenés. Dibujá en una hoja el recorrido de un pedido, desde que entra hasta que se cobra. Donde haya que copiar, preguntar o buscar, ahí se está yendo tiempo.

#### Nivel 3 Conectado · Datos
Tu negocio funciona con herramientas digitales y genera información todos los días. Falta aprovecharla: elegir pocos números que importen y mirarlos siempre en la misma fecha.

Podés arrancar con cuatro: ventas del mes, margen, productos más vendidos y consultas que terminan en compra. Con eso se decide mejor qué reponer, qué promocionar y qué dejar de ofrecer. Escuchar a tus clientes de forma ordenada te muestra además lo que todavía no estás viendo.

#### Nivel 3 Conectado · Personas
Las herramientas están y el negocio responde, pero mucho conocimiento sigue en la cabeza de pocas personas. Eso hace difícil delegar, tomarse unos días o sumar a alguien nuevo.

Escribir cómo se hacen las tareas frecuentes, usar un tablero compartido y cuidar los accesos da tranquilidad y margen para crecer. La inteligencia artificial puede ayudar a redactar respuestas, publicaciones o instructivos, una vez que está claro cómo se trabaja.

#### Nivel 4 Organizado · Clientes
Tu negocio está bien organizado puertas adentro. Donde hay más para ganar es hacia afuera: que lo que hacés bien se note y que cada consulta tenga seguimiento.

Pensá en el cliente que preguntó y no compró, o en el que compró una vez y no volvió. Registrar esas consultas, volver a escribir con un motivo concreto y pedir reseñas a quienes quedaron conformes suele rendir más que publicar más seguido.

#### Nivel 4 Organizado · Operación
Tenés buena parte del negocio ordenada y con registro. Lo que queda por pulir está en la operación: los últimos pasos manuales, las excepciones y las tareas que solo una persona sabe resolver.

Buscá lo que se repite todas las semanas siguiendo siempre la misma regla, como avisos, reposición o conciliación de cobros. Son buenos candidatos para automatizar. Antes de automatizar, simplificá: un proceso confuso, hecho más rápido, sigue siendo confuso.

#### Nivel 4 Organizado · Datos
Tu negocio trabaja con orden y deja datos en cada paso. El siguiente salto es pasar de mirar lo que pasó a anticiparse: qué se va a vender, cuándo conviene comprar y qué clientes se están alejando.

Para eso sirve reunir la información en un solo tablero, compararla mes contra mes y definir de antemano qué vas a hacer cuando un número cambie. Un dato que no modifica ninguna decisión es solo un adorno.

#### Nivel 4 Organizado · Personas
Los procesos principales están encaminados. Lo que puede frenar el próximo crecimiento es cómo se coordina el equipo: quién decide qué, cómo se transmite lo aprendido y qué tan protegidos están los accesos.

Revisá quién tiene cada contraseña, qué pasa si alguien se va y cuánto tarda en rendir una persona nueva. Instructivos cortos, roles claros y un uso acordado de la inteligencia artificial hacen que el negocio dependa menos de que estés en todo.

#### Nivel 5 Inteligente · Clientes
Tu negocio está entre los más avanzados en lo digital. Dentro de ese nivel, el frente con más margen es la relación con tus clientes.

Ya no se trata de estar presente sino de conocerlos mejor: qué compran juntos, cada cuánto vuelven, por dónde prefieren que los contactes. Con esa información podés hablarle distinto a cada grupo y medir qué acciones traen ventas y cuáles solo traen visitas.

#### Nivel 5 Inteligente · Operación
Tu negocio está entre los más avanzados en lo digital. Si algo queda por ganar, está en la operación: integraciones que todavía requieren una mano y controles que podrían avisar solos.

Conviene medir tiempos de punta a punta, no tarea por tarea, y revisar qué pasa cuando un sistema falla o se corta internet. La robustez, con respaldos y un plan simple para seguir atendiendo, vale tanto como la velocidad.

#### Nivel 5 Inteligente · Datos
Tu negocio está entre los más avanzados en lo digital. El desafío ahora es que los datos sostengan decisiones cada vez más finas.

Podés probar cambios de a uno y comparar resultados, proyectar la demanda según la temporada y cruzar lo que dicen los números con lo que dicen tus clientes. También vale revisar la calidad de lo que se carga: un buen análisis sobre datos incompletos lleva a conclusiones equivocadas.

#### Nivel 5 Inteligente · Personas
Tu negocio está entre los más avanzados en lo digital. Lo que sostiene ese nivel en el tiempo son las personas: que el equipo entienda las herramientas, proponga mejoras y pueda trabajar sin depender de uno solo.

Reservá un momento fijo para aprender y revisar cómo se usa la inteligencia artificial: qué datos se pueden compartir, quién verifica lo que produce y en qué tareas ahorra tiempo de verdad. Mantené al día los accesos y los permisos de cada uno.

## Satisfacción de clientes

**Negocio ficticio:** Bar La Pausa

- **Bienvenida:** Por unos minutos vas a ser cliente de un bar. Te vamos a contar cómo fue tu visita y vos respondés como lo haría ese cliente.
- **Consentimiento:** Acepto que Tacuara guarde mis datos y respuestas para contactarme. Mis datos no se comparten con terceros.
- **Recomendación:** Del 0 al 10, ¿qué tan probable es que recomiendes este bar a un amigo?
- **Comentario:** Si pudieras decirle algo al dueño, ¿qué le dirías?
- **Cierre:** ¿Y tus clientes? ¿Qué contestarían hoy?

### Roles
- **Cliente satisfecho:** Fuiste un viernes a la tarde con dos amigos. La mesa estaba limpia, te recomendaron la picada de la casa y estuvo muy buena. La pasaste bien y te quedaste más de lo pensado. El único detalle: la cuenta tardó en llegar.
- **Cliente neutral:** Fuiste a almorzar un día de semana. La comida estuvo correcta, sin nada especial. Tardó más de lo que esperabas y el precio te pareció algo alto para lo que era. Nadie pasó a preguntar si estaba todo bien.
- **Cliente insatisfecho:** Fuiste un sábado a la noche. Esperaste 40 minutos, te trajeron mal el pedido y nadie se disculpó. La música estaba tan fuerte que no podías conversar y, al pagar, no aceptaban billetera virtual.

### Aspectos y acciones

#### Atención
- Pregunta de la encuesta: ¿Cómo fue la atención del personal?
- Idea: La atención es lo que más se recuerda y lo que más se cuenta.
- Acciones: Definir cómo se recibe, se acompaña y se despide a cada cliente; Pasar por la mesa a preguntar antes de que haya una queja; Acordar qué hacer ante un error: disculparse y compensar en el momento
- Pregunta a la sala: ¿Cuándo dejaron de volver a un lugar por cómo los atendieron?

#### Tiempo de espera
- Pregunta de la encuesta: ¿Qué te pareció el tiempo de espera?
- Idea: La espera sin información se siente el doble de larga.
- Acciones: Avisar la demora estimada al tomar el pedido; Medir los tiempos en las horas de más gente y reforzarlas; Preparar por adelantado lo que más se pide
- Pregunta a la sala: ¿Cuánto esperan antes de empezar a molestarse?

#### Comida y bebida
- Pregunta de la encuesta: ¿Qué te pareció la calidad de la comida y la bebida?
- Idea: La calidad tiene que ser la misma un martes que un sábado.
- Acciones: Escribir las recetas y porciones de lo más vendido; Revisar el pedido antes de que salga a la mesa; Registrar qué vuelve o se devuelve, y por qué
- Pregunta a la sala: ¿Les pasó que un plato favorito saliera distinto?

#### Precio
- Pregunta de la encuesta: ¿Cómo fue el precio en relación con lo que recibiste?
- Idea: Caro es cuando lo que se recibe no justifica lo que se paga.
- Acciones: Precios visibles, sin sorpresas al momento de pagar; Armar combos u opciones para distintos presupuestos; Sumar valor que cueste poco: presentación, un detalle, rapidez
- Pregunta a la sala: ¿Qué los hace sentir que pagaron bien por algo?

#### Ambiente
- Pregunta de la encuesta: ¿Qué tan cómodo te sentiste en el lugar?
- Idea: El ambiente decide cuánto se queda el cliente y cuánto consume.
- Acciones: Ajustar el volumen según el horario y el público; Revisar limpieza de mesas y baños con una frecuencia fija; Cuidar luz, temperatura y comodidad de los asientos
- Pregunta a la sala: ¿Qué los hace irse antes de un lugar?

#### Formas de pago
- Pregunta de la encuesta: ¿Qué tan fácil fue pagar?
- Idea: El pago es el último recuerdo: si falla, tapa todo lo bueno.
- Acciones: Aceptar billeteras virtuales, QR y tarjeta; Mostrar en la entrada las formas de pago; Llevar la cuenta apenas se pide, o permitir pagar desde la mesa
- Pregunta a la sala: ¿Alguien se quedó sin poder pagar como quería?

---

# 9. Guiones completos de los presentadores

A conduce; B maneja la pantalla y atiende la sala. Entre llaves: datos en vivo de la sala.

## Guion: Diagnóstico digital

105 minutos de capacitación + 15 de break. Sin los bloques "si hay tiempo": 90 minutos.

### 1. Bienvenida
Min 0–8 · A y B · En pantalla: Recepción (QR)

**Decir**
- A: Gracias por venir. Hoy no vienen a escuchar teoría: vamos a trabajar con los datos de los negocios que están en esta sala.
- A: Transformación digital no es comprar un programa ni abrir un Instagram. Es que el negocio funcione mejor: que no se escapen clientes, que no se pierdan horas y que las decisiones no se tomen a ojo.
- B: Nos presentamos y contamos en una frase qué vamos a hacer: primero responden, después miramos juntos qué salió.
- A: Nadie va a ver en la pantalla datos de un negocio en particular. Solo números de la sala.

**Hacer**
- Dejar el QR proyectado desde antes de que llegue la gente
- Probar el wifi o los datos móviles del salón
- Preguntar quiénes tienen negocio propio y de qué rubro, a mano alzada

### 2. Cada uno responde su diagnóstico
Min 8–20 · B · En pantalla: Recepción (QR)

**Decir**
- B: Saquen el celular y apunten la cámara al código. Son unos 4 minutos.
- B: Respondan con lo que pasa hoy, no con lo que quisieran. Si la respuesta es "a veces", marquen "a veces": acá nadie aprueba ni desaprueba.
- B: En las cuentas del final alcanza con un número aproximado.
- A: Ya respondieron {respuestas}. Mientras terminan, piensen cuál es la tarea del negocio que más tiempo les come.

**Hacer**
- B recorre la sala ayudando a escanear
- Si alguien no tiene cámara con lector, que use Google Lens o escriba la dirección que está en pantalla
- Tener a mano un celular propio para quien no tenga
- No avanzar hasta que responda la mayoría

### 3. La foto de la sala
Min 20–30 · A · En pantalla: Panorama

**Decir**
- A: Este es el promedio de la sala: {indice} sobre 100. No es una nota, es un punto de partida.
- A: Miren cuántos negocios hay en cada nivel. Cualquiera que sea el suyo, lo que importa es cuál es el paso siguiente.
- A: El frente más flojo de esta sala es {frente}. Por ahí vamos a empezar.
- A: Y este número es lo que, según lo que ustedes cargaron, se está perdiendo por mes: {costo}. Es una estimación, pero sale de sus propios datos.

**Hacer**
- Hacer una pausa después de mostrar el monto
- Preguntar: ¿les sorprende?
- B anota las reacciones para retomarlas en el cierre

### 4. Los cuatro frentes
Min 30–40 · A · En pantalla: Frentes

**Decir**
- A: Miramos el negocio desde cuatro lados: cómo llegan y se atienden los clientes, cómo se opera, qué datos se usan y cómo trabajan las personas.
- A: Ninguno funciona solo. Cobrar con QR sirve poco si después nadie sabe qué se vendió.
- A: Hoy la sala está más floja en {frente}. Vamos a entrar ahí.

**Hacer**
- B abre cada frente desde el celular a medida que A lo nombra
- Pedir un ejemplo de la sala por cada frente

### 5. El tema más flojo
Min 40–55 · B · En pantalla: Frentes

**Decir**
- B: Empezamos por lo que más les falta como grupo.
- B: Antes de dar la idea, hacemos la pregunta a la sala y escuchamos dos o tres casos.
- B: Cerramos con una sola cosa concreta que pueden hacer esta semana.

**Hacer**
- Abrir la Guía: el primero de la lista es el tema a tratar, con su idea, sus puntos, la pregunta y el ejemplo
- Mostrar la pregunta en pantalla desde la Guía
- Marcar el tema como visto al terminar
- A escribe en un pizarrón los problemas que van contando

### 6. Break
Min 55–70 · A y B · En pantalla: Recepción (QR)

**Decir**
- A: Cortamos 15 minutos. Si alguien llegó tarde, puede responder ahora.

**Hacer**
- Dejar el QR en pantalla
- Conversar de a uno: escuchar qué les preocupa, sin ofrecer nada
- Anotar en Participantes quién mostró interés, apenas se pueda

### 7. Los dos temas que siguen
Min 70–90 · A y B · En pantalla: Frentes

**Decir**
- A: Volvemos con los dos temas que siguen en la lista de la sala.
- B: En cada uno: la pregunta primero, después la idea y el ejemplo.
- A: Fíjense que muchos de estos problemas se tocan entre sí: resolver uno suelto suele dejar otro al descubierto.

**Hacer**
- Seguir el orden de la Guía
- Si hay mucho debate, quedarse en un solo tema y hacerlo bien
- Marcar como visto lo que ya se habló

### 8. Quiénes están en la sala (si hay tiempo)
Min 90–95 · B · En pantalla: Quiénes están

**Decir**
- B: Así se ve por rubro, por tamaño y por localidad. No es una competencia: sirve para ver que los problemas se repiten.
- B: ¿Alguien de otro rubro resolvió algo que les sirva a los demás?

**Hacer**
- Los grupos con menos de 3 respuestas no muestran datos: no insistir en ellos
- No nombrar negocios

### 9. Lo que cuesta no cambiar
Min 95–105 · A · En pantalla: Lo que cuesta

**Decir**
- A: Entre tareas hechas a mano y consultas que se pierden, la sala deja {costo} por mes.
- A: En promedio son {horas} horas por semana en tareas manuales. Piensen qué harían con ese tiempo.
- A: No todo se recupera, y no todo de golpe. La pregunta es cuánto de esto quieren seguir pagando.

**Hacer**
- Aclarar que es una estimación hecha con lo que cada uno cargó
- Pedir que cada uno mire su número en su informe
- Silencio de unos segundos antes de seguir

### 10. Por dónde empiezo yo (si hay tiempo)
Min 105–115 · B · En pantalla: Panorama

**Decir**
- B: Abran su informe. Miren su frente más flojo.
- B: Escriban en el celular o en un papel una sola cosa que van a cambiar este mes, quién la va a hacer y para cuándo.
- B: Si no pueden ponerle responsable y fecha, todavía es un deseo.

**Hacer**
- Dar 4 minutos para escribir
- Pedir a dos o tres que la lean
- Señalar con respeto cuándo una idea en realidad son varias juntas

### 11. Cierre
Min 115–120 · A · En pantalla: Panorama

**Decir**
- A: Hoy vieron dónde están. Sin eso no se puede decidir hacia dónde ir.
- A: Cambiarlo lleva orden: decidir por dónde empezar, sostenerlo cuando aparece el día a día y medir si funcionó.
- A: Su informe queda en el enlace que tienen en el celular. Guárdenlo y vuelvan a mirarlo dentro de un tiempo.
- A y B: Gracias. Nos quedamos un rato por si quieren charlar.

**Hacer**
- No ofrecer servicios ni precios desde el frente
- Quedarse disponibles al terminar
- Cerrar el evento en el panel para que no entren respuestas nuevas
- Anotar notas de seguimiento ese mismo día

## Guion: Satisfacción de clientes

105 minutos de capacitación + 15 de break. Sin los bloques "si hay tiempo": 85 minutos.

### 1. Bienvenida
Min 0–8 · A y B · En pantalla: Recepción (QR)

**Decir**
- A: Gracias por venir. Hoy hablamos de algo que todos creen saber: qué piensan sus clientes.
- A: Levante la mano quien tenga claro por qué dejó de volver su último cliente perdido.
- A: Muchas veces no avisa. No se queja: simplemente no vuelve.
- B: Para verlo en vivo, hoy todos van a ser clientes del mismo bar.

**Hacer**
- Dejar el QR proyectado desde antes
- Anotar en un pizarrón cómo creen hoy que saben si un cliente quedó conforme

### 2. Hoy todos son clientes
Min 8–18 · B · En pantalla: Recepción (QR)

**Decir**
- B: Escaneen el código y completen sus datos.
- B: A cada uno le va a tocar un cliente distinto. Lean la historia de arriba antes de responder, y respondan como esa persona, no como ustedes.
- B: No le cuenten al de al lado qué les tocó.
- B: El comentario del final es opcional, pero ahí aparece lo más interesante. Se muestra sin nombre.

**Hacer**
- Recorrer la sala y verificar que lean la historia
- Mirar en pantalla que los tres grupos queden parejos
- No avanzar hasta que responda la mayoría

### 3. Lo que diría el dueño
Min 18–28 · A · En pantalla: Panorama

**Decir**
- A: Ya respondieron {respuestas}. La satisfacción general es {promedio} sobre 5.
- A: Si fueran el dueño y vieran solo este número, ¿se preocuparían?
- A: Esta otra medida mira si lo recomendarían: da {nps}. Toma a los que lo recomiendan con ganas (9 y 10) y les resta los que no lo recomiendan (0 a 6). Los de 7 y 8 no suman ni restan.
- A: Y lo que más duele hoy es {aspecto}.

**Hacer**
- Escuchar dos o tres respuestas antes de seguir
- No mostrar todavía los grupos: es el golpe del bloque siguiente

### 4. El promedio engaña
Min 28–40 · A · En pantalla: Tipos de cliente

**Decir**
- A: Acá está lo que escondía el número general. En el bar hubo tres experiencias muy distintas.
- A: El cliente insatisfecho puntuó {insatisfecho}. El promedio lo tapaba.
- A: ¿Cuál de los tres grupos habla más cuando sale del local?
- A: Medir sin separar es como tomar la temperatura promedio de todo un hospital.

**Hacer**
- Pedir a una persona de cada tipo de cliente que cuente la historia que le tocó
- B filtra por tipo de cliente desde la pantalla si sirve

### 5. Lo que el número no dice (si hay tiempo)
Min 40–50 · B · En pantalla: Comentarios

**Decir**
- B: El puntaje dice cuánto. El comentario dice por qué.
- B: Leemos algunos. ¿Cuál se podría haber resuelto en el momento?
- B: ¿Cuántas de estas cosas se las diría un cliente en la cara al dueño?

**Hacer**
- Revisar antes los comentarios en el celular y ocultar los que no sumen
- Leer tres o cuatro en voz alta

### 6. Dónde está el problema
Min 50–60 · A · En pantalla: Por aspecto

**Decir**
- A: Ahora ordenado de peor a mejor. Primero: {aspecto}, con {nota} sobre 5.
- A: No se puede arreglar todo a la vez. Esto dice por dónde empezar.
- A: Ojo: el mismo aspecto puede doler mucho a un tipo de cliente y nada a otro.

**Hacer**
- B abre el detalle del peor aspecto y muestra la diferencia entre grupos

### 7. Break
Min 60–75 · A y B · En pantalla: Recepción (QR)

**Decir**
- A: Cortamos 15 minutos. Piensen en la última vez que se fueron molestos de un lugar y no dijeron nada.

**Hacer**
- Conversar de a uno: escuchar, sin ofrecer nada
- Anotar quién contó un problema concreto de su negocio

### 8. Qué hacer con lo peor
Min 75–90 · B · En pantalla: Qué hacer

**Decir**
- B: Medir sin hacer nada es peor que no medir: el cliente opinó y no pasó nada.
- B: Sobre {aspecto}: antes de ver las ideas, ¿qué harían ustedes?
- B: Comparemos con estas tres acciones.

**Hacer**
- Mostrar las acciones del peor aspecto desde la Guía
- Marcar cuáles no cuestan dinero
- Preguntar quién sería responsable de cada una

### 9. El segundo problema, cada uno el suyo (si hay tiempo)
Min 90–100 · B · En pantalla: Por aspecto

**Decir**
- B: Ahora cada uno es el dueño del bar y tiene que resolver el segundo problema de la lista.
- B: Escriban en el celular o en un papel una acción, quién la haría, para cuándo y cómo van a saber si funcionó.
- A: ¿Quién quiere contar la suya?

**Hacer**
- B abre el segundo aspecto de la lista
- Dar 4 minutos para que cada uno escriba
- Pedir a dos o tres que la lean y comentarlas
- Si falta tiempo, responderlo entre todos en voz alta

### 10. Del bar a su negocio
Min 100–115 · A · En pantalla: Panorama

**Decir**
- A: Cambien el bar por su negocio.
- A: ¿Qué les preguntarían a sus clientes? ¿En qué momento? ¿Quién leería las respuestas? ¿Qué harían con una mala?
- A: Hoy salió rápido porque ya estaba preparado: las preguntas, a quién se le preguntaba y qué mirar. Ahí está la parte difícil.

**Hacer**
- Dejar las preguntas en el aire: no explicar cómo armar la encuesta
- Dar un par de minutos para que cada uno lo piense

### 11. Cierre
Min 115–120 · A · En pantalla: Tipos de cliente

**Decir**
- A: Se llevan una idea: el promedio tranquiliza, el detalle avisa.
- A: Sus clientes ya tienen una opinión. La diferencia está en si alguien la escucha.
- A y B: Gracias. Nos quedamos un rato por si quieren charlar.

**Hacer**
- No ofrecer servicios ni precios desde el frente
- Quedarse disponibles al terminar
- Cerrar el evento en el panel
- Anotar notas de seguimiento ese mismo día

---

# 10. Pruebas, datos y pendientes

## Herramientas de prueba
- `npm run simular -- prueba 50` y `npm run simular -- prueba-clientes 30` (participantes simulados, solo eventos de prueba).
- `npm run test:seguridad`: comprueba que con la clave pública no se lee ninguna tabla.
- `supabase/tests/*.sql`: pruebas de la base.
- `npm run build`: chequeo de tipos y compilación.

## Datos al 07/12/2026
- `prueba` (diagnóstico, de prueba): 62 contactos.
- `prueba-clientes` (satisfacción, de prueba): 31 contactos.
- `aristobulo-del-valle` (diagnóstico): 0 contactos, **todavía marcado "de prueba"**.

## No verificado por Claude Code
Las pantallas del panel se probaron con datos simulados, no con una sesión real. Falta comprobar: impresión del guion, guion sincronizado entre dos teléfonos y el formulario en un iPhone y un Android reales.

## Pendientes
1. Antes del curso real, quitar la marca "de prueba" a `aristobulo-del-valle` (si no, no entra en los promedios y aparece "Vaciar", que borra todo).
2. Ensayo completo con proyector y dos celulares.
3. Revisar los textos escritos por Claude: resultados, casos, temas, historias, acciones y guiones. Los casos son **inventados** (dicen "Ejemplo ilustrativo", con cifras que no salen de ningún negocio real).
4. Desactivar el registro de usuarios nuevos en Supabase.
5. Exportar el CSV después de cada curso: el plan gratuito no hace copias de seguridad.
6. Definir si el email pasa a ser obligatorio también en el diagnóstico.
7. El `README.md` todavía dice que la publicación está pendiente.

## Cómo sumar un tercer tipo de evento
Carpeta en `src/actividades/` (Formulario, Informe, Tablero, Temario), línea en `registro.ts`, entrada en `core/admin/panel.ts`, secciones en `Contenidos.tsx`, y una migración que amplíe el tipo permitido, valide, calcule, arme estadísticas y cargue contenidos (incluido su guion).
