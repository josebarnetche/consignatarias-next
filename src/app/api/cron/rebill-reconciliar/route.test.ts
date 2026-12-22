import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

type Fila = Record<string, unknown>

const m = vi.hoisted(() => ({
  tablas: {} as Record<string, Record<string, unknown>[]>,
  falla: null as null | { tabla: string; op: string },
  guia: vi.fn(),
  informe: vi.fn(),
  producto: vi.fn(),
  enterprise: vi.fn(),
  reclamo: vi.fn(),
}))

/** Base en memoria: lo mínimo de supabase-js que usa la ruta, con claves únicas. */
function consulta(tabla: string) {
  const filas = (m.tablas[tabla] ??= [])
  let op = 'select'
  let datos: Fila = {}
  let claves: string[] = []
  const filtros: [string, unknown][] = []
  const correr = () => {
    if (m.falla?.tabla === tabla && m.falla.op === op) return { data: null, error: { message: 'base caída', code: 'XX' } }
    const coincide = (f: Fila) => filtros.every(([c, v]) => f[c] === v)
    if (op === 'insert') {
      if (tabla === 'processed_webhook_events' && filas.some((f) => f.event_id === datos.event_id))
        return { data: null, error: { message: 'duplicada', code: '23505' } }
      filas.push({ ...datos })
      return { data: null, error: null }
    }
    if (op === 'upsert') {
      const previa = filas.find((f) => claves.every((c) => f[c] === datos[c]))
      if (previa) Object.assign(previa, datos)
      else filas.push({ id: `${tabla}-${filas.length + 1}`, ...datos })
      return { data: null, error: null }
    }
    const tocadas = filas.filter(coincide)
    if (op === 'update') tocadas.forEach((f) => Object.assign(f, datos))
    if (op === 'delete') m.tablas[tabla] = filas.filter((f) => !coincide(f))
    return { data: tocadas.map((f) => ({ ...f })), error: null }
  }
  const q = {
    select: () => q,
    insert: (d: Fila) => ((op = 'insert'), (datos = d), q),
    update: (d: Fila) => ((op = 'update'), (datos = d), q),
    upsert: (d: Fila, o: { onConflict: string }) => ((op = 'upsert'), (datos = d), (claves = o.onConflict.split(',')), q),
    delete: () => ((op = 'delete'), q),
    eq: (c: string, v: unknown) => (filtros.push([c, v]), q),
    maybeSingle: async () => {
      const r = correr()
      return { data: r.data?.[0] ?? null, error: r.error }
    },
    then: (ok: (r: unknown) => unknown, mal?: (e: unknown) => unknown) => Promise.resolve().then(correr).then(ok, mal),
  }
  return q
}

vi.mock('@/lib/supabase', () => ({ requireServiceClient: () => ({ from: consulta }) }))
vi.mock('@/lib/ops', () => ({ logEvent: vi.fn() }))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))
vi.mock('@/lib/claims/reclamo-por-pago', () => ({ asegurarReclamoPorPago: m.reclamo }))
vi.mock('@/lib/email', () => ({
  sendGuiaPurchaseDelivery: m.guia,
  sendInformePurchaseDelivery: m.informe,
  sendProductoSubscriptionWelcome: m.producto,
  sendEnterpriseWelcome: m.enterprise,
}))

import { POST } from './route'

const hace = (horas: number) => new Date(Date.now() - horas * 3_600_000).toISOString()
const pago = (id: string, metadata: Record<string, string>, extra: Fila = {}) => ({
  id, createdAt: hace(1), amount: 100, currency: 'ARS', status: 'approved',
  customer: { id: 'c1', email: 'titular@ejemplo.test' }, metadata, ...extra,
})
const PRODUCTO = { kind: 'producto_subscription', productoSlug: 'pro-territorio', customerEmail: 'compra@ejemplo.test' }
const INFORME = { kind: 'informe_purchase', productoSlug: 'informe-canon-arrendamiento', customerEmail: 'compra@ejemplo.test' }

async function correr(pagos: unknown[]) {
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ records: pagos })))
  const r = await POST(new NextRequest('http://prueba.test/x', { method: 'POST', headers: { 'x-cron-secret': 's' } }))
  return r.json()
}
const turnos = () => m.tablas.processed_webhook_events ?? []

beforeEach(() => {
  vi.clearAllMocks()
  m.tablas = {}
  m.falla = null
  for (const f of [m.guia, m.informe, m.producto]) f.mockReset().mockResolvedValue(undefined)
  m.enterprise.mockReset().mockResolvedValue({ success: true })
  m.reclamo.mockReset().mockResolvedValue('creado')
  vi.stubEnv('CRON_SECRET', 's')
  vi.stubEnv('REBILL_SECRET_KEY', 'k')
})

describe('reconciliación con Rebill', () => {
  it('otorga una vez, guarda el id de la suscripción y la segunda corrida no repite nada', async () => {
    const p = pago('p1', PRODUCTO, { subscriptionId: 'sub1' })
    const a = await correr([p])
    expect(a).toMatchObject({ ok: true, ya_estaban: 0 })
    expect(a.otorgados).toHaveLength(1)
    expect(m.tablas.producto_subscriptions[0]).toMatchObject({ email: 'compra@ejemplo.test', rebill_subscription_id: 'sub1' })
    const b = await correr([p])
    expect(b).toMatchObject({ ok: true, otorgados: [], ya_estaban: 1 })
    expect(m.producto).toHaveBeenCalledTimes(1)
  })

  it('dos corridas a la vez mandan un solo mail', async () => {
    const p = pago('p1', PRODUCTO)
    await Promise.all([correr([p]), correr([p])])
    expect(m.producto).toHaveBeenCalledTimes(1)
  })

  it('una baja posterior al pago no se reactiva', async () => {
    const p = pago('p1', PRODUCTO)
    await correr([p])
    Object.assign(m.tablas.producto_subscriptions[0], { status: 'cancelled', current_period_end: hace(0) })
    await correr([p])
    expect(m.tablas.producto_subscriptions[0].status).toBe('cancelled')
  })

  it('si falla el mail queda el acceso y se reintenta solo el mail, sin publicar la casilla', async () => {
    m.producto.mockRejectedValueOnce(new Error('rechazó compra@ejemplo.test'))
    const p = pago('p1', PRODUCTO)
    const a = await correr([p])
    expect(a.ok).toBe(false)
    expect(JSON.stringify(a)).not.toContain('@')
    expect(turnos()[0].event_type).toBe('falta_entrega')
    const b = await correr([p])
    expect(b).toMatchObject({ ok: true, otorgados: [] })
    expect(m.producto).toHaveBeenCalledTimes(2)
    expect(turnos()[0].event_type).toBe('reconciliado')
  })

  it('un error al leer la base no pisa la suscripción y el pago se reintenta', async () => {
    const p = pago('p1', PRODUCTO)
    m.falla = { tabla: 'producto_subscriptions', op: 'select' }
    expect((await correr([p])).ok).toBe(false)
    expect(m.tablas.producto_subscriptions).toEqual([])
    expect(turnos()).toEqual([])
    m.falla = null
    expect((await correr([p])).otorgados).toHaveLength(1)
  })

  it('un informe con el mail entregado no se manda de nuevo aunque falle guardar el acuse', async () => {
    const p = pago('p1', INFORME)
    m.falla = { tabla: 'informe_purchases', op: 'update' }
    vi.spyOn(console, 'error').mockImplementation(() => {})
    await correr([p])
    m.falla = null
    await correr([p])
    expect(m.informe).toHaveBeenCalledTimes(1)
  })

  it('un informe reembolsado no se vuelve a entregar', async () => {
    m.tablas.informe_purchases = [{ id: 'i1', rebill_payment_id: 'p1', status: 'refunded', email: 'compra@ejemplo.test', delivery_email_at: null }]
    await correr([pago('p1', INFORME)])
    expect(m.informe).not.toHaveBeenCalled()
    expect(m.tablas.informe_purchases[0].status).toBe('refunded')
  })

  it('con dos planes de API pagados queda el último, vengan en el orden que vengan', async () => {
    const plan = (id: string, api_tier: string, h: number) =>
      pago(id, { kind: 'enterprise_subscription', userId: 'u1', api_tier }, { createdAt: hace(h) })
    await correr([plan('p2', 'growth', 1), plan('p1', 'starter', 5)])
    expect(m.tablas.user_subscriptions).toHaveLength(1)
    expect(m.tablas.user_subscriptions[0].api_tier).toBe('growth')
  })

  it('una corrida cortada se retoma a los 15 minutos, no antes', async () => {
    const p = pago('p1', PRODUCTO)
    m.tablas.processed_webhook_events = [{ event_id: 'rebill:payment.created:p1', event_type: 'reconciliando', processed_at: hace(0.1) }]
    expect((await correr([p])).otorgados).toEqual([])
    turnos()[0].processed_at = hace(0.5)
    expect((await correr([p])).otorgados).toHaveLength(1)
  })

  it('si falta el reclamo de la firma la corrida avisa y lo reintenta', async () => {
    m.reclamo.mockResolvedValueOnce('error')
    const p = pago('p1', { entityType: 'consignataria', entitySlug: 'firma-de-prueba', customerEmail: 'compra@ejemplo.test' })
    expect((await correr([p])).ok).toBe(false)
    expect((await correr([p])).ok).toBe(true)
    expect(m.reclamo).toHaveBeenCalledTimes(2)
  })
})
