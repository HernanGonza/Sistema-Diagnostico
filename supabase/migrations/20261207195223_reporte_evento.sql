-- Reporte en PDF de un evento: todo agregado, sin nombres, negocios ni contactos. Solo administradores.
create function public.reporte_evento(p_evento_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  e public.eventos;
  v_stats jsonb;
  v_comentarios jsonb := '[]';
  v_comparacion jsonb;
  v_registrados int;
  v_volvieron int;
  v_indice int;
begin
  if not public.es_admin() then
    raise exception using errcode = 'insufficient_privilege', message = 'Solo administradores.';
  end if;
  select * into e from public.eventos where id = p_evento_id;
  if e.id is null then return null; end if;

  -- Los mismos cálculos que usan el proyector y la guía.
  case e.actividad
    when 'diagnostico' then
      v_stats := privado.estadisticas_diagnostico(e.id, '{}') - 'desglose' - 'opciones';
      if (v_stats ->> 'suficiente')::boolean then
        v_stats := v_stats || jsonb_build_object('busqueda', privado.estadisticas_busqueda(e.id, '{}'));
        v_indice := (v_stats ->> 'indice')::int;
        v_stats := v_stats || jsonb_build_object('nivel', privado.nivel_de(v_indice));
      end if;
    when 'satisfaccion' then
      v_stats := privado.estadisticas_satisfaccion(e.id, '{}');
      -- Los comentarios que no se ocultaron en la proyección, sin ningún dato de quien los escribió.
      select coalesce(jsonb_agg(jsonb_build_object('texto', c ->> 'texto', 'rol', c ->> 'rol')), '[]')
        into v_comentarios
      from jsonb_array_elements(coalesce(v_stats -> 'comentarios', '[]')) c
      where not coalesce(e.estado_presentacion -> 'ocultos', '[]'::jsonb) ? (c ->> 'id');
      v_stats := v_stats - 'comentarios' - 'opciones';
    when 'decidir' then
      v_stats := privado.estadisticas_decidir(e.id);
    else
      return null;
  end case;

  select count(*), count(*) filter (where exists (
           select 1 from public.participantes o join public.eventos oe on oe.id = o.evento_id
           where o.whatsapp = p.whatsapp and o.evento_id <> e.id and (e.es_prueba or not oe.es_prueba)))
    into v_registrados, v_volvieron
  from public.participantes p where p.evento_id = e.id;

  -- Comparación con otros diagnósticos reales: recién con 5 eventos reales o más.
  if e.actividad = 'diagnostico' and (v_stats ->> 'suficiente')::boolean
     and (select count(distinct r.evento_id) from public.respuestas r join public.eventos x on x.id = r.evento_id
          where x.actividad = 'diagnostico' and not x.es_prueba) >= 5 then
    select jsonb_build_object(
      'eventos', count(distinct r.evento_id),
      'general', round(avg((r.resultado ->> 'indice')::numeric)),
      'localidad', case when count(*) filter (where lower(x.localidad) = lower(e.localidad)) >= 3
        then round(avg((r.resultado ->> 'indice')::numeric) filter (where lower(x.localidad) = lower(e.localidad))) end)
      into v_comparacion
    from public.respuestas r join public.eventos x on x.id = r.evento_id
    where x.actividad = 'diagnostico' and not x.es_prueba;
  end if;

  return jsonb_build_object(
    'evento', jsonb_build_object('nombre', e.nombre, 'actividad', e.actividad, 'localidad', e.localidad, 'lugar', e.lugar,
      'fecha', e.fecha, 'es_prueba', e.es_prueba, 'asistentes', e.asistentes, 'nota', e.nota_reporte),
    'participacion', jsonb_build_object('registrados', v_registrados, 'volvieron', v_volvieron,
      'respuestas', (select count(*) from public.respuestas where evento_id = e.id),
      'completaron', (select count(*) from public.respuestas where evento_id = e.id
                      and (e.actividad <> 'decidir' or datos ? 'r2'))),
    'stats', v_stats,
    'comentarios', v_comentarios,
    'comparacion', v_comparacion
  );
end $$;

revoke all on function public.reporte_evento(uuid) from public, anon;
grant execute on function public.reporte_evento(uuid) to authenticated;

-- Textos editables del reporte. No son públicos: contenido_publico no los entrega.
insert into public.contenidos (actividad, clave, valor) values
('diagnostico', 'reporte', $json${
  "etiqueta": "REPORTE · DIAGNÓSTICO DIGITAL",
  "titulo1": "Diagnóstico",
  "titulo2": "digital.",
  "lecturas": {
    "sala": "De las personas que se sumaron, el {finalizacion} completó la actividad.",
    "niveles": "El índice promedio de la sala fue {indice} sobre 100, que corresponde al nivel {nivel}. El nivel con más negocios fue {nivel_frecuente}.",
    "frentes": "El frente con más margen de mejora es {frente}. El más desarrollado es {frente_fuerte}.",
    "busqueda": "Al buscarse por lo que vende, el {no_aparecen} no apareció. Entre las fichas existentes, el {incompletas} tiene algo incompleto o desactualizado.",
    "quienes": "La foto cambia según el rubro, el tamaño y la localidad. Solo se muestran grupos de 3 o más negocios.",
    "costos": "Entre tareas hechas a mano y consultas que no se responden, la sala estima {costo} por mes, con un promedio de {horas} horas semanales de trabajo manual.",
    "comparacion": "El índice de esta sala fue {indice}; el promedio de todos los diagnósticos realizados es {promedio_general}."
  }
}$json$),
('satisfaccion', 'reporte', $json${
  "etiqueta": "REPORTE · CONOCER AL CLIENTE",
  "titulo1": "Lo que dice",
  "titulo2": "el cliente.",
  "lecturas": {
    "sala": "De las personas que se sumaron, el {finalizacion} completó la actividad. El ejercicio se hizo sobre un bar ficticio: no mide comercios de la localidad.",
    "aspectos": "El aspecto con peor nota fue {aspecto}, con {nota} sobre 5. La satisfacción general fue {promedio}.",
    "clientes": "El promedio general fue {promedio}, pero el cliente insatisfecho puntuó {insatisfecho}. El promedio engaña: junta experiencias muy distintas.",
    "comentarios": "El puntaje dice cuánto; el comentario dice por qué."
  }
}$json$),
('decidir', 'reporte', $json${
  "etiqueta": "REPORTE · DECIDIR CON DATOS",
  "titulo1": "Decidir",
  "titulo2": "con datos.",
  "lecturas": {
    "sala": "De las personas que se sumaron, el {finalizacion} completó las dos rondas.",
    "rondas": "Con más información, el {cambiaron} cambió al menos una decisión. En promedio cambiaron {cambios} de las cinco.",
    "numeros": "Vender mucho y ganar mucho no son lo mismo: el orden por ganancia del mes no coincide con el orden por unidades vendidas.",
    "negocio": "En sus propios negocios, el {no_ganancia} no sabe qué producto le deja más ganancia, el {no_costo} no revisó el costo de lo que más vende y el {no_parada} no sabe cuánta plata tiene parada."
  }
}$json$);
