-- Núcleo común a todas las actividades interactivas (diagnóstico, y las que vengan).

create extension if not exists pgcrypto with schema extensions;

-- Funciones internas: este esquema no se expone por la API.
create schema if not exists privado;
revoke all on schema privado from public, anon, authenticated;

-- En Supabase toda función nueva nace ejecutable por anon: se corta y se otorga a mano.
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create table public.eventos (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,40}$'),
  actividad text not null default 'diagnostico' check (actividad in ('diagnostico')),
  nombre text not null,
  fecha date,
  lugar text,
  localidad text,
  abierto boolean not null default true,
  es_prueba boolean not null default false,
  estado_presentacion jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create table public.participantes (
  id uuid primary key default gen_random_uuid(),
  evento_id uuid not null references public.eventos (id) on delete cascade,
  -- une el contacto guardado antes del test con el envío final
  envio_id uuid not null,
  nombre text not null,
  negocio text,
  rubro text,
  empleados text,
  localidad text,
  whatsapp text,
  email text,
  consentimiento boolean not null check (consentimiento),
  estado_seguimiento text not null default 'nuevo' check (estado_seguimiento in
    ('nuevo', 'contactado', 'diagnostico_agendado', 'propuesta_enviada', 'cliente', 'descartado')),
  notas text not null default '',
  created_at timestamptz not null default now(),
  unique (evento_id, envio_id)
);

create table public.respuestas (
  id uuid primary key default gen_random_uuid(),
  evento_id uuid not null references public.eventos (id) on delete cascade,
  -- null en actividades anónimas
  participante_id uuid references public.participantes (id) on delete cascade,
  envio_id uuid not null,
  token text not null unique,
  segmentos jsonb not null default '{}',
  datos jsonb not null,
  resultado jsonb not null,
  created_at timestamptz not null default now(),
  unique (evento_id, envio_id)
);

create table public.contenidos (
  actividad text not null,
  clave text not null,
  valor jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (actividad, clave)
);

create index respuestas_evento_fecha on public.respuestas (evento_id, created_at);
create index respuestas_rubro on public.respuestas ((segmentos ->> 'rubro'));
create index respuestas_localidad on public.respuestas ((segmentos ->> 'localidad'));
create index respuestas_participante on public.respuestas (participante_id);
create index participantes_evento_whatsapp on public.participantes (evento_id, whatsapp, created_at);

create function public.es_admin() returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.admins where user_id = (select auth.uid())) $$;
revoke execute on function public.es_admin() from public, anon;
grant execute on function public.es_admin() to authenticated;

-- RLS: anon no toca ninguna tabla; authenticated solo si es admin.
do $$
declare t text;
begin
  foreach t in array array['admins', 'eventos', 'participantes', 'respuestas', 'contenidos'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
  foreach t in array array['eventos', 'participantes', 'respuestas', 'contenidos'] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy admin_todo on public.%I for all to authenticated
                    using ((select public.es_admin())) with check ((select public.es_admin()))', t);
  end loop;
end $$;

-- Los usuarios admin se cargan desde el dashboard: la app solo puede leerlos.
grant select on public.admins to authenticated;
create policy admin_lee on public.admins for select to authenticated using ((select public.es_admin()));

alter publication supabase_realtime add table public.respuestas;
