import { describe, it, expect } from 'vitest'
import { celdasEstacionales } from './estacionalidad-usd'
import type { Estacionalidad } from '@/lib/mercado/senales'

describe('celdasEstacionales', () => {
  it('pasa cada razón a una celda año × mes, con el color centrado en 1,00', () => {
    const e = {
      indicePorMes: [],
      mesConsultado: null,
      aniosBase: 1,
      nota: '',
      razones: [
        { ym: '2024-03', razon: 1.1 },
        { ym: '2024-10', razon: 0.95 },
        { ym: '2024-06', razon: 1 },
      ],
    } satisfies Estacionalidad
    const c = celdasEstacionales(e)
    expect(c[0]).toMatchObject({ year: 2024, month: 3, value: 1.1 })
    expect(c[0].zScore).toBeCloseTo(2)
    expect(c[1].zScore).toBeCloseTo(-1)
    expect(c[2].zScore).toBeCloseTo(0)
  })
})
