-- El curso es interactivo pero individual: sin dinámicas de grupo.
update public.contenidos set updated_at = now(), valor = (
  select jsonb_agg(
    case b ->> 'id'
      when 'accion2' then b || $json${"titulo":"El segundo problema, cada uno el suyo","minutos":10,"quien":"B",
        "decir":["B: Ahora cada uno es el dueño del bar y tiene que resolver el segundo problema de la lista.","B: Escriban en el celular o en un papel una acción, quién la haría, para cuándo y cómo van a saber si funcionó.","A: ¿Quién quiere contar la suya?"],
        "hacer":["B abre el segundo aspecto de la lista","Dar 4 minutos para que cada uno escriba","Pedir a dos o tres que la lean y comentarlas","Si falta tiempo, responderlo entre todos en voz alta"]}$json$::jsonb
      when 'accion1' then b || '{"minutos":15}'
      when 'negocio' then b || '{"minutos":15}'
      when 'promedio' then replace(b::text, 'Pedir que alguien de cada grupo cuente la historia que le tocó', 'Pedir a una persona de cada tipo de cliente que cuente la historia que le tocó')::jsonb
      else b
    end order by i)
  from jsonb_array_elements(valor) with ordinality t(b, i))
where actividad = 'satisfaccion' and clave = 'guion';
