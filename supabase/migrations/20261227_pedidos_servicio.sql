create table public.pedidos_servicio (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  servicio text not null check (servicio in ('perforacion', 'mensura')),
  localidad text not null,
  provincia text not null,
  hectareas numeric check (hectareas > 0),
  detalle text not null check (length(detalle) <= 500 and length(trim(detalle)) > 0),
  uso text check (uso in ('bebida de hacienda', 'riego', 'casa')),
  hay_perforacion boolean,
  motivo text check (motivo in ('sucesión', 'venta', 'división', 'otro')),
  nombre text not null,
  telefono text not null,
  consentimiento boolean not null check (consentimiento is true),
  texto_consentimiento text not null check (length(trim(texto_consentimiento)) > 0),
  check (
    (servicio = 'perforacion' and uso is not null and hay_perforacion is not null and motivo is null)
    or (servicio = 'mensura' and motivo is not null and uso is null and hay_perforacion is null)
  )
);
alter table public.pedidos_servicio enable row level security;
revoke all on public.pedidos_servicio from public, anon, authenticated;
grant insert, select on public.pedidos_servicio to service_role;
