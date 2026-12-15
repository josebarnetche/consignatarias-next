import { describe, expect, it } from 'vitest'
import { cierreVsRueda, inmagVsRueda } from './inmag-rueda'

describe('inmagVsRueda', () => {
  it('al día cuando el último INMAG es de la misma rueda', () => {
    expect(inmagVsRueda([{ date: '2026-12-11' }, { date: '2026-12-14' }], '2026-12-14')).toEqual({ fecha: '2026-12-14', alDia: true })
  })

  it('desfasado cuando el tablero es de una rueda posterior (caso 14-12-2026)', () => {
    expect(inmagVsRueda([{ date: '2026-12-10' }, { date: '2026-12-11' }], '2026-12-14')).toEqual({ fecha: '2026-12-11', alDia: false })
  })

  it('sin serie no se da por al día', () => {
    expect(inmagVsRueda([], '2026-12-14')).toEqual({ fecha: null, alDia: false })
    expect(inmagVsRueda(undefined, '2026-12-14')).toEqual({ fecha: null, alDia: false })
  })
})

describe('cierreVsRueda', () => {
  const cat = (d: string) => ({ novillos: { observedDate: d }, vacas: { observedDate: d }, terneros: { observedDate: '2026-10' } })

  it('al día cuando el cierre por categoría es de la rueda del tablero', () => {
    expect(cierreVsRueda(cat('14/12/2026'), '2026-12-14')).toEqual({ fecha: '2026-12-14', alDia: true })
  })

  it('desfasado cuando el tablero es de una rueda posterior (caso 15-12-2026)', () => {
    expect(cierreVsRueda(cat('14/12/2026'), '2026-12-15')).toEqual({ fecha: '2026-12-14', alDia: false })
  })

  it('fechas mezcladas entre categorías no se dan por al día', () => {
    expect(cierreVsRueda({ novillos: { observedDate: '15/12/2026' }, vacas: { observedDate: '14/12/2026' } }, '2026-12-15')).toEqual({ fecha: '2026-12-15', alDia: false })
  })

  it('sin fecha diaria se mantiene el comportamiento anterior', () => {
    expect(cierreVsRueda({ terneros: { observedDate: '2026-10' } }, '2026-12-15')).toEqual({ fecha: null, alDia: true })
    expect(cierreVsRueda(undefined, '2026-12-15')).toEqual({ fecha: null, alDia: true })
  })
})
