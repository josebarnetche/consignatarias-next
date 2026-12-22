import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

const m = vi.hoisted(() => ({ tope: vi.fn(), propuesta: vi.fn(), arrepentimiento: vi.fn(), crear: vi.fn() }))
vi.mock('@/lib/rate-limit-db', () => ({ enforceRateLimit: m.tope, clientIp: () => '203.0.113.7' }))
vi.mock('@/lib/rate-limit', () => ({ checkRateLimit: () => ({ success: true }), getClientId: () => '203.0.113.7' }))
vi.mock('@/lib/email', () => ({ sendPropuestaPro: m.propuesta, sendArrepentimientoRequest: m.arrepentimiento }))
vi.mock('@/lib/pdf/propuesta/generar', () => ({ generarPresentacionPro: vi.fn() }))
vi.mock('@/lib/propuesta/datos', () => ({ getDatosFirma: vi.fn() }))
vi.mock('@/lib/ops', () => ({ logEvent: vi.fn() }))
vi.mock('@/lib/supabase-server', () => ({ createAdminClient: () => ({ auth: { admin: { createUser: m.crear } } }) }))
vi.mock('@/lib/rebill', () => ({ createEnterpriseStarterLink: vi.fn(), createUserSubscriptionLink: vi.fn() }))

import { POST as propuesta } from './propuesta/pedir/route'
import { POST as arrepentimiento } from './arrepentimiento/route'
import { POST as enterprise } from './enterprise/checkout-public/route'
import { POST as subscribe } from './subscribe/checkout-public/route'

const req = (body: unknown) => new NextRequest('https://example.test/api', { method: 'POST', body: JSON.stringify(body) })
const email = 'persona@example.test'

describe('topes persistentes en rutas públicas', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    m.tope.mockResolvedValue({ ok: false, retryAfter: 60 })
  })

  it('pasado el tope no manda la propuesta, y cuenta por IP y por destinatario', async () => {
    const r = await propuesta(req({ slug: 'x', email }))
    expect(r.status).toBe(429)
    expect(typeof (await r.json()).error).toBe('string')
    expect(m.propuesta).not.toHaveBeenCalled()
    expect(m.tope.mock.calls.map(([o]) => o.identity)).toEqual(['ip:203.0.113.7', `email:${email}`])
  })

  it('el arrepentimiento pasa normalmente y, con tope, ofrece otra vía', async () => {
    const r = await arrepentimiento(req({ nombre: 'Persona', email }))
    expect(r.status).toBe(429)
    expect((await r.json()).error).toContain('Escribinos')
    expect(m.arrepentimiento).not.toHaveBeenCalled()
    m.tope.mockResolvedValue({ ok: true, retryAfter: 0 })
    expect((await arrepentimiento(req({ nombre: 'Persona', email }))).status).toBe(200)
    expect(m.arrepentimiento).toHaveBeenCalledOnce()
  })

  it.each([['enterprise', enterprise], ['subscribe', subscribe]])('%s: pasado el tope no crea la cuenta', async (_n, ruta) => {
    expect((await ruta(req({ email }))).status).toBe(429)
    expect(m.crear).not.toHaveBeenCalled()
  })
})
