-- Cierre formal de un evento y datos que se agregan al reporte para el municipio.
alter table public.eventos
  add column finalizado_at timestamptz,
  add column asistentes integer check (asistentes between 0 and 100000),
  add column nota_reporte text check (char_length(nota_reporte) <= 2000),
  add constraint finalizado_no_recibe check (finalizado_at is null or not abierto);
