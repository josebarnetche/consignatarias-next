-- Solo transporte. Sin vínculo con operaciones ni acceso desde el navegador.
create table public.cotizaciones_flete (
  id uuid primary key default gen_random_uuid(),
  creado_at timestamptz not null default now(),
  localidad text not null,
  provincia text not null,
  destino text not null,
  categoria text not null,
  cabezas integer not null check (cabezas > 0),
  fecha date not null,
  pisos smallint not null check (pisos in (1, 2)),
  nombre text not null,
  telefono text not null,
  consentimiento boolean not null check (consentimiento is true),
  texto_consentimiento text not null check (length(trim(texto_consentimiento)) > 0)
);
alter table public.cotizaciones_flete enable row level security;
revoke all on public.cotizaciones_flete from public, anon, authenticated;
grant insert, select on public.cotizaciones_flete to service_role;
