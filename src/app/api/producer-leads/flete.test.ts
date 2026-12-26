import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { AUTORIZACION_FLETE, estimarFlete } from '@/lib/flete'
import { POST } from './route'

const { insert, from, aviso } = vi.hoisted(() => {
  const insert = vi.fn()
  return { insert, from: vi.fn(() => ({ insert })), aviso: vi.fn() }
})
vi.mock('@/lib/supabase', () => ({ requireServiceClient: () => ({ from }) }))
vi.mock('@/lib/rate-limit-db', () => ({ clientIp: () => 'local', enforceRateLimit: () => ({ ok: true }) }))
vi.mock('@/lib/email', () => ({ sendFleteAlert: aviso }))
vi.mock('@/lib/leads/routing', () => ({}))
vi.mock('@/lib/dal/frigorificos', () => ({}))

const viaje = {
  intent: 'flete', localidad: 'Mercedes', provincia: 'Corrientes', destino: 'Vera, Santa Fe',
  categoria: 'novillos', cabezas: 30, pisos: 2, fecha: '2099-01-10',
  nombre: 'Prueba', telefono: '0000 000000', consentimiento: true,
  texto_consentimiento: AUTORIZACION_FLETE,
}
function enviar(cambios = {}) {
  return POST(new NextRequest('http://localhost/api/producer-leads', {
    method: 'POST', body: JSON.stringify({ ...viaje, ...cambios }),
  }))
}

describe('Transporte', () => {
  beforeEach(() => { vi.clearAllMocks() })

  it.each([
    { consentimiento: false }, { consentimiento: undefined }, { consentimiento: 'true' },
    { texto_consentimiento: 'otra finalidad' }, { intent: 'comprar' }, { intent: 'vender' },
    { message: 'vendo' }, { pisos: 3 }, { cabezas: 0.5 }, { telefono: '---' },
    { fecha: '2020-01-01' }, { fecha: '2099-02-30' }, { provincia: '' },
  ])('rechaza %j', async cambios => {
    expect((await enviar(cambios)).status).toBe(400)
    expect(from).not.toHaveBeenCalled()
    expect(aviso).not.toHaveBeenCalled()
  })

  it('guarda solo transporte y la autorización presentada', async () => {
    insert.mockResolvedValueOnce({ error: null })
    expect(await (await enviar()).json()).toEqual({ success: true, intent: 'flete' })
    expect(from).toHaveBeenCalledTimes(1)
    expect(from).toHaveBeenCalledWith('cotizaciones_flete')
    const datos = { ...viaje, intent: undefined }
    expect(insert.mock.calls[0][0]).toEqual(datos)
    expect(aviso).toHaveBeenCalledWith(datos)
  })

  it('no confirma un alta fallida', async () => {
    insert.mockResolvedValueOnce({ error: { code: 'error' } })
    expect((await enviar()).status).toBe(500)
    expect(aviso).not.toHaveBeenCalled()
  })

  it('aplica mínimo, pisos y vuelta según el tramo', () => {
    const calcular = (km: number) => estimarFlete(km, 2, 10, 500, 30, 200)
    expect(calcular(0)).toBeNull()
    expect(calcular(100)).toBe(560)
    expect(calcular(101)).toBe(2020)
    expect(calcular(400)).toBe(8000)
    expect(calcular(401)).toBe(8220)
    expect(estimarFlete(401, 1, 0, 500, 30, 200)).toBeNull()
  })
})
