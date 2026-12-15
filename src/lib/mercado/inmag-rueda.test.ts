import { describe, expect, it } from 'vitest'
import { inmagVsRueda } from './inmag-rueda'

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
