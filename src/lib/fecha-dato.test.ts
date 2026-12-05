import { describe, expect, it } from 'vitest'
import { esFechaSola, fechaDatoCorta } from './fecha-dato'

describe('fecha-dato', () => {
  it('detecta fechas solas', () => {
    expect(esFechaSola('2026-12-04')).toBe(true)
    expect(esFechaSola('2026-12-04T21:00:00Z')).toBe(false)
    expect(esFechaSola(null)).toBe(false)
  })
  it('formatea sin corrimiento de zona (no medianoche UTC)', () => {
    expect(fechaDatoCorta('2026-12-04')).toBe('4/12')
    expect(fechaDatoCorta('2026-12-04', true)).toBe('4/12/2026')
    expect(fechaDatoCorta('2026-01-09')).toBe('9/1')
  })
  it('devuelve null con valores inválidos', () => {
    expect(fechaDatoCorta('2026-13-01')).toBeNull()
    expect(fechaDatoCorta('2026-12-04T00:00:00Z')).toBeNull()
    expect(fechaDatoCorta(undefined)).toBeNull()
  })
})
