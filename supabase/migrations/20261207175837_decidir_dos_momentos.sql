-- La primera ronda se envía sola. La segunda se habilita desde la presentación (estado_presentacion.ronda2).

create or replace function privado.procesar_decidir(datos jsonb) returns jsonb
language plpgsql stable set search_path = '' as $$
begin
  return jsonb_build_object(
    'participante', privado.contacto_satisfaccion(datos -> 'participante'),
    'segmentos', '{}'::jsonb,
    'datos', jsonb_build_object('r1', privado.ronda_decidir(datos -> 'r1')),
    'resultado', '{}'::jsonb
  );
end $$;

create function public.completar_ronda2(p_token text, p_ronda jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  r public.respuestas;
  e public.eventos;
  v2 jsonb;
  v_cambios int;
begin
  if p_ronda is null or pg_column_size(p_ronda) > 2000 then perform privado.error('Envío no válido.'); end if;
  select * into r from public.respuestas where token = p_token for update;
  select * into e from public.eventos where id = r.evento_id;
  if e.actividad is distinct from 'decidir' then perform privado.error('Envío no válido.'); end if;
  -- Reintento: ya estaba guardada.
  if r.datos ? 'r2' then return; end if;
  if not e.abierto then perform privado.error('Este evento ya no recibe respuestas.'); end if;
  if e.estado_presentacion -> 'ronda2' is distinct from 'true'::jsonb then
    perform privado.error('La segunda ronda todavía no está habilitada.');
  end if;
  v2 := privado.ronda_decidir(p_ronda);
  -- Cuántas de las 5 elecciones no estaban en la primera ronda.
  select count(*) into v_cambios
  from jsonb_each(v2) c cross join lateral jsonb_array_elements_text(c.value) x
  where not (r.datos -> 'r1' -> c.key) ? x;
  update public.respuestas set
    datos = datos || jsonb_build_object('r2', v2),
    resultado = resultado || jsonb_build_object('cambios', v_cambios)
  where id = r.id;
end $$;
revoke execute on function public.completar_ronda2(text, jsonb) from public;
grant execute on function public.completar_ronda2(text, jsonb) to anon, authenticated;

create or replace function public.obtener_informe(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  r public.respuestas;
  e public.eventos;
begin
  select * into r from public.respuestas where token = p_token;
  if r.id is null then return null; end if;
  select * into e from public.eventos where id = r.evento_id;
  case e.actividad
    when 'diagnostico' then return privado.informe_diagnostico(r) || jsonb_build_object(
      'busqueda', r.datos -> 'busqueda',
      'busqueda_textos', (select valor from public.contenidos where actividad = 'diagnostico' and clave = 'busqueda'));
    -- Cierre sin datos personales: la pantalla de la sala es el resultado.
    when 'satisfaccion' then return jsonb_build_object(
      'actividad', 'satisfaccion',
      'cierre', (select valor -> 'cierre' from public.contenidos where actividad = 'satisfaccion' and clave = 'textos'));
    when 'decidir' then return jsonb_build_object(
      'actividad', 'decidir',
      'completa', r.datos ? 'r2',
      'habilitada', e.estado_presentacion -> 'ronda2' is not distinct from 'true'::jsonb,
      'abierto', e.abierto,
      -- La primera elección vuelve para mostrarla marcada como referencia.
      'r1', r.datos -> 'r1',
      'cambios', r.resultado -> 'cambios',
      'cierre', (select valor -> 'cierre' from public.contenidos where actividad = 'decidir' and clave = 'textos'));
  end case;
end $$;

create or replace function privado.estadisticas_decidir(p_evento uuid) returns jsonb
language sql stable set search_path = '' as $$
with f as (
  select datos, (resultado ->> 'cambios')::int as cambios from public.respuestas where evento_id = p_evento
),
n as (select count(*) as total, count(*) filter (where datos ? 'r2') as total2 from f),
votos as (
  select ronda, categoria, producto, count(*) as votos
  from f
  cross join unnest(array['r1', 'r2']) ronda
  cross join unnest(array['falta', 'promocionar', 'sacar']) categoria
  cross join lateral jsonb_array_elements_text(f.datos -> ronda -> categoria) producto
  group by ronda, categoria, producto
),
rondas as (
  select ronda, jsonb_object_agg(categoria, j) as j from (
    select ronda, categoria, jsonb_object_agg(producto, votos) as j from votos group by ronda, categoria
  ) t group by ronda
),
base as (select jsonb_build_object(
  'total', total, 'total_sala', total, 'total2', total2, 'suficiente', total >= 3, 'opciones', '{}'::jsonb
) as j from n)
select case when not (j ->> 'suficiente')::boolean then j else j || jsonb_build_object(
  'r1', (select rondas.j from rondas where ronda = 'r1')
) || case when (j ->> 'total2')::int < 3 then '{}'::jsonb else jsonb_build_object(
  'r2', (select rondas.j from rondas where ronda = 'r2'),
  'cambiaron', (select count(*) filter (where cambios > 0) from f),
  'cambios', (select round(avg(cambios), 1) from f)
) end end
from base
$$;

-- Guion en el orden real: primera ronda, comentario, habilitar la segunda y recién después los números.
update public.contenidos set updated_at = now(), valor = (
  with b as (select x ->> 'id' as id, x from jsonb_array_elements(valor) x),
  nuevos as (select * from (values
    (1, (select x from b where id = 'bienvenida')),
    (2, (select x || jsonb_build_object('titulo', 'Primera ronda: el bar es suyo', 'minutos', 10,
          'decir', jsonb_build_array(
            'B: Escaneen el código y completen sus datos.',
            'B: Eligen 2 productos que no pueden faltar, 2 para promocionar y 1 para sacar de la carta.',
            'B: Cada uno decide solo. No hay respuestas con nota. Cuando terminen, dejen esa pantalla abierta: después sigue.',
            'A: Ya terminaron {respuestas}.'),
          'hacer', jsonb_build_array('Recorrer la sala ayudando a escanear', 'No comentar los productos mientras responden', 'No habilitar todavía la segunda ronda', 'No avanzar hasta que responda la mayoría'))
         from b where id = 'responder')),
    (3, (select x from b where id = 'ronda1')),
    (4, $json${"id":"segunda","titulo":"Segunda ronda: con más datos","minutos":10,"quien":"B","vista":"ronda2","opcional":false,"accion":"ronda2",
          "decir":["B: Vuelvan a la pantalla que les quedó abierta. Ahora se les habilita la segunda parte.","B: El mismo mes y el mismo bar, con más información. Pueden mantener o cambiar.","B: Lean el dato de cada producto antes de elegir."],
          "hacer":["Tocar Habilitar segunda ronda","Si a alguien no se le abrió, que recargue la página o vuelva a escanear","Esperar a que termine la mayoría"]}$json$::jsonb),
    (5, (select x || jsonb_build_object('minutos', 10, 'decir', jsonb_build_array(
            'A: El {cambiaron} cambió al menos una decisión, y en promedio cambiaron {cambios} de las cinco.',
            'A: Ahora lo que más eligieron promocionar es {promocionar2}. ¿Qué dato los hizo dudar?',
            'A: No es que antes decidieran mal: decidían con menos información.',
            'A: La pregunta es cuántas decisiones se toman en la primera ronda y nunca llegan a la segunda.'),
          'hacer', jsonb_build_array('Escuchar dos o tres razones', 'Hacer una pausa después de la última frase'))
         from b where id = 'cambios')),
    (6, (select x from b where id = 'break')),
    (7, (select x from b where id = 'numeros')),
    (8, (select x || '{"minutos": 12}' from b where id = 'productos1')),
    (9, (select x || '{"minutos": 12}' from b where id = 'productos2')),
    (10, (select x || '{"minutos": 8}' from b where id = 'propio')),
    (11, (select x from b where id = 'negocio')),
    (12, (select x from b where id = 'cierre'))
  ) v(i, x))
  select jsonb_agg(x order by i) from nuevos)
where actividad = 'decidir' and clave = 'guion';

update public.contenidos set valor = valor || '{"espera": "Esperá a que continúe la actividad. Dejá esta pantalla abierta."}'
where actividad = 'decidir' and clave = 'textos';
