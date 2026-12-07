-- Guion de Decidir: el ejercicio personal pasa después de los números de la sala, como bajada propia.
update public.contenidos set updated_at = now(), valor = (
  select jsonb_agg(
    case x ->> 'id'
      when 'propio' then x || jsonb_build_object(
        'titulo', 'Y en el suyo, ¿qué falta saber?',
        'vista', 'negocio',
        'decir', jsonb_build_array(
          'B: Esos números son de la sala. Ahora piensen en el suyo.',
          'B: Elijan una de las tres preguntas que no pudieron contestar con un sí, y escriban en el celular o en un papel qué decisión cambiaría si tuvieran ese dato.',
          'B: Si contestaron que sí a las tres, escriban cuál fue la última decisión que tomaron mirando esos números.',
          'A: ¿Quién quiere contar la suya?'))
      else x end
    order by case x ->> 'id' when 'negocio' then 9.5 when 'propio' then 10.5 else i end)
  from jsonb_array_elements(valor) with ordinality t(x, i))
where actividad = 'decidir' and clave = 'guion';
