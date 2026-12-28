import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

// Decisión legal «opción A» (22-12-2026): la consulta de un productor a una firma va a la
// cola de Memola (`producer_leads`) y la firma solo suma al total. En
// `consignataria_leads` no puede quedar ni el nombre, ni el teléfono, ni el email, ni el
// mensaje, y a la firma no le sale ningún correo.
const m = vi.hoisted(() => ({
  inserts: [] as { tabla: string; fila: Record<string, unknown> }[],
  conteoPrevio: 0,
  ops: vi.fn(async () => ({ success: true })),
  acuse: vi.fn(async () => ({ success: true })),
  alertaFirma: vi.fn(async () => ({ success: true })),
}))

vi.mock('@/lib/supabase', () => ({
  requireServiceClient: () => ({
    from: (tabla: string) => {
      const q: Record<string, unknown> = {}
      q.select = () => q
      q.eq = () => q
      q.gte = () => q
      q.then = (ok: (v: unknown) => unknown) => Promise.resolve({ count: m.conteoPrevio, error: null }).then(ok)
      q.maybeSingle = async () => ({
        data: tabla === 'consignatarias'
          ? { display_name: 'Firma de Prueba', province: 'Corrientes', location: 'Mercedes', phone: '3794000000', whatsapp: null }
          : null,
        error: null,
      })
      q.insert = (fila: Record<string, unknown>) => {
        m.inserts.push({ tabla, fila })
        const r = { error: null }
        return {
          ...r,
          then: (ok: (v: unknown) => unknown) => Promise.resolve(r).then(ok),
          select: () => ({ single: async () => ({ data: { id: 77 }, error: null }) }),
        }
      }
      return q
    },
  }),
}))
vi.mock('@/lib/rate-limit-db', () => ({
  enforceRateLimit: async () => ({ ok: true }),
  clientIp: () => '203.0.113.7',
}))
vi.mock('@/lib/email', () => ({
  sendProducerLeadOps: m.ops,
  sendProducerLeadConfirmation: m.acuse,
  sendLeadAlert: m.alertaFirma,
  LEAD_ALERT_TO: ['ops@example.test'],
}))
vi.mock('@/lib/ops', () => ({ enviarEnSegundoPlano: (p: Promise<unknown>) => void p }))
vi.mock('@/lib/features', () => ({ getConsignatariaPlanStatus: async () => ({ isPro: true }) }))
vi.mock('@/lib/leads/routing', () => ({ whatsappLink: () => null }))

import { POST } from './route'

const req = (body: unknown) =>
  new NextRequest('https://example.test/api/leads', { method: 'POST', body: JSON.stringify(body) })

const consulta = {
  slug: 'firma-de-prueba',
  name: 'Persona de Prueba',
  phone: '3794 555000',
  email: 'persona@example.test',
  message: 'Quiero consultar por el remate del sábado',
  source: 'remate',
  remateId: 12,
}

beforeEach(() => {
  vi.clearAllMocks()
  m.inserts = []
  m.conteoPrevio = 0
})

describe('POST /api/leads — la consulta no le llega a la firma', () => {
  it('guarda la consulta completa en la cola de Memola', async () => {
    const r = await POST(req(consulta))
    expect(r.status).toBe(200)
    const cola = m.inserts.filter((i) => i.tabla === 'producer_leads')
    expect(cola).toHaveLength(1)
    expect(cola[0].fila).toMatchObject({
      name: consulta.name,
      phone: consulta.phone,
      email: consulta.email,
      message: consulta.message,
      source: 'consulta_firma:remate:firma-de-prueba',
      intent: 'consignar',
    })
  })

  it('a la firma solo le suma una fila de conteo, sin datos personales', async () => {
    await POST(req(consulta))
    const conteo = m.inserts.filter((i) => i.tabla === 'consignataria_leads')
    expect(conteo).toHaveLength(1)
    const fila = conteo[0].fila
    expect(fila).toMatchObject({ consignataria_slug: 'firma-de-prueba', phone: null, email: null, message: null, source: 'remate', remate_id: 12 })
    const texto = JSON.stringify(fila)
    expect(texto).not.toContain('Persona')
    expect(texto).not.toContain('persona@example.test')
    expect(texto).not.toContain('555000')
    expect(texto).not.toContain('sábado')
  })

  it('avisa a Memola y al productor, nunca a la firma', async () => {
    await POST(req(consulta))
    expect(m.alertaFirma).not.toHaveBeenCalled()
    expect(m.ops).toHaveBeenCalledOnce()
    expect(m.acuse).toHaveBeenCalledWith(expect.objectContaining({ to: consulta.email }))
  })

  it('sin email no manda acuse, y la consulta igual entra', async () => {
    const r = await POST(req({ ...consulta, email: undefined }))
    expect(r.status).toBe(200)
    expect(m.acuse).not.toHaveBeenCalled()
    expect(m.inserts.some((i) => i.tabla === 'producer_leads')).toBe(true)
  })

  it('pasado el tope por firma no guarda nada', async () => {
    m.conteoPrevio = 3
    expect((await POST(req(consulta))).status).toBe(429)
    expect(m.inserts).toHaveLength(0)
  })

  it('sin teléfono ni email no guarda nada', async () => {
    expect((await POST(req({ ...consulta, phone: undefined, email: undefined }))).status).toBe(400)
    expect(m.inserts).toHaveLength(0)
  })
})
