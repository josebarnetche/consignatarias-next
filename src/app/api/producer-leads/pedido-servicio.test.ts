import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { AUTORIZACION_SERVICIO } from '@/lib/pedido-servicio'
import { POST } from './route'

const { insert, from, aviso } = vi.hoisted(() => {
  const insert = vi.fn()
  return { insert, from: vi.fn(() => ({ insert })), aviso: vi.fn() }
})
vi.mock('@/lib/supabase', () => ({ requireServiceClient: () => ({ from }) }))
vi.mock('@/lib/rate-limit-db', () => ({ clientIp: () => 'local', enforceRateLimit: () => ({ ok: true }) }))
vi.mock('@/lib/email', () => ({ sendPedidoServicioAlert: aviso }))
vi.mock('@/lib/leads/routing', () => ({}))
vi.mock('@/lib/dal/frigorificos', () => ({}))

const comunes = {
  localidad: 'Mercedes', provincia: 'Corrientes', detalle: 'Consulta de prueba',
  nombre: 'Prueba', telefono: '0000 000000', consentimiento: true,
  texto_consentimiento: AUTORIZACION_SERVICIO,
}
const agua = { servicio: 'perforacion', uso: 'bebida de hacienda', hay_perforacion: false }
const mensura = { servicio: 'mensura', motivo: 'sucesión', hectareas: 10.5 }

function enviar(datos = {}) {
  return POST(new NextRequest('http://localhost/api/producer-leads', {
    method: 'POST', body: JSON.stringify({ intent: 'pedido-servicio', ...comunes, ...datos }),
  }))
}

describe('Pedidos de servicio', () => {
  beforeEach(() => { vi.clearAllMocks() })

  it.each([agua, mensura])('guarda y después avisa por $servicio', async datos => {
    insert.mockResolvedValueOnce({ error: null })
    expect(await (await enviar(datos)).json()).toEqual({ success: true, intent: 'pedido-servicio' })
    expect(from).toHaveBeenCalledWith('pedidos_servicio')
    expect(insert).toHaveBeenCalledWith({ ...comunes, ...datos })
    expect(aviso).toHaveBeenCalledWith({ ...comunes, ...datos })
    expect(insert).toHaveBeenCalledBefore(aviso)
  })

  it.each([
    { consentimiento: false }, { consentimiento: undefined }, { consentimiento: 'true' },
    { texto_consentimiento: 'otra finalidad' }, { telefono: '1234' }, { telefono: 'abc00000000' },
    { servicio: 'otro' }, { servicio: undefined }, { intent: 'vender' }, { motivo: 'venta' },
    { uso: 'otro' }, { hay_perforacion: undefined }, { detalle: 'x'.repeat(501) }, { hectareas: 0 },
  ])('rechaza %j sin guardar', async cambios => {
    expect((await enviar({ ...agua, ...cambios })).status).toBe(400)
    expect(from).not.toHaveBeenCalled()
    expect(aviso).not.toHaveBeenCalled()
  })

  it('no avisa si falla el alta', async () => {
    insert.mockResolvedValueOnce({ error: { code: 'error' } })
    expect((await enviar(mensura)).status).toBe(500)
    expect(aviso).not.toHaveBeenCalled()
  })
})
