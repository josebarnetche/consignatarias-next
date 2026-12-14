import { describe, it, expect } from 'vitest'
import { periodoCubierto, enterpriseAplicado, sinMails } from './rebill-reconciliar'

const PAGO = '2026-12-01T12:00:00Z'

describe('periodoCubierto', () => {
  it('sin fila o con el período anterior: hay que otorgar', () => {
    expect(periodoCubierto(null, PAGO)).toBe(false)
    expect(periodoCubierto({ status: 'active', current_period_end: '2026-12-02T12:00:00Z' }, PAGO)).toBe(false)
  })
  it('ya otorgado por el webhook, o cancelado después de pagar: no se toca', () => {
    expect(periodoCubierto({ status: 'active', current_period_end: '2026-12-31T12:00:00Z' }, PAGO)).toBe(true)
    expect(periodoCubierto({ status: 'cancelled', current_period_end: '2026-12-31T12:00:00Z' }, PAGO)).toBe(true)
  })
  it('una baja en febrero no se reactiva: el mes del webhook tiene 28 días', () => {
    expect(periodoCubierto({ status: 'cancelled', current_period_end: '2027-03-02T14:00:00Z' }, '2027-02-02T14:00:00Z')).toBe(true)
  })
  it('una fila impaga no cubre', () => {
    expect(periodoCubierto({ status: 'past_due', current_period_end: '2026-12-31T12:00:00Z' }, PAGO)).toBe(false)
  })
})

describe('enterpriseAplicado', () => {
  const fila = { api_tier: 'none', api_tier_activated_at: null, api_tier_cancelled_at: null }
  it('cliente nuevo: hay que otorgar', () => {
    expect(enterpriseAplicado(null, 'starter', PAGO)).toBe(false)
    expect(enterpriseAplicado(fila, 'starter', PAGO)).toBe(false)
  })
  it('un pago viejo no pisa un plan activado después ni revive una cancelación', () => {
    expect(enterpriseAplicado({ ...fila, api_tier: 'growth', api_tier_activated_at: '2026-12-02T00:00:00Z' }, 'starter', PAGO)).toBe(true)
    expect(enterpriseAplicado({ ...fila, api_tier_cancelled_at: '2026-12-02T00:00:00Z' }, 'starter', PAGO)).toBe(true)
  })
  it('volvió a pagar después de cancelar: hay que otorgar', () => {
    expect(enterpriseAplicado({ ...fila, api_tier_activated_at: '2026-10-01T00:00:00Z', api_tier_cancelled_at: '2026-11-01T00:00:00Z' }, 'starter', PAGO)).toBe(false)
  })
})

describe('sinMails', () => {
  it('tapa el mail en el error de entrega y en el de la base', () => {
    expect(sinMails('Resend rechazó entrega del informe x a comprador+1@example.com: validation_error'))
      .toBe('Resend rechazó entrega del informe x a [mail]: validation_error')
    expect(sinMails('Key (producto_slug, email)=(x, comprador@example.com) already exists.'))
      .toBe('Key (producto_slug, email)=(x, [mail]) already exists.')
  })
  it('no toca un error sin mails', () => {
    expect(sinMails('enterprise sin userId o api_tier válido')).toBe('enterprise sin userId o api_tier válido')
  })
})
