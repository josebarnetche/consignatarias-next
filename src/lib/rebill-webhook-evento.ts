/**
 * Normaliza lo que manda el webhook de Rebill a la forma que entiende
 * `src/app/api/webhooks/rebill/route.ts`.
 *
 * POR QUÉ EXISTE. El handler se escribió contra un contrato que Rebill v3 no usa:
 * esperaba `{ event, data }` con eventos `payment.success`, `payment.failure` y
 * `subscription.cancelled`, y campos `subscription_id`, `customer_id`, `plan_id`
 * dentro de `data`. La doc oficial (https://docs.rebill.com/guides/webhooks y
 * https://docs.rebill.com/api/reference/webhooks, leídas el 11-12-2026) dice otra cosa:
 *
 *   - el sobre es `{ data, webhook }` y el tipo viaja en `webhook.event`;
 *   - los eventos son `payment.created` (aprobado O rechazado: hay que mirar
 *     `data.payment.status`), `payment.updated`, `payment.available`,
 *     `subscription.created`, `subscription.updated`, `subscription.renewal_soon`, etc.;
 *   - en `payment.created` el pago está en `data.payment` y al lado vienen
 *     `subscriptionId`, `planId` y `customer` (camelCase);
 *   - la clave de dedup recomendada es `webhook.logId`.
 *
 * Con un payload real, `payload.event` era `undefined`, el `switch` no entraba en
 * ningún caso y el handler contestaba 200 sin otorgar nada. Incluso con la firma
 * arreglada, ningún pago habría llegado a destino.
 *
 * Esto es puro (sin red ni base) y compatible hacia atrás: un payload con la forma
 * vieja pasa igual que antes. Lo único que se le agrega a la forma vieja es que un
 * `payment.success` cuyo `data.status` diga explícitamente que NO está aprobado se
 * ignora en vez de otorgar.
 */

/** Los eventos que el `switch` del handler sabe procesar. */
export type EventoInterno = 'subscription.created' | 'payment.success' | 'payment.failure' | 'subscription.cancelled'

/** La forma de `data` que lee el handler (la del contrato viejo). */
export type DatosInternos = {
  id?: string | null
  subscription_id?: string | null
  customer_id?: string | null
  plan_id?: string | null
  status?: string | null
  metadata?: Record<string, unknown> | null
  [k: string]: unknown
}

export type EventoNormalizado =
  | {
      procesar: true
      /** El evento a correr en el `switch` del handler. */
      evento: EventoInterno
      /** El nombre tal como lo mandó Rebill (para `processed_webhook_events.event_type`). */
      eventoOriginal: string
      datos: DatosInternos
      /** Clave de idempotencia. */
      eventId: string
      formato: 'v3' | 'legacy'
    }
  | {
      procesar: false
      eventoOriginal: string
      motivo: string
      formato: 'v3' | 'legacy' | 'desconocido'
    }

/** Estados de pago de Rebill v3 que NO son un cobro aprobado (doc de Payments). */
const ESTADOS_NO_APROBADOS = new Set([
  'pending',
  'rejected',
  'refunded',
  'partially_refunded',
  'cancelled',
  'chargeback',
])

type Obj = Record<string, unknown>
const esObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)
const str = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v : null)

/**
 * La metadata que pusimos al crear el link (kind, entitySlug, customerEmail, ...).
 * En v3 el pago la trae en `data.payment.metadata`. Si falta el email, se completa
 * con `data.customer.email`, igual que hace la reconciliación.
 */
function metadataDePago(data: Obj, pago: Obj): Record<string, unknown> {
  const base = esObj(data.metadata) ? data.metadata : {}
  const delPago = esObj(pago.metadata) ? pago.metadata : {}
  const meta: Record<string, unknown> = { ...base, ...delPago }
  const emailCliente = esObj(data.customer) ? str(data.customer.email) : null
  if (!str(meta.customerEmail) && emailCliente) meta.customerEmail = emailCliente
  return meta
}

function normalizarV3(payload: Obj, webhook: Obj): EventoNormalizado {
  const evento = str(webhook.event) ?? ''
  const logId = str(webhook.logId)
  const data = esObj(payload.data) ? payload.data : {}

  if (evento === 'payment.created') {
    const pago = esObj(data.payment) ? data.payment : null
    const pagoId = pago ? str(pago.id) : null
    if (!pago || !pagoId) {
      return { procesar: false, eventoOriginal: evento, motivo: 'payment.created sin data.payment.id', formato: 'v3' }
    }
    const estado = str(pago.status)
    const datos: DatosInternos = {
      id: pagoId,
      subscription_id: str(data.subscriptionId) ?? str(pago.subscriptionId),
      customer_id: esObj(data.customer) ? str(data.customer.id) : null,
      plan_id: str(data.planId),
      status: estado,
      metadata: metadataDePago(data, pago),
    }
    // Un pago se crea una sola vez: su id es la clave más estable que hay.
    const eventId = `rebill:payment.created:${pagoId}`
    if (estado === 'approved') {
      return { procesar: true, evento: 'payment.success', eventoOriginal: evento, datos, eventId, formato: 'v3' }
    }
    if (estado === 'rejected') {
      // Mismo efecto que el `payment.failure` viejo: si es la cuota de una
      // suscripción que ya teníamos, pasa a past_due. Si no hay suscripción, no hace nada.
      return { procesar: true, evento: 'payment.failure', eventoOriginal: evento, datos, eventId, formato: 'v3' }
    }
    return {
      procesar: false,
      eventoOriginal: evento,
      motivo: `payment.created con status ${estado ?? 'ausente'}: no se otorga`,
      formato: 'v3',
    }
  }

  if (evento === 'subscription.updated') {
    const subId = str(data.id)
    const estado = str(data.status)
    if (!subId) {
      return { procesar: false, eventoOriginal: evento, motivo: 'subscription.updated sin data.id', formato: 'v3' }
    }
    // Cambio de tarjeta o de plan: el estado no cambió, no hay nada que hacer acá.
    if (data.cardUpdated === true || data.planUpdated === true) {
      return { procesar: false, eventoOriginal: evento, motivo: 'cambio de tarjeta o de plan', formato: 'v3' }
    }
    const datos: DatosInternos = { subscription_id: subId, status: estado }
    const eventId = logId ? `rebill:${logId}` : `rebill:subscription.updated:${subId}:${estado ?? ''}`
    if (estado === 'cancelled') {
      return { procesar: true, evento: 'subscription.cancelled', eventoOriginal: evento, datos, eventId, formato: 'v3' }
    }
    if (estado === 'paused') {
      // Pausada (por cuotas impagas o a mano): deja de contar como activa, igual
      // que el `payment.failure` viejo. Si se reactiva, el próximo cobro aprobado
      // (`payment.created`) vuelve a otorgar.
      return { procesar: true, evento: 'payment.failure', eventoOriginal: evento, datos, eventId, formato: 'v3' }
    }
    return {
      procesar: false,
      eventoOriginal: evento,
      motivo: `subscription.updated a ${estado ?? 'estado ausente'}: sin acción`,
      formato: 'v3',
    }
  }

  // `subscription.created` llega junto con el `payment.created` aprobado del primer
  // cobro. El otorgamiento se hace UNA vez, desde el pago (que trae status, metadata,
  // planId y subscriptionId); procesar los dos duplicaba altas y mails de bienvenida.
  // El resto (payment.updated, payment.available, renewal_soon, payouts...) no tiene
  // efecto sobre accesos hoy.
  return { procesar: false, eventoOriginal: evento || 'unknown', motivo: 'evento sin acción', formato: 'v3' }
}

function normalizarLegacy(payload: Obj): EventoNormalizado {
  const evento = str(payload.event) ?? ''
  const data = (esObj(payload.data) ? payload.data : {}) as DatosInternos
  const conocidos: EventoInterno[] = ['subscription.created', 'payment.success', 'payment.failure', 'subscription.cancelled']
  if (!conocidos.includes(evento as EventoInterno)) {
    return { procesar: false, eventoOriginal: evento || 'unknown', motivo: 'evento sin acción', formato: 'legacy' }
  }
  // Para un pago, exigir que esté aprobado: si el payload trae un status y es uno
  // de los no aprobados, no se otorga.
  const estado = str(data.status)
  if (evento === 'payment.success' && estado && ESTADOS_NO_APROBADOS.has(estado)) {
    return {
      procesar: false,
      eventoOriginal: evento,
      motivo: `payment.success con status ${estado}: no se otorga`,
      formato: 'legacy',
    }
  }
  // Misma cadena de claves que usaba el handler antes de este cambio.
  const ev = payload.event as unknown
  const eventId =
    str(payload.id) ||
    str(payload.event_id) ||
    (esObj(ev) ? str(ev.id) : null) ||
    str(data.id) ||
    `${evento}|${data.subscription_id ?? ''}|${payload.timestamp ?? ''}`
  return { procesar: true, evento: evento as EventoInterno, eventoOriginal: evento, datos: data, eventId, formato: 'legacy' }
}

export function normalizarEventoRebill(payload: unknown): EventoNormalizado {
  if (!esObj(payload)) {
    return { procesar: false, eventoOriginal: 'unknown', motivo: 'payload no es un objeto', formato: 'desconocido' }
  }
  if (esObj(payload.webhook) && str(payload.webhook.event)) {
    return normalizarV3(payload, payload.webhook)
  }
  if (typeof payload.event === 'string') {
    return normalizarLegacy(payload)
  }
  return { procesar: false, eventoOriginal: 'unknown', motivo: 'payload sin webhook.event ni event', formato: 'desconocido' }
}
