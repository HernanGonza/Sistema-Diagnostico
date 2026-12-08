-- Frases para decir en voz alta, despedida después del escaneo y cierre de los cursos 2 y 3.
update public.contenidos c set valor = (replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(c.valor::text, 'comprar un sistema caro o en bailar en una red social.', 'comprar un sistema caro o en estar todo el día en las redes.'), 'y en una encuesta a quienes compran online, el 85% buscó información antes de comprar en un local.', 'y según una encuesta, entre quienes compran por internet, 85 de cada 100 buscaron información antes de comprar en un local.'), 'según lo que ustedes cargaron, se está perdiendo', 'con los números que ustedes pusieron, se está perdiendo'), 'en una encuesta de Estados Unidos, el 97% de los consultados dijo leer reseñas de negocios locales.', 'en una encuesta de Estados Unidos, 97 de cada 100 dijeron que leen reseñas de negocios de su zona.'), 'Toma a los que lo recomiendan con ganas (9 y 10) y les resta los que no lo recomiendan (0 a 6).', 'Se cuentan los que lo recomiendan con ganas, 9 y 10, y se les restan los que no, de 0 a 6.'), 'Ahora ordenado de peor a mejor. Primero: {aspecto}', 'Ahora los vemos del peor al mejor. El primero es {aspecto}'), 'Hoy salió rápido porque ya estaba preparado:', 'Hoy pareció fácil porque ya estaba todo armado:'), 'No hay respuestas con nota.', 'Nadie los va a calificar.'), 'Lo que aporta un producto en el mes es lo que queda por unidad multiplicado por las unidades vendidas.', 'Lo que aporta cada producto en el mes es lo que queda de cada uno, por la cantidad que se vendió.'), 'Si preguntan qué sacábamos de la carta', 'Si preguntan qué sacaríamos de la carta'))::jsonb where c.clave = 'guion';

update public.contenidos c set valor = (
  select jsonb_agg(case
    when b ->> 'id' = 'negocio' and c.actividad <> 'diagnostico'
      then jsonb_set(b, '{decir}', (b -> 'decir') || to_jsonb('A: Anotarlo es el primer paso; sostenerlo es lo difícil.'::text))
    when b ->> 'id' = 'cierre' then jsonb_set(jsonb_set(b, '{decir}', (
        select jsonb_agg(d order by (d #>> '{}' like 'A y B: Gracias.%'), m)
        from jsonb_array_elements(b -> 'decir') with ordinality x(d, m))),
      '{hacer}', jsonb_insert(b -> 'hacer', '{1}', to_jsonb('Despedirse recién después de que escaneen'::text)))
    else b end order by n)
  from jsonb_array_elements(c.valor) with ordinality t(b, n))
where c.clave = 'guion';
