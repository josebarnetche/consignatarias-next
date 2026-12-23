import { createHmac } from 'node:crypto'

/**
 * Registro de intentos de ingreso al login (tabla `login_attempts`, migración
 * 20261222_registro_intentos_login.sql). Este archivo es la LÓGICA PURA: normalizar el
 * correo, clasificar el resultado y leer el origen de la request. La escritura vive en
 * `login-intentos-registro.ts`.
 *
 * Qué se guarda del correo y por qué (el repo es público y la tabla tiene datos de
 * terceros que intentaron entrar, no solo de usuarios):
 *   - `email_hash`: HMAC-SHA256 del correo normalizado con el secreto
 *     LOGIN_INTENTOS_SECRETO. Sirve para buscar «¿intentó entrar fulano@x.com?» y para
 *     agrupar los intentos de un mismo correo. Con secreto, una lista de correos
 *     conocidos no alcanza para revertirlo; un SHA-256 pelado sí se revierte así.
 *     Sin secreto configurado queda en null: no guardamos un hash débil.
 *   - `email_dominio`: visible entero. Es lo que más dice («todos los intentos vienen
 *     de mailinator») y por sí solo no identifica a una persona.
 *   - `email_mascara`: las dos primeras letras del usuario + dominio («jo•••@gmail.com»),
 *     para reconocer de un vistazo una cuenta propia sin exponer el correo completo.
 * El correo en claro no se guarda nunca, y la contraseña ni siquiera llega al servidor.
 */

export type MetodoLogin = 'password' | 'magic_link' | 'google'

export type ResultadoLogin =
  | 'ok'
  | 'clave_incorrecta'
  | 'usuario_inexistente'
  | 'bloqueado'
  | 'magic_link_pedido'
  | 'error'

export const METODOS_LOGIN: readonly MetodoLogin[] = ['password', 'magic_link', 'google']

export const RESULTADOS_LOGIN: readonly ResultadoLogin[] = [
  'ok',
  'clave_incorrecta',
  'usuario_inexistente',
  'bloqueado',
  'magic_link_pedido',
  'error',
]

/** Retención del registro. La purga la hace `purgar_login_attempts()` (ver migración). */
export const RETENCION_DIAS = 90

const MAX_EMAIL = 254
const MAX_USER_AGENT = 200
const MAX_DETALLE = 64

/**
 * Correo normalizado: sin espacios y en minúsculas. No quita puntos ni «+etiqueta»
 * (eso cambia de proveedor a proveedor y Supabase tampoco lo hace: serían dos cuentas).
 * Devuelve null si no parece un correo.
 */
export function normalizarEmail(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const email = raw.trim().toLowerCase()
  if (!email || email.length > MAX_EMAIL) return null
  const at = email.lastIndexOf('@')
  if (at < 1 || at === email.length - 1) return null
  if (/\s/.test(email)) return null
  const dominio = email.slice(at + 1)
  if (!dominio.includes('.') || dominio.startsWith('.') || dominio.endsWith('.')) return null
  return email
}

export function dominioEmail(email: string): string {
  return email.slice(email.lastIndexOf('@') + 1)
}

/** «jose@gmail.com» → «jo•••@gmail.com»; usuarios de 1-2 letras quedan «j•••». */
export function mascaraEmail(email: string): string {
  const at = email.lastIndexOf('@')
  const usuario = email.slice(0, at)
  const visible = usuario.length > 2 ? usuario.slice(0, 2) : usuario.slice(0, 1)
  return `${visible}•••@${email.slice(at + 1)}`
}

/** HMAC-SHA256 en hex del correo YA normalizado. null si no hay secreto. */
export function hashEmail(email: string, secreto: string | undefined | null): string | null {
  if (!secreto) return null
  return createHmac('sha256', secreto).update(email).digest('hex')
}

export interface EmailParaRegistro {
  email_hash: string | null
  email_dominio: string | null
  email_mascara: string | null
}

export function emailParaRegistro(raw: unknown, secreto: string | undefined | null): EmailParaRegistro {
  const email = normalizarEmail(raw)
  if (!email) return { email_hash: null, email_dominio: null, email_mascara: null }
  return {
    email_hash: hashEmail(email, secreto),
    email_dominio: dominioEmail(email),
    email_mascara: mascaraEmail(email),
  }
}

// Códigos de error de Supabase Auth que significan «no te dejamos intentar».
const CODIGOS_BLOQUEO = new Set([
  'user_banned',
  'over_request_rate_limit',
  'over_email_send_rate_limit',
  'over_sms_send_rate_limit',
  'too_many_requests',
])

export interface DatosClasificacion {
  metodo: MetodoLogin
  /** true si Supabase devolvió sesión (contraseña) o mandó el enlace (magic link). */
  exito: boolean
  /** `error.code` de Supabase Auth, si hubo error. */
  codigoError?: string | null
  /** Status HTTP del error de Supabase, si lo hubo (429 = límite de pedidos). */
  statusError?: number | null
  /** Si el correo existe en auth.users. null = no se pudo averiguar. */
  emailExiste?: boolean | null
}

/**
 * Traduce lo que devolvió Supabase a un resultado del registro.
 *
 * Supabase responde `invalid_credentials` tanto si la contraseña está mal como si el
 * usuario no existe (a propósito, para no filtrarlo al público). Nosotros sí lo
 * distinguimos en el registro interno, consultando `auth.users` del lado del servidor.
 * Si no se pudo consultar, queda como `clave_incorrecta` (el caso que más se repite).
 */
export function clasificarResultado(d: DatosClasificacion): ResultadoLogin {
  if (d.exito) return d.metodo === 'magic_link' ? 'magic_link_pedido' : 'ok'
  const codigo = (d.codigoError ?? '').toLowerCase()
  if (CODIGOS_BLOQUEO.has(codigo) || d.statusError === 429) return 'bloqueado'
  if (codigo === 'user_not_found') return 'usuario_inexistente'
  if (codigo === 'invalid_credentials' || codigo === 'invalid_grant') {
    return d.emailExiste === false ? 'usuario_inexistente' : 'clave_incorrecta'
  }
  if (codigo === 'otp_disabled' && d.emailExiste === false) return 'usuario_inexistente'
  return 'error'
}

/** Código de error saneado para guardar como `detalle` (solo [a-z0-9_], 64 caracteres). */
export function sanearCodigo(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const s = raw.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, MAX_DETALLE)
  return s || null
}

export interface OrigenRequest {
  ip: string | null
  pais: string | null
  user_agent: string | null
}

/**
 * IP, país y user-agent de la request. En Vercel, `x-forwarded-for` trae primero la IP
 * del cliente y `x-vercel-ip-country` el país en ISO 3166-1 alfa-2.
 */
export function leerOrigen(headers: Headers): OrigenRequest {
  const fwd = headers.get('x-forwarded-for')
  const crudo = (fwd ? fwd.split(',')[0] : headers.get('x-real-ip')) ?? ''
  const ip = ipValida(crudo.trim())

  const paisCrudo = (headers.get('x-vercel-ip-country') ?? '').trim().toUpperCase()
  const pais = /^[A-Z]{2}$/.test(paisCrudo) ? paisCrudo : null

  const ua = (headers.get('user-agent') ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim()
  return { ip, pais, user_agent: ua ? ua.slice(0, MAX_USER_AGENT) : null }
}

/** Acepta IPv4 o IPv6 (forma simple); cualquier otra cosa → null (no ensucia `inet`). */
export function ipValida(s: string): string | null {
  if (!s || s.length > 45) return null
  const v4 = s.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/)
  if (v4) return v4.slice(1).every((o) => Number(o) <= 255) ? s : null
  if (/^[0-9a-f:]+$/i.test(s) && s.includes(':') && (s.match(/::/g) ?? []).length <= 1) return s.toLowerCase()
  return null
}

export function esMetodo(x: unknown): x is MetodoLogin {
  return typeof x === 'string' && (METODOS_LOGIN as readonly string[]).includes(x)
}
