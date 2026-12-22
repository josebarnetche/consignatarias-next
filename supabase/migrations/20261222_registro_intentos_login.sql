-- Registro de intentos de ingreso al login (/login y /auth/callback).
--
-- Hasta hoy no quedaba historia de quién intentó entrar: ni fecha, ni correo, ni
-- resultado, ni desde dónde. Una fila por intento, escrita por el servidor
-- (src/lib/login-intentos-registro.ts) y leída en /admin/ingresos.
--
-- Privacidad (el repo es público y la tabla guarda datos de terceros):
--   * El correo NO se guarda en claro. email_hash = HMAC-SHA256 del correo normalizado
--     con el secreto LOGIN_INTENTOS_SECRETO (variable de entorno, fuera del repo);
--     email_dominio entero y email_mascara («jo•••@gmail.com») para leer a simple vista.
--   * La contraseña nunca llega al servidor.
--   * Retención: 90 días (purgar_login_attempts, abajo).
--
-- Acceso: RLS activado y SIN políticas; sin privilegios para anon ni authenticated.
-- Solo el service role escribe y lee.

create table if not exists public.login_attempts (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  metodo text not null check (metodo in ('password', 'magic_link', 'google')),
  resultado text not null check (
    resultado in ('ok', 'clave_incorrecta', 'usuario_inexistente', 'bloqueado', 'magic_link_pedido', 'error')
  ),
  email_hash text check (email_hash is null or email_hash ~ '^[0-9a-f]{64}$'),
  email_dominio text check (email_dominio is null or char_length(email_dominio) <= 253),
  email_mascara text check (email_mascara is null or char_length(email_mascara) <= 260),
  user_id uuid,
  detalle text check (detalle is null or char_length(detalle) <= 64),
  ip inet,
  pais char(2),
  user_agent text check (user_agent is null or char_length(user_agent) <= 200)
);

comment on table public.login_attempts is
  'Intentos de ingreso al login. Correo hasheado (HMAC) + dominio + máscara; retención 90 días (purgar_login_attempts). Solo service role.';

create index if not exists login_attempts_created_at_idx on public.login_attempts (created_at desc);
create index if not exists login_attempts_email_hash_idx on public.login_attempts (email_hash, created_at desc)
  where email_hash is not null;
create index if not exists login_attempts_ip_idx on public.login_attempts (ip, created_at desc)
  where ip is not null;

alter table public.login_attempts enable row level security;
revoke all on table public.login_attempts from anon, authenticated;

-- ¿Existe una cuenta con este correo? Distingue «usuario inexistente» de «contraseña
-- incorrecta» en el registro (Supabase devuelve invalid_credentials para los dos, a
-- propósito, y así debe seguir hacia el público). Solo la llama el servidor.
create or replace function public.login_email_existe(p_email text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from auth.users where lower(email) = lower(trim(p_email)));
$$;

revoke all on function public.login_email_existe(text) from public, anon, authenticated;
grant execute on function public.login_email_existe(text) to service_role;

-- Purga: borra lo que tenga más de p_dias (90 por defecto) y devuelve cuántas filas.
-- Programarla una vez aplicada la migración, por ejemplo con pg_cron:
--   select cron.schedule('purgar-login-attempts', '15 4 * * *',
--                        $$select public.purgar_login_attempts(90)$$);
-- o llamarla por RPC desde un cron existente.
create or replace function public.purgar_login_attempts(p_dias integer default 90)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  n integer;
begin
  if p_dias is null or p_dias < 1 then
    raise exception 'p_dias tiene que ser 1 o más';
  end if;
  delete from public.login_attempts where created_at < now() - make_interval(days => p_dias);
  get diagnostics n = row_count;
  return n;
end;
$$;

revoke all on function public.purgar_login_attempts(integer) from public, anon, authenticated;
grant execute on function public.purgar_login_attempts(integer) to service_role;

-- ROLLBACK:
--   drop function if exists public.purgar_login_attempts(integer);
--   drop function if exists public.login_email_existe(text);
--   drop table if exists public.login_attempts;
