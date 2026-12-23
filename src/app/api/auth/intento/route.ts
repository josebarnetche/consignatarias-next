import { createClient } from '@/lib/supabase-server'
import { clientIp, enforceRateLimit } from '@/lib/rate-limit-db'
import {
  clasificarResultado,
  normalizarEmail,
  sanearCodigo,
  type MetodoLogin,
} from '@/lib/login-intentos'
import { emailExiste, registrarIntentoLogin } from '@/lib/login-intentos-registro'

/**
 * POST /api/auth/intento — el login llama acá después de cada intento con contraseña o
 * pedido de enlace (el ingreso en sí lo hace supabase-js en el navegador). Los ingresos
 * que terminan en /auth/callback (enlace por mail y Google) se registran allá, del lado
 * del servidor.
 *
 * Contrato: { metodo: 'password' | 'magic_link', email, exito, codigo?, status? }.
 * La contraseña NO viaja: este endpoint no la lee aunque alguien la mande.
 * Responde siempre 204 (no confirma si el correo existe) salvo 400/403/413/429.
 *
 * Abuso: el que llama es anónimo, así que un tercero podría inventar intentos. Se acota
 * con mismo origen, un tope por IP en la base (30 cada 10 min) y, para un «ok» con
 * contraseña, exigiendo la sesión real: el correo y el user_id salen de la cookie, no
 * del cuerpo.
 */
export const dynamic = 'force-dynamic'

const MAX_CUERPO = 2048
const METODOS_CLIENTE: readonly MetodoLogin[] = ['password', 'magic_link']

export async function POST(request: Request) {
  if (!mismoOrigen(request)) return new Response(null, { status: 403 })

  const largo = Number(request.headers.get('content-length') ?? '0')
  if (largo > MAX_CUERPO) return new Response(null, { status: 413 })

  const ip = clientIp(request)
  const limite = await enforceRateLimit({ action: 'login_intento', identity: ip, limit: 30, windowSeconds: 600 })
  if (!limite.ok) return new Response(null, { status: 429, headers: { 'Retry-After': String(limite.retryAfter) } })

  let cuerpo: Record<string, unknown>
  try {
    const texto = await request.text()
    if (texto.length > MAX_CUERPO) return new Response(null, { status: 413 })
    const parsed: unknown = JSON.parse(texto)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return new Response(null, { status: 400 })
    cuerpo = parsed as Record<string, unknown>
  } catch {
    return new Response(null, { status: 400 })
  }

  const metodo = cuerpo.metodo
  if (typeof metodo !== 'string' || !(METODOS_CLIENTE as readonly string[]).includes(metodo)) {
    return new Response(null, { status: 400 })
  }
  const met = metodo as MetodoLogin
  const exito = cuerpo.exito === true
  const codigo = sanearCodigo(cuerpo.codigo)
  const status = typeof cuerpo.status === 'number' ? cuerpo.status : null
  const email = normalizarEmail(cuerpo.email)

  // «ok» con contraseña: solo si hay sesión de verdad, y con los datos de la sesión.
  if (exito && met === 'password') {
    const supabase = await createClient()
    const { data } = await supabase.auth.getUser()
    const user = data.user
    if (!user?.email) return new Response(null, { status: 204 })
    await registrarIntentoLogin(
      { metodo: met, resultado: 'ok', email: user.email, userId: user.id },
      request.headers,
    )
    return new Response(null, { status: 204 })
  }

  const necesitaExistencia = !exito && (codigo === 'invalid_credentials' || codigo === 'invalid_grant' || codigo === 'otp_disabled')
  const existe = necesitaExistencia ? await emailExiste(email) : null
  const resultado = clasificarResultado({ metodo: met, exito, codigoError: codigo, statusError: status, emailExiste: existe })

  await registrarIntentoLogin({ metodo: met, resultado, email, detalle: exito ? null : codigo }, request.headers)
  return new Response(null, { status: 204 })
}

/** Rechaza pedidos de otro sitio: si viene Origin, su host tiene que ser el nuestro. */
function mismoOrigen(request: Request): boolean {
  const origin = request.headers.get('origin')
  if (!origin) return true
  try {
    const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? new URL(request.url).host
    return new URL(origin).host === host
  } catch {
    return false
  }
}
