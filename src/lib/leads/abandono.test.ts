import { describe, it, expect } from 'vitest'
import { camposCompletos, campoCambiado } from './abandono'

describe('camposCompletos', () => {
  it('devuelve solo los nombres de los campos con algo escrito, en orden', () => {
    expect(
      camposCompletos({ categoria: 'novillos', cabezas: '', provincia: 'Corrientes', nombre: '  ', email: 'a@b.c' }),
    ).toEqual(['categoria', 'provincia', 'email'])
  })

  it('nunca devuelve valores: solo claves', () => {
    const r = camposCompletos({ email: 'juan@gmail.com', telefono: '3794000000' })
    expect(r.join(',')).not.toMatch(/gmail|3794/)
  })
})

describe('campoCambiado', () => {
  it('detecta el campo que cambió', () => {
    expect(campoCambiado({ nombre: 'Ju', email: '' }, { nombre: 'Juan', email: '' })).toBe('nombre')
  })

  it('devuelve null si nada cambió', () => {
    const c = { nombre: 'Juan', email: '' }
    expect(campoCambiado(c, { ...c })).toBeNull()
  })
})
