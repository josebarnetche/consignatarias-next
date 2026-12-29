import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { POST } from './route'
import { queBits, type Lead } from '@/components/admin/leads/model'

// Consulta de hacienda sin razón social (opcional desde el 29-12-2026), con la
// hacienda marcada como propia o de terceros: se guarda y llega al aviso interno.
const { insert, aviso } = vi.hoisted(() => ({ insert: vi.fn(), aviso: vi.fn() }))

function consulta() {
  const q: Record<string, unknown> = {}
  for (const m of ['select', 'eq', 'gte']) q[m] = () => q
  q.limit = async () => ({ data: [] })
  q.insert = (fila: unknown) => {
    insert(fila)
    return { select: () => ({ single: async () => ({ data: { id: 999 }, error: null }) }) }
  }
  return q
}

vi.mock('@/lib/supabase', () => ({ requireServiceClient: () => ({ from: () => consulta() }) }))
vi.mock('@/lib/rate-limit-db', () => ({ clientIp: () => 'local', enforceRateLimit: () => ({ ok: true }) }))
vi.mock('@/lib/email', () => ({
  sendProducerLeadOps: aviso,
  sendProducerLeadConfirmation: vi.fn(async () => ({})),
  sendFrigorificoLeadAlert: vi.fn(),
  sendFleteAlert: vi.fn(),
  sendPedidoServicioAlert: vi.fn(),
}))
vi.mock('@/lib/leads/routing', () => ({
  DEFAULT_FEE_PCT: 1,
  estimateOperation: () => ({ estimatedValueArs: null, feeArs: null, feePct: 1 }),
  matchConsignatarias: async () => [],
  whatsappLink: () => null,
}))
vi.mock('@/lib/dal/frigorificos', () => ({ getFrigorificoProfile: async () => null }))

const base = {
  intent: 'vender',
  source: 'prueba-titularidad',
  category: 'novillos',
  headCount: 80,
  province: 'Corrientes',
  zona: 'Mercedes',
  cuit: '20-12345678-6',
  name: 'Prueba Titularidad',
  phone: '3773 000000',
}

function enviar(datos: Record<string, unknown>) {
  return POST(new NextRequest('http://localhost/api/producer-leads', {
    method: 'POST', body: JSON.stringify({ ...base, ...datos }),
  }))
}

describe('Consulta de hacienda: razón social opcional y titularidad', () => {
  beforeEach(() => { vi.clearAllMocks() })

  it.each(['propia', 'terceros'] as const)('acepta una consulta sin razón social, hacienda %s', async (t) => {
    const r = await enviar({ titularidad: t })
    expect(r.status).toBe(200)
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({ razon_social: null, titularidad: t }))
    expect(aviso).toHaveBeenCalledWith(expect.objectContaining({ titularidad: t }))
  })

  it('una razón social en blanco se guarda como nula', async () => {
    await enviar({ razonSocial: '   ', titularidad: 'propia' })
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({ razon_social: null }))
  })

  it('sin titularidad (otros formularios) guarda null', async () => {
    await enviar({})
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({ titularidad: null }))
  })

  it('rechaza un valor de titularidad inventado sin guardar', async () => {
    const r = await enviar({ titularidad: 'ajena' })
    expect(r.status).toBe(400)
    expect(insert).not.toHaveBeenCalled()
  })

  it('el panel muestra si la hacienda es propia o de terceros', () => {
    const l = { head_count: 80, hectareas: null, category: 'novillos', desired_price_ars: null } as Lead
    expect(queBits({ ...l, titularidad: 'terceros' })).toContain('hacienda de terceros')
    expect(queBits({ ...l, titularidad: 'propia' })).toContain('hacienda propia')
    expect(queBits({ ...l, titularidad: null }).join(' ')).not.toMatch(/hacienda/)
  })
})
