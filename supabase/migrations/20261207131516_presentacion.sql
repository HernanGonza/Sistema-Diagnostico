-- Etapa 2: estadísticas de la sala, temas de la guía y canal privado de la presentación.

create function privado.estadisticas_diagnostico(p_evento uuid, p_filtros jsonb) returns jsonb
language sql stable set search_path = '' as $$
with todas as (
  select segmentos as s, datos -> 'respuestas' as r, datos -> 'calculadora' as c, resultado as x
  from public.respuestas where evento_id = p_evento
),
f as (
  select * from todas
  where (p_filtros ->> 'rubro' is null or s ->> 'rubro' = p_filtros ->> 'rubro')
    and (p_filtros ->> 'empleados' is null or s ->> 'empleados' = p_filtros ->> 'empleados')
    and (p_filtros ->> 'localidad' is null or s ->> 'localidad' = p_filtros ->> 'localidad')
),
dims as (select unnest(array['rubro', 'empleados', 'localidad']) as d),
-- Valores presentes en la sala (para los filtros), sin aplicar filtros.
opciones as (
  select d, jsonb_agg(jsonb_build_object('valor', v, 'n', n) order by n desc, v) as lista
  from (select d, s ->> d as v, count(*) as n from todas cross join dims group by d, s ->> d) t
  group by d
),
base as (select jsonb_build_object(
  'total', (select count(*) from f),
  'total_sala', (select count(*) from todas),
  'suficiente', (select count(*) >= 3 from f),
  'opciones', coalesce((select jsonb_object_agg(d, lista) from opciones), '{}')
) as j),
-- Un segmento con menos de 3 respuestas no muestra ningún dato.
segmentos as (
  select d, jsonb_agg(
    case when n < 3 then jsonb_build_object('valor', v, 'oculto', true)
    else jsonb_build_object('valor', v, 'n', n, 'indice', indice, 'costo', costo) end
    order by (n < 3), indice desc, v) as lista
  from (
    select d, s ->> d as v, count(*) as n,
           round(avg((x ->> 'indice')::numeric)) as indice,
           sum((x ->> 'costo_total')::numeric) as costo
    from f cross join dims group by d, s ->> d
  ) t group by d
),
valores as (
  select p.id, (f.r ->> p.id)::int as v, f.s
  from f cross join (select 'p' || i as id from generate_series(1, 12) i) p
),
preguntas as (
  select id, jsonb_build_object(
    'no', count(*) filter (where v = 0),
    'parcial', count(*) filter (where v = 1),
    'si', count(*) filter (where v = 2),
    'promedio', round(avg(v) * 50)) as j
  from valores group by id
),
desglose as (
  select id, jsonb_object_agg(d, lista) as j from (
    select id, d, jsonb_agg(
      case when n < 3 then jsonb_build_object('valor', val, 'oculto', true)
      else jsonb_build_object('valor', val, 'n', n, 'no', no, 'parcial', parcial, 'si', si) end
      order by (n < 3), n desc, val) as lista
    from (
      select id, d, s ->> d as val, count(*) as n,
             count(*) filter (where v = 0) as no,
             count(*) filter (where v = 1) as parcial,
             count(*) filter (where v = 2) as si
      from valores cross join dims group by id, d, s ->> d
    ) t group by id, d
  ) u group by id
)
select case when not (j ->> 'suficiente')::boolean then j else j || jsonb_build_object(
  'indice', (select round(avg((x ->> 'indice')::numeric)) from f),
  'niveles', (select jsonb_agg((select count(*) from f where (x ->> 'nivel')::int = n) order by n) from generate_series(1, 5) n),
  'frentes', (select jsonb_object_agg(k, (select round(avg((x -> 'puntajes' ->> k)::numeric)) from f))
              from unnest(array['clientes', 'operacion', 'datos', 'personas']) k),
  'costos', (select jsonb_build_object(
      'total', sum((x ->> 'costo_total')::numeric),
      'tiempo', sum((x ->> 'costo_tiempo')::numeric),
      'ventas', sum((x ->> 'costo_ventas')::numeric),
      'promedio', round(avg((x ->> 'costo_total')::numeric), -3),
      'horas', round(avg((c ->> 'horas')::numeric), 1)) from f),
  'segmentos', (select jsonb_object_agg(d, lista) from segmentos),
  'preguntas', (select jsonb_object_agg(id, preguntas.j) from preguntas),
  'desglose', (select jsonb_object_agg(id, desglose.j) from desglose)
) end
from base
$$;

create function public.estadisticas_evento(p_evento_id uuid, p_filtros jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_actividad text;
begin
  if not public.es_admin() then
    raise exception using errcode = 'insufficient_privilege', message = 'Solo administradores.';
  end if;
  select actividad into v_actividad from public.eventos where id = p_evento_id;
  case v_actividad
    when 'diagnostico' then return privado.estadisticas_diagnostico(p_evento_id, coalesce(p_filtros, '{}'));
    else return null;
  end case;
end $$;
revoke execute on function public.estadisticas_evento(uuid, jsonb) from public, anon;
grant execute on function public.estadisticas_evento(uuid, jsonb) to authenticated;

-- El simulador necesita saber si el evento es de prueba.
create or replace function public.evento_publico(p_slug text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('slug', slug, 'nombre', nombre, 'abierto', abierto, 'actividad', actividad, 'es_prueba', es_prueba)
  from public.eventos where slug = p_slug
$$;

-- Canal privado de la presentación (control remoto): solo administradores.
create policy admin_recibe on realtime.messages for select to authenticated using ((select public.es_admin()));
create policy admin_envia on realtime.messages for insert to authenticated with check ((select public.es_admin()));

-- Temario adaptativo: un tema por pregunta. Editable.
insert into public.contenidos (actividad, clave, valor)
select 'diagnostico', 'tema.' || id, jsonb_build_object('titulo', titulo, 'idea', idea, 'puntos', puntos, 'pregunta', pregunta, 'caso', caso)
from (values
('p1', 'Te buscan y no te encuentran', 'Si no estás bien en Google Maps, el cliente elige al de al lado',
  array['Reclamar o crear la ficha del negocio en Google', 'Horarios, fotos y teléfono al día, también en feriados', 'Pedir reseñas y responderlas, incluso las malas'],
  '¿Cuántos buscaron hoy algo en Google Maps antes de salir?', 'Mostrar en vivo la ficha de un comercio de la zona y qué le falta.'),
('p2', 'WhatsApp como mostrador', 'El WhatsApp del negocio atiende más clientes que el mostrador, pero casi nadie lo ordena',
  array['Número del negocio separado del personal, con WhatsApp Business', 'Catálogo con precios para no repetir lo mismo', 'Respuestas rápidas, mensaje de ausencia y etiquetas'],
  '¿Cuántas consultas les quedaron sin responder esta semana?', 'Armar en pantalla tres respuestas rápidas con preguntas de la sala.'),
('p3', 'Estar presente en redes', 'No se trata de publicar mucho, sino de que el cliente vea que el negocio está vivo',
  array['Una publicación por semana sostenida vale más que diez de golpe', 'Mostrar productos, personas y detrás de escena', 'Dejar armado el mes en una hora'],
  '¿Cuándo fue la última vez que publicaron?', 'Armar entre todos un calendario de cuatro publicaciones.'),
('p4', 'Cobrar sin fricción', 'Cada forma de pago que falta es una venta que se pierde',
  array['QR interoperable, link de pago y tarjeta', 'Comparar comisiones y plazos de acreditación', 'Conciliar lo cobrado todos los días'],
  '¿Alguien se fue sin comprar porque no aceptaban su forma de pago?', 'Generar un link de pago de prueba y mostrar cómo llega al cliente.'),
('p5', 'Facturar sin perder horas', 'La factura no debería ser un trámite de fin de mes',
  array['Facturar en el momento de la venta, desde el celular', 'Guardar los datos de clientes y productos frecuentes', 'Revisar con el contador qué conviene según la categoría'],
  '¿Cuánto tiempo por semana se les va en facturar?', 'Comparar el tiempo de facturar al momento contra juntar todo a fin de mes.'),
('p6', 'El stock que avisa', 'El stock en la cabeza o en el cuaderno sale caro: faltantes y mercadería parada',
  array['Una planilla simple con entradas, salidas y mínimo', 'Alerta cuando un producto baja del mínimo', 'Detectar lo que no rota y decidir qué hacer'],
  '¿Les pasó no tener algo que un cliente pedía?', 'Abrir una planilla modelo y cargar tres productos de alguien de la sala.'),
('p7', 'Saber qué se vende', 'Sin saber qué se vende más, se compra y se promociona a ciegas',
  array['Registrar cada venta por producto', 'Mirar los cinco más vendidos y los cinco que más margen dejan', 'Decidir compras y promociones con esa lista'],
  '¿Podrían decir ya mismo sus 5 productos más vendidos del mes?', 'Pedir a alguien su lista de memoria y discutir cómo comprobarla.'),
('p8', 'Escuchar al cliente', 'El cliente insatisfecho no se queja: no vuelve',
  array['Encuesta corta, de tres preguntas como máximo', 'Pedirla en el momento justo, con un QR o por WhatsApp', 'Contar qué se cambió a partir de las respuestas'],
  '¿Cuándo fue la última vez que le preguntaron a un cliente qué opina?', 'Usar este mismo curso como ejemplo de encuesta con QR.'),
('p9', 'Los números del mes', 'Vender más no sirve si no se sabe cuánto queda',
  array['Separar la plata del negocio de la personal', 'Ventas, gastos y margen en una sola hoja', 'Una fecha fija por mes para revisarlo'],
  '¿Saben cuánto ganaron el mes pasado?', 'Calcular en pantalla el margen de un producto con precios de la sala.'),
('p10', 'El equipo organizado', 'El grupo de WhatsApp personal no es un sistema de trabajo',
  array['Un solo lugar para tareas y pedidos', 'Cada tarea con responsable y fecha', 'Herramientas gratuitas: calendario y tablero compartido'],
  '¿Cuántas veces se perdió un pedido entre mensajes?', 'Armar un tablero de tres columnas con un pedido real.'),
('p11', 'Cuidar las cuentas', 'Perder el WhatsApp o el Instagram del negocio puede frenarlo por semanas',
  array['Verificación en dos pasos en WhatsApp, correo y redes', 'Contraseñas distintas, guardadas en un gestor', 'Nunca compartir códigos que llegan por mensaje'],
  '¿Conocen a alguien a quien le robaron una cuenta?', 'Activar entre todos, en el momento, la verificación en dos pasos de WhatsApp.'),
('p12', 'La IA en el negocio', 'La IA no reemplaza el orden: primero se ordena, después se potencia',
  array['Redactar respuestas, publicaciones y descripciones', 'Revisar siempre lo que produce antes de usarlo', 'No cargar datos personales de clientes'],
  '¿Quién ya usó alguna IA para su negocio y para qué?', 'Redactar en vivo una publicación para el negocio de un voluntario.')
) as t (id, titulo, idea, puntos, pregunta, caso)
on conflict do nothing;
