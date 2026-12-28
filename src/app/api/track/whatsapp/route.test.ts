import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest, NextResponse } from 'next/server'

// Decisión legal «opción A» (22-12-2026): el botón de WhatsApp solo se cuenta, anónimo.
// Aunque el visitante tenga sesión, no se guarda su nombre ni su email en
// `consignataria_leads` y a la firma no le sale ningún aviso.
const m = vi.hoisted(() => ({
  inserts: [] as { tabla: string; fila: Record<string, unknown> }[],
  getUser: vi.fn(),
  alerta: vi.fn(),
}))

vi.mock('@/lib/supabase', () => ({
  requireServiceClient: () => ({
    from: (tabla: string) => ({
      insert: async (fila: Record<string, unknown>) => {
        m.inserts.push({ tabla, fila })
        return { error: null }
      },
    }),
  }),
}))
// Si la ruta volviera a leer la sesión, este usuario aparecería en los inserts.
vi.mock('@/lib/supabase-server', () => ({
  createClient: async () => ({ auth: { getUser: m.getUser } }),
}))
vi.mock('@/lib/email', () => ({ sendLeadAlert: m.alerta, LEAD_ALERT_TO: ['ops@example.test'] }))
vi.mock('@/lib/rate-limit-db', () => ({
  enforceRateLimit: async () => ({ ok: true }),
  clientIp: () => '203.0.113.7',
  rateLimitedResponse: () => NextResponse.json({ error: 'rate' }, { status: 429 }),
}))

import { POST } from './route'

const req = (body: unknown) =>
  new NextRequest('https://example.test/api/track/whatsapp', { method: 'POST', body: JSON.stringify(body) })

beforeEach(() => {
  vi.clearAllMocks()
  m.inserts = []
  m.getUser.mockResolvedValue({
    data: { user: { email: 'productor@example.test', user_metadata: { full_name: 'Productor de Prueba', phone: '3794555000' } } },
  })
})

describe('POST /api/track/whatsapp', () => {
  it('cuenta el clic en whatsapp_clicks', async () => {
    const r = await POST(req({ slug: 'firma-de-prueba', source: 'profile' }))
    expect(r.status).toBe(200)
    expect(m.inserts).toEqual([
      { tabla: 'whatsapp_clicks', fila: expect.objectContaining({ consignataria_slug: 'firma-de-prueba', source: 'profile' }) },
    ])
  })

  it('con sesión iniciada no guarda un lead identificado ni avisa a la firma', async () => {
    await POST(req({ slug: 'firma-de-prueba' }))
    expect(m.inserts.some((i) => i.tabla === 'consignataria_leads')).toBe(false)
    expect(JSON.stringify(m.inserts)).not.toContain('productor@example.test')
    expect(m.alerta).not.toHaveBeenCalled()
  })

  it('un slug inválido no cuenta nada', async () => {
    expect((await POST(req({ slug: 'NO VALE' }))).status).toBe(400)
    expect(m.inserts).toHaveLength(0)
  })
})
