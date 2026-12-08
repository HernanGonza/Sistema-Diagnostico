-- El evento queda abierto hasta que se vaya el último: la pregunta de cierre solo entra con el evento abierto.
-- Además, pasar a "Gracias" queda como primera acción del bloque.
update public.contenidos c set updated_at = now(), valor = (
  select jsonb_agg(case when b ->> 'id' = 'cierre' then b || jsonb_build_object('hacer', (
      select jsonb_agg(case when h #>> '{}' like 'Cerrar el evento%'
          then to_jsonb('Dejar el evento abierto hasta que se vaya el último; finalizarlo al terminar el día'::text) else h end
        order by (h #>> '{}' not like 'Pasar a la diapositiva Gracias%'), n)
      from jsonb_array_elements(b -> 'hacer') with ordinality x(h, n)))
    else b end order by o)
  from jsonb_array_elements(c.valor) with ordinality t(b, o))
where c.clave = 'guion';
