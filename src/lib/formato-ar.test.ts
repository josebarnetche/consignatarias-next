import { describe, expect, it } from 'vitest'
import { fechaAR, pctAR } from './formato-ar'

describe('formato-ar', () => {
  it('fecha ISO a dd/mm/aaaa sin ceros a la izquierda', () => {
    expect(fechaAR('2026-12-04')).toBe('4/12/2026')
    expect(fechaAR('2026-11-27')).toBe('27/11/2026')
  })
  it('deja pasar lo que no es fecha sola', () => {
    expect(fechaAR('7/12/2026')).toBe('7/12/2026')
  })
  it('porcentaje con coma decimal, espacio y signo', () => {
    expect(pctAR(1.7)).toBe('+1,7 %')
    expect(pctAR(-0.456)).toBe('−0,5 %')
    expect(pctAR(0)).toBe('0,0 %')
    expect(pctAR(-0.04)).toBe('0,0 %')
  })
})
