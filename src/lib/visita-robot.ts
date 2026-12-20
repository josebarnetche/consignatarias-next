import type { SupabaseClient } from '@supabase/supabase-js'

/**
 * Recorredor sin cookies (12-dic-2026 en adelante): pide una página por vez sin guardar la
 * cookie `cid` y con referrer de una página nuestra. Así cada página contaba como un
 * visitante nuevo (1.402 el 13-dic contra ~150 reales) e inflaba las visitas a las fichas
 * que se citan a las firmas. Pasó el firewall por país, así que se lo separa por conducta.
 *
 * Señal: una visita que dice venir del propio sitio, de un navegador que nunca se
 * registró. Una persona que llega por primera vez viene de Google, de un link o tipeando
 * la dirección; si después navega adentro, su `cid` ya existe. Lo único que se pierde es
 * quien bloquea las cookies, que tampoco se puede contar bien.
 */
export function vieneDelSitio(referrer: unknown): boolean {
  if (typeof referrer !== 'string' || !referrer.trim()) return false
  let host = referrer.trim().toLowerCase()
  try {
    if (/^https?:\/\//.test(host)) host = new URL(host).hostname
  } catch {
    return false
  }
  return host === 'consignatarias.com.ar' || host.endsWith('.consignatarias.com.ar')
}

/** true si el `cid` ya tiene una visita registrada. Ante error, true: no se descarta a nadie. */
export async function visitanteConocido(db: SupabaseClient, cid: string | null | undefined): Promise<boolean> {
  if (!cid) return false
  const { data, error } = await db.from('visitors').select('cid').eq('cid', cid).maybeSingle()
  if (error) return true
  return Boolean(data)
}
