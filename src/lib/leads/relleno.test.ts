import { describe, it, expect } from 'vitest'
import { contactoDeRelleno, triageLead } from './triage'

/**
 * Los rellenos son los que cruzó el parte de El Ovejero del 21-12-2026. Los
 * contactos «reales» de abajo son inventados con la forma de los que entran.
 */
describe('contactoDeRelleno', () => {
  it('marca los tres rellenos vistos', () => {
    expect(contactoDeRelleno('aaa@aaa.aaa', null)).toMatch(/relleno/)
    expect(contactoDeRelleno('1@memo.com', null)).toMatch(/relleno/)
    expect(contactoDeRelleno(null, '1111111111')).toMatch(/teléfono de relleno/)
  })

  it('marca la escalera de números', () => {
    expect(contactoDeRelleno(null, '1234567890')).toMatch(/correlativos/)
  })

  it('no marca contactos con forma real', () => {
    expect(contactoDeRelleno('productor.ejemplo@gmail.com', '3773 412345')).toBeNull()
    expect(contactoDeRelleno('agro.ejemplo@hotmal.com', null)).toBeNull() // tipeo, no relleno
    expect(contactoDeRelleno('ana@campo.com.ar', '+54 9 3773 41-2345')).toBeNull()
  })

  it('no se confunde con teléfonos cortos o vacíos', () => {
    expect(contactoDeRelleno(null, '111')).toBeNull()
    expect(contactoDeRelleno('', '')).toBeNull()
  })
})

describe('triageLead con contacto de relleno', () => {
  it('manda a revisión un lead completo con email de relleno', () => {
    const r = triageLead({
      intent: 'comprar',
      province: 'Córdoba',
      headCount: 70,
      email: 'aaa@aaa.aaa',
    })
    expect(r.status).toBe('needs_review')
    expect(r.motivo).toMatch(/relleno/)
  })

  it('deja pasar el mismo lead con contacto real', () => {
    const r = triageLead({
      intent: 'comprar',
      province: 'Córdoba',
      headCount: 70,
      email: 'productor.ejemplo@gmail.com',
      phone: '3511234567',
    })
    expect(r.status).toBe('new')
  })
})
