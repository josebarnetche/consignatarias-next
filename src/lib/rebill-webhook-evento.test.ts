import { describe, expect, it } from 'vitest'
import { normalizarEventoRebill } from './rebill-webhook-evento'

// Payload de `payment.created` con la forma de https://docs.rebill.com/guides/webhooks
// (sección "Payload reference"). Datos inventados.
function pagoV3(status: string, extra: Record<string, unknown> = {}) {
  return {
    data: {
      payment: {
        id: 'pay_test_1',
        createdAt: '2026-12-11T12:00:00.000Z',
        amount: 45000,
        currency: 'ARS',
        status,
        paymentType: 'first_subscription_payment',
        metadata: {
          paymentLinkId: 'pl_test',
          kind: 'informe_purchase',
          productoSlug: 'informe-test',
          ...extra,
        },
      },
      paymentLinkId: 'pl_test',
      planId: 'pln_test',
      subscriptionId: 'sub_test',
      customer: { id: 'cus_test', email: 'comprador@example.com' },
    },
    webhook: {
      id: 'we_test',
      event: 'payment.created',
      url: 'https://example.com/webhooks/rebill',
      logId: 'we_log_test_1',
    },
  }
}

describe('normalizarEventoRebill — Rebill v3 (webhook.event)', () => {
  it('payment.created aprobado se procesa como pago otorgable, con los campos que lee el handler', () => {
    const r = normalizarEventoRebill(pagoV3('approved'))
    expect(r.procesar).toBe(true)
    if (!r.procesar) return
    expect(r.formato).toBe('v3')
    expect(r.evento).toBe('payment.success')
    expect(r.eventoOriginal).toBe('payment.created')
    expect(r.datos).toMatchObject({
      id: 'pay_test_1',
      subscription_id: 'sub_test',
      customer_id: 'cus_test',
      plan_id: 'pln_test',
      status: 'approved',
    })
    expect(r.datos.metadata).toMatchObject({ kind: 'informe_purchase', productoSlug: 'informe-test' })
  })

  it('completa customerEmail desde data.customer.email si la metadata no lo trae', () => {
    const r = normalizarEventoRebill(pagoV3('approved'))
    if (!r.procesar) throw new Error('debía procesarse')
    expect(r.datos.metadata?.customerEmail).toBe('comprador@example.com')
  })

  it('respeta el customerEmail de la metadata (lo pone nuestro server) por sobre el del cliente', () => {
    const r = normalizarEventoRebill(pagoV3('approved', { customerEmail: 'link@example.com' }))
    if (!r.procesar) throw new Error('debía procesarse')
    expect(r.datos.metadata?.customerEmail).toBe('link@example.com')
  })

  it('la clave de dedup es el id del pago, estable entre reintentos', () => {
    const a = normalizarEventoRebill(pagoV3('approved'))
    const b = pagoV3('approved')
    b.webhook.logId = 'we_log_otro_intento'
    const c = normalizarEventoRebill(b)
    if (!a.procesar || !c.procesar) throw new Error('debían procesarse')
    expect(a.eventId).toBe('rebill:payment.created:pay_test_1')
    expect(c.eventId).toBe(a.eventId)
  })

  it.each(['pending', 'refunded', 'partially_refunded', 'cancelled', 'chargeback'])(
    'payment.created con status %s NO otorga',
    (status) => {
      const r = normalizarEventoRebill(pagoV3(status))
      expect(r.procesar).toBe(false)
    },
  )

  it('payment.created sin status NO otorga', () => {
    const p = pagoV3('approved')
    delete (p.data.payment as Record<string, unknown>).status
    expect(normalizarEventoRebill(p).procesar).toBe(false)
  })

  it('payment.created rechazado va al camino de pago fallido, nunca al de otorgar', () => {
    const r = normalizarEventoRebill(pagoV3('rejected'))
    expect(r.procesar).toBe(true)
    if (!r.procesar) return
    expect(r.evento).toBe('payment.failure')
    expect(r.datos.subscription_id).toBe('sub_test')
  })

  it('payment.created sin data.payment.id se ignora', () => {
    const p = pagoV3('approved')
    delete (p.data.payment as Record<string, unknown>).id
    expect(normalizarEventoRebill(p).procesar).toBe(false)
  })

  it('subscription.updated a cancelled se procesa como cancelación', () => {
    const r = normalizarEventoRebill({
      data: { id: 'sub_test', status: 'cancelled', lastStatus: 'active', cardUpdated: false, planUpdated: false },
      webhook: { event: 'subscription.updated', logId: 'we_log_c' },
    })
    expect(r.procesar).toBe(true)
    if (!r.procesar) return
    expect(r.evento).toBe('subscription.cancelled')
    expect(r.datos.subscription_id).toBe('sub_test')
    expect(r.eventId).toBe('rebill:we_log_c')
  })

  it('subscription.updated a paused pasa a pago fallido (past_due)', () => {
    const r = normalizarEventoRebill({
      data: { id: 'sub_test', status: 'paused', lastStatus: 'active', statusDetail: 'defaulted', cardUpdated: false },
      webhook: { event: 'subscription.updated', logId: 'we_log_p' },
    })
    expect(r.procesar).toBe(true)
    if (!r.procesar) return
    expect(r.evento).toBe('payment.failure')
  })

  it('subscription.updated por cambio de tarjeta o de plan no hace nada', () => {
    for (const flag of ['cardUpdated', 'planUpdated']) {
      const r = normalizarEventoRebill({
        data: { id: 'sub_test', status: 'active', lastStatus: 'active', [flag]: true },
        webhook: { event: 'subscription.updated', logId: 'we_log_x' },
      })
      expect(r.procesar).toBe(false)
    }
  })

  it('subscription.updated a active (reactivación) no otorga por sí solo', () => {
    const r = normalizarEventoRebill({
      data: { id: 'sub_test', status: 'active', lastStatus: 'paused' },
      webhook: { event: 'subscription.updated', logId: 'we_log_a' },
    })
    expect(r.procesar).toBe(false)
  })

  it.each(['subscription.created', 'payment.updated', 'payment.available', 'subscription.renewal_soon', 'payout.updated'])(
    '%s se ignora (el otorgamiento sale del payment.created aprobado)',
    (event) => {
      const r = normalizarEventoRebill({ data: { id: 'x' }, webhook: { event, logId: 'we_log_y' } })
      expect(r.procesar).toBe(false)
      expect(r.eventoOriginal).toBe(event)
    },
  )
})

describe('normalizarEventoRebill — formato viejo ({ event, data })', () => {
  it('payment.success pasa igual que antes', () => {
    const data = { id: 'p1', subscription_id: 's1', customer_id: 'c1', plan_id: 'pl1', metadata: { kind: 'guia_purchase' } }
    const r = normalizarEventoRebill({ event: 'payment.success', data })
    expect(r.procesar).toBe(true)
    if (!r.procesar) return
    expect(r.formato).toBe('legacy')
    expect(r.evento).toBe('payment.success')
    expect(r.datos).toEqual(data)
    expect(r.eventId).toBe('p1')
  })

  it('mantiene la cadena de claves de dedup de antes', () => {
    const conId = normalizarEventoRebill({ id: 'evt_1', event: 'payment.success', data: { id: 'p1' } })
    const sinNada = normalizarEventoRebill({ event: 'subscription.cancelled', data: { subscription_id: 's1' }, timestamp: 123 })
    if (!conId.procesar || !sinNada.procesar) throw new Error('debían procesarse')
    expect(conId.eventId).toBe('evt_1')
    expect(sinNada.eventId).toBe('subscription.cancelled|s1|123')
  })

  it('payment.success con un status explícito no aprobado NO otorga', () => {
    expect(normalizarEventoRebill({ event: 'payment.success', data: { id: 'p1', status: 'rejected' } }).procesar).toBe(false)
    expect(normalizarEventoRebill({ event: 'payment.success', data: { id: 'p1', status: 'pending' } }).procesar).toBe(false)
  })

  it('subscription.created, payment.failure y subscription.cancelled siguen pasando', () => {
    for (const event of ['subscription.created', 'payment.failure', 'subscription.cancelled']) {
      const r = normalizarEventoRebill({ event, data: { subscription_id: 's1' } })
      expect(r.procesar).toBe(true)
    }
  })

  it('un evento viejo desconocido se ignora', () => {
    expect(normalizarEventoRebill({ event: 'algo.raro', data: {} }).procesar).toBe(false)
  })
})

describe('normalizarEventoRebill — basura', () => {
  it.each([null, 'texto', 42, [], {}, { data: {} }, { webhook: {} }])('%j se ignora sin tirar', (p) => {
    expect(normalizarEventoRebill(p).procesar).toBe(false)
  })
})
