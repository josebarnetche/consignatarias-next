import { describe, expect, it } from 'vitest'
import { deLaProvincia, normalizarProvincia } from './campos-provincia'

describe('campos de una provincia', () => {
  it('iguala la provincia como venga escrita', () => {
    expect(normalizarProvincia('SANTA FE')).toBe('santa fe')
    expect(normalizarProvincia('entre rios')).toBe(normalizarProvincia('Entre Ríos'))
    expect(normalizarProvincia('Provincia de Córdoba')).toBe('cordoba')
  })

  it('filtra solo los de esa provincia', () => {
    const campos = [{ id: 1, provincia: 'SANTA FE' }, { id: 2, provincia: 'Santa Cruz' }, { id: 3, provincia: 'santa fe ' }, { id: 4, provincia: null }]
    expect(deLaProvincia(campos, 'Santa Fe').map((c) => c.id)).toEqual([1, 3])
  })
})
