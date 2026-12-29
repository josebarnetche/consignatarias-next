import { describe, expect, it } from 'vitest'
import { mismoPedido } from './triage'

describe('mismoPedido: cuándo dos consultas de la misma persona son repetidas', () => {
  const base = { category: 'novillos', head_count: 45, province: 'La Pampa', zona: 'Victorica' }

  it('el mismo pedido enviado dos veces es uno', () => {
    expect(mismoPedido(base, { ...base })).toBe(true)
    expect(mismoPedido(base, { ...base, province: 'LA PAMPA', category: 'Novillos' })).toBe(true)
  })

  it('otra categoría, otras cabezas u otra zona es otro pedido', () => {
    expect(mismoPedido(base, { ...base, category: 'vaquillonas' })).toBe(false)
    expect(mismoPedido(base, { ...base, head_count: 120 })).toBe(false)
    expect(mismoPedido(base, { ...base, province: 'Córdoba' })).toBe(false)
    expect(mismoPedido(base, { ...base, zona: 'General Pico' })).toBe(false)
  })

  it('un dato que falta en uno de los dos no los distingue', () => {
    expect(mismoPedido(base, { category: 'novillos', head_count: null, province: 'La Pampa', zona: null })).toBe(true)
    expect(mismoPedido({}, base)).toBe(true)
  })
})
