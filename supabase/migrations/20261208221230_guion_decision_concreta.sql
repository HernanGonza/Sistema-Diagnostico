-- La decisión del final tiene que ser concreta: que se pueda ver si se hizo.
update public.contenidos c set valor = (
  select jsonb_agg(
    case when b ->> 'id' = case c.actividad when 'diagnostico' then 'empezar' else 'negocio' end
      then jsonb_set(b, '{decir}', (b -> 'decir') || to_jsonb(
        case c.actividad when 'diagnostico' then 'B' else 'A' end
        || ': Que otro pueda ver si lo hicieron: «mejorar la atención» no alcanza.'))
      else b end order by n)
  from jsonb_array_elements(c.valor) with ordinality t(b, n))
where c.clave = 'guion';
