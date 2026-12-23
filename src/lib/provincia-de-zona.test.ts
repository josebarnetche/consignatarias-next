import { describe, it, expect } from 'vitest'
import { provinciasDeZona, controlarProvincia, slugProvincia } from './provincia-de-zona'

/** El caso real del 21-12-2026 y los que NO tienen que dispararse. */
describe('provinciasDeZona', () => {
  it('Saladas es de Corrientes', () => {
    expect(provinciasDeZona('Saladas')).toEqual(['Corrientes'])
  })

  it('Mercedes está en varias provincias', () => {
    const p = provinciasDeZona('Mercedes')
    expect(p).toContain('Corrientes')
    expect(p).toContain('Buenos Aires')
  })

  it('prueba cada parte de «localidad, partido»', () => {
    expect(provinciasDeZona('Irene, Coronel Dorrego')).toEqual(['Buenos Aires'])
  })

  it('una localidad de Corrientes que no es departamento (Bonpland)', () => {
    expect(provinciasDeZona('Bonpland')).toEqual(['Corrientes'])
  })

  it('una zona que no figura devuelve vacío', () => {
    expect(provinciasDeZona('Campo de los Pérez')).toEqual([])
    expect(provinciasDeZona(null)).toEqual([])
  })
})

describe('controlarProvincia', () => {
  it('detecta Saladas cargada como Buenos Aires', () => {
    const c = controlarProvincia('BUENOS AIRES', 'Saladas')
    expect(c.provinciaDeLaZona).toBe('Corrientes')
    expect(c.motivo).toContain('Saladas')
  })

  it('no dice nada si la provincia coincide (sin importar mayúsculas ni acentos)', () => {
    expect(controlarProvincia('CORRIENTES', 'saladas').motivo).toBeNull()
  })

  it('no dice nada con un nombre que está en varias provincias', () => {
    expect(controlarProvincia('Chaco', 'Mercedes').motivo).toBeNull()
  })

  it('no dice nada si la zona no figura en el padrón', () => {
    expect(controlarProvincia('Buenos Aires', 'Isla del Delta').motivo).toBeNull()
  })

  it('el slug coincide con el origen de las páginas de provincia', () => {
    expect(`prov-${slugProvincia('Corrientes')}`).toBe('prov-corrientes')
    expect(slugProvincia('Entre Ríos')).toBe('entre-rios')
  })
})
