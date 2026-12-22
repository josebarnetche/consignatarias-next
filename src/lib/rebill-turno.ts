import type { requireServiceClient } from '@/lib/supabase'

/**
 * Un turno por pago de Rebill, compartido con el webhook.
 *
 * Los dos caminos anotan el pago en `processed_webhook_events` con la misma clave
 * (`rebill:payment.created:<id>`), que es única: el que llega segundo no lo aplica otra
 * vez. Sin esto, dos corridas juntas mandaban dos mails, y un pago viejo revisado cada
 * 10 minutos podía reactivar una baja posterior.
 *
 *  · `reconciliando` / `entregando`: en curso. Pasados 15 minutos se da por cortada y
 *    la toma otra corrida.
 *  · `falta_entrega`: el acceso está dado y falta el mail (o el reclamo de la ficha).
 *  · `reconciliado`: terminado.
 *  · cualquier otro valor lo escribió el webhook: se verifica una vez que haya otorgado.
 */
type Db = ReturnType<typeof requireServiceClient>

const TABLA = 'processed_webhook_events'
const EN_CURSO_MS = 15 * 60_000

export const claveDePago = (pagoId: string) => `rebill:payment.created:${pagoId}`

/** Un error de lectura no es «no existe»: corta, y la próxima corrida lo reintenta. */
export function leer<T>(r: { data: T; error: { message: string } | null }): T {
  if (r.error) throw new Error(r.error.message)
  return r.data
}

export async function tomarTurno(sb: Db, pagoId: string): Promise<'aplicar' | 'entregar' | null> {
  const ahora = new Date().toISOString()
  const { error } = await sb
    .from(TABLA)
    .insert({ event_id: claveDePago(pagoId), source: 'rebill', event_type: 'reconciliando', processed_at: ahora })
  if (!error) return 'aplicar'
  if (error.code !== '23505') throw new Error(error.message)

  const fila = leer(
    await sb.from(TABLA).select('event_type, processed_at').eq('event_id', claveDePago(pagoId)).maybeSingle(),
  )
  if (!fila || fila.event_type === 'reconciliado') return null
  if (fila.event_type !== 'falta_entrega' && Date.now() - Date.parse(fila.processed_at) < EN_CURSO_MS) return null

  // Solo la toma quien la encuentra como la leyó: si otra corrida la movió, no vuelve ninguna fila.
  const soloEntrega = fila.event_type === 'falta_entrega' || fila.event_type === 'entregando'
  const tomada = leer(
    await sb
      .from(TABLA)
      .update({ event_type: soloEntrega ? 'entregando' : 'reconciliando', processed_at: ahora })
      .eq('event_id', claveDePago(pagoId))
      .eq('event_type', fila.event_type)
      .eq('processed_at', fila.processed_at)
      .select('event_id'),
  )
  if (!tomada?.length) return null
  return soloEntrega ? 'entregar' : 'aplicar'
}

export async function marcarTurno(sb: Db, pagoId: string, estado: 'entregando' | 'falta_entrega' | 'reconciliado') {
  leer(
    await sb
      .from(TABLA)
      .update({ event_type: estado, processed_at: new Date().toISOString() })
      .eq('event_id', claveDePago(pagoId)),
  )
}

/** El otorgamiento falló: se suelta para que lo tome la próxima corrida o el webhook. */
export async function soltarTurno(sb: Db, pagoId: string) {
  leer(await sb.from(TABLA).delete().eq('event_id', claveDePago(pagoId)).eq('event_type', 'reconciliando'))
}
