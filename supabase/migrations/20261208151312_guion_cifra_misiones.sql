-- La cifra de conexión de la charla pasa a ser de Misiones (Censo 2022, resultados definitivos).
update public.contenidos set updated_at = now(),
  valor = replace(valor::text, 'En Posadas, 9 de cada 10 hogares tienen internet', 'En Misiones, más de 8 de cada 10 hogares tienen celular con internet')::jsonb
where actividad = 'diagnostico' and clave = 'guion';
