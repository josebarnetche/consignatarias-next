import { createServiceClient } from '@/lib/supabase'
import {
  emailParaRegistro,
  leerOrigen,
  sanearCodigo,
  type MetodoLogin,
  type ResultadoLogin,
} from '@/lib/login-intentos'

/**
 * Escritura del registro de intentos de login (`login_attempts`). Solo servidor: usa el
 * service role, la única clave con permiso sobre la tabla (RLS sin políticas).
 *
 * Nunca tira: un fallo del registro no puede romper un ingreso. Si falta la base o el
 * insert falla, deja un console.error y sigue.
 */

export interface IntentoLogin {
  metodo: MetodoLogin
  resultado: ResultadoLogin
  /** Correo tal como lo tipeó la persona (se normaliza, enmascara y hashea acá). */
  email?: unknown
  userId?: string | null
  detalle?: string | null
}

export async function registrarIntentoLogin(intento: IntentoLogin, headers: Headers): Promise<void> {
  const service = createServiceClient()
  if (!service) return
  try {
    const origen = leerOrigen(headers)
    const email = emailParaRegistro(intento.email, process.env.LOGIN_INTENTOS_SECRETO)
    const { error } = await service.from('login_attempts').insert({
      metodo: intento.metodo,
      resultado: intento.resultado,
      ...email,
      user_id: intento.userId ?? null,
      detalle: sanearCodigo(intento.detalle),
      ip: origen.ip,
      pais: origen.pais,
      user_agent: origen.user_agent,
    })
    if (error) console.error('[login-intentos] no se pudo registrar:', error.message)
  } catch (e) {
    console.error('[login-intentos] error inesperado al registrar:', e)
  }
}

/**
 * ¿Existe una cuenta con ese correo? Consulta `auth.users` con la función
 * `login_email_existe` (security definer, solo service role). null si no se pudo saber.
 */
export async function emailExiste(emailNormalizado: string | null): Promise<boolean | null> {
  if (!emailNormalizado) return null
  const service = createServiceClient()
  if (!service) return null
  try {
    const { data, error } = await service.rpc('login_email_existe', { p_email: emailNormalizado })
    if (error) return null
    return typeof data === 'boolean' ? data : null
  } catch {
    return null
  }
}
