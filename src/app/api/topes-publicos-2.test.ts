import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

const m = vi.hoisted(() => ({ tope: vi.fn(), insert: vi.fn(), karma: vi.fn(), alerta: vi.fn() }))
vi.mock('@/lib/rate-limit-db', () => ({ enforceRateLimit: m.tope, clientIp: () => '203.0.113.7' }))
vi.mock('@/lib/supabase', () => ({ requireServiceClient: () => ({ from: () => ({ insert: m.insert }) }) }))
vi.mock('@/lib/supabase-server', () => ({ createClient: vi.fn() }))
vi.mock('@/lib/karma-ledger', () => ({ awardValueEventKarma: m.karma }))
vi.mock('@/lib/email', () => ({ sendLeadAlert: m.alerta, sendProducerLeadOps: m.alerta, sendProducerLeadConfirmation: m.alerta, LEAD_ALERT_TO: 'ops@example.test' }))
vi.mock('@/lib/ops', () => ({ enviarEnSegundoPlano: vi.fn() }))
vi.mock('@/lib/features', () => ({ getConsignatariaPlanStatus: vi.fn() }))

import { POST as evento } from './track/event/route'
import { POST as leads } from './leads/route'

const req = (body: unknown) => new NextRequest('https://example.test/api', { method: 'POST', body: JSON.stringify(body) })

describe('eventos de valor desde el navegador', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    m.insert.mockResolvedValue({ error: null })
  })
  it.each(['subscription_paid', 'guia_purchased', 'informe_purchased'])('rechaza la conversión %s', async (event) => {
    expect((await evento(req({ event }))).status).toBe(403)
    expect(m.insert).not.toHaveBeenCalled()
  })
  it('acepta un evento común', async () => {
    expect((await evento(req({ event: 'catalog_click' }))).status).toBe(200)
    expect(m.insert).toHaveBeenCalledOnce()
  })
})

describe('consultas a firmas', () => {
  it('pasado el tope por IP no guarda ni avisa, sea cual sea la firma', async () => {
    m.tope.mockResolvedValue({ ok: false, retryAfter: 60 })
    const r = await leads(req({ slug: 'cualquier-firma', name: 'Persona', email: 'persona@example.test' }))
    expect(r.status).toBe(429)
    expect(m.alerta).not.toHaveBeenCalled()
    expect(m.tope.mock.calls[0][0]).toMatchObject({ action: 'leads', identity: 'ip:203.0.113.7' })
  })
})
