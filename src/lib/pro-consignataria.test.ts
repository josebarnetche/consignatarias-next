import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

/**
 * Decisión del 14-12-2026. Dos garantías que no pueden volver atrás sin querer:
 *  1. El sello ★ PRO y el orden preferente salen SOLO de una suscripción vigente.
 *  2. No hay camino para pagar online PRO Consignataria.
 */
const { filas, tablas, rebill } = vi.hoisted(() => ({
  filas: { subscriptions: [] as Record<string, unknown>[], consignatarias: [] as Record<string, unknown>[] } as Record<string, Record<string, unknown>[]>,
  tablas: [] as string[],
  rebill: vi.fn(),
}))

vi.mock('@/lib/supabase', () => {
  const cliente = () => ({
    from(tabla: string) {
      tablas.push(tabla)
      let datos = filas[tabla] ?? []
      const q = {
        select: () => q,
        eq: (c: string, v: unknown) => { datos = datos.filter((f) => f[c] === v); return q },
        in: (c: string, vs: unknown[]) => { datos = datos.filter((f) => vs.includes(f[c])); return q },
        maybeSingle: async () => ({ data: datos[0] ?? null, error: null }),
        then: (ok: (r: unknown) => unknown) => Promise.resolve({ data: datos, error: null }).then(ok),
      }
      return q
    },
  })
  return { createServiceClient: cliente, requireServiceClient: cliente }
})

vi.mock('@/lib/admin-auth', () => ({ requireAuth: async () => ({ authorized: true }) }))

import { getFeaturedSlugs } from './featured'
import { getConsignatariaPlanStatus } from './features'
import { CODIGO_SIN_VENTA_ONLINE, CONDICION_PRO_CONSIGNATARIA, FICHA_GRATUITA, PRO_CONSIGNATARIA, VENTA_ONLINE_PRO_CONSIGNATARIA, enlaceMuestraPro } from './pro-consignataria'

const dias = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString()
const sub = (slug: string, status: string, fin: string | null) => ({
  entity_type: 'consignataria', entity_slug: slug, plan_name: 'pro', status, current_period_end: fin,
})

beforeEach(() => {
  filas.subscriptions = []
  filas.consignatarias = []
  tablas.length = 0
  rebill.mockClear()
  vi.stubGlobal('fetch', rebill)
})

describe('sello ★ PRO', () => {
  it('featured=true sin suscripción no da sello ni plan', async () => {
    filas.consignatarias = [{ canonical_slug: 'firma-x', featured: true }]
    expect([...(await getFeaturedSlugs())]).toEqual([])
    expect((await getConsignatariaPlanStatus('firma-x')).isPro).toBe(false)
    expect(tablas).not.toContain('consignatarias')
  })

  it('da sello con suscripción activa o cancelada dentro del período, no con una vencida', async () => {
    filas.subscriptions = [
      sub('activa', 'active', dias(10)),
      sub('sin-fin', 'active', null),
      sub('en-gracia', 'cancelled', dias(5)),
      sub('vencida', 'active', dias(-1)),
      sub('cancelada', 'cancelled', dias(-1)),
      sub('impaga', 'past_due', dias(5)),
    ]
    expect([...(await getFeaturedSlugs())].sort()).toEqual(['activa', 'en-gracia', 'sin-fin'])
    for (const [slug, esperado] of [['activa', true], ['en-gracia', true], ['vencida', false], ['impaga', false]] as const) {
      expect((await getConsignatariaPlanStatus(slug)).isPro, slug).toBe(esperado)
    }
  })
})

describe('sin pago online', () => {
  const pedido = (ruta: string, body?: unknown) =>
    new NextRequest(`https://www.consignatarias.com.ar${ruta}`, body ? { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json' } } : undefined)

  it('está apagado', () => {
    expect(VENTA_ONLINE_PRO_CONSIGNATARIA).toBe(false)
  })

  it.each([
    ['checkout público', async () => (await import('@/app/api/consignataria/checkout-public/route')).POST(pedido('/api/consignataria/checkout-public', { slug: 'x', email: 'firma@ejemplo.com' }))],
    ['suscripción del panel', async () => (await import('@/app/api/subscribe/route')).POST(pedido('/api/subscribe', { entityType: 'consignataria', entitySlug: 'x', planId: 'pro', email: 'firma@ejemplo.com' }))],
    ['USDC, cotizar', async () => (await import('@/app/api/x402/pro/route')).GET(pedido('/api/x402/pro?slug=x'))],
    ['USDC, pagar', async () => (await import('@/app/api/x402/pro/route')).POST(pedido('/api/x402/pro', { slug: 'x' }))],
    ['canje de puntos', async () => (await import('@/app/api/redeem-points/route')).POST()],
  ] as [string, () => Promise<Response>][])('%s responde 410 y no llama al cobrador', async (_n, llamar) => {
    const res = await llamar()
    expect(res.status).toBe(410)
    expect((await res.json()).code).toBe(CODIGO_SIN_VENTA_ONLINE)
    expect(rebill).not.toHaveBeenCalled()
  })

  it('el cliente de cobros tampoco arma un enlace para este plan', async () => {
    const { createConsignatariaSubscriptionLink } = await import('./rebill')
    await expect((createConsignatariaSubscriptionLink as (...a: unknown[]) => Promise<unknown>)({ slug: 'x', email: 'firma@ejemplo.com' })).rejects.toThrow()
    expect(rebill).not.toHaveBeenCalled()
  })
})

describe('el producto', () => {
  it('precio y contacto', () => {
    expect(CONDICION_PRO_CONSIGNATARIA).toBe('ARS 150.000 + IVA por mes, sin permanencia')
    expect(enlaceMuestraPro('Firma X')).toMatch(/^mailto:.+\?subject=El%20Corredor%20con%20mi%20marca%20-%20Firma%20X$/)
  })

  it('no promete lo que no es', () => {
    const t = [...PRO_CONSIGNATARIA.incluye, ...FICHA_GRATUITA, PRO_CONSIGNATARIA.resumen].join(' ')
    expect(t).not.toMatch(/consultas|clientes nuevos|lead|Australia|ternero|\bIA\b|primera en el directorio/i)
  })
})
