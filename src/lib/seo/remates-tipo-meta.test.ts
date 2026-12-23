import { describe, expect, it } from 'vitest'
import { mesesDeLosProximos, metaRematesTipo, provinciasPrincipales } from './remates-tipo-meta'

const r = (date: string, province: string) => ({ date, province })
const INVERNADA = { name: 'invernada', displayName: 'Invernada' }

describe('title y description de /remates/tipo/[tipo]', () => {
  it('el title dice cuántos remates hay y de qué meses, no el mes del render', () => {
    const proximos = [r('2027-01-08', 'Corrientes'), r('2027-01-15', 'Buenos Aires'), r('2027-02-03', 'Corrientes'), r('2027-03-01', 'Entre Ríos')]
    const { title } = metaRematesTipo(INVERNADA, proximos)
    expect(title).toBe('Remates de invernada: 4 próximos (enero y febrero 2027)')
    expect(title.length).toBeLessThanOrEqual(65)
  })

  it('los meses que cruzan el año llevan cada uno su año', () => {
    expect(mesesDeLosProximos([r('2027-01-02', 'X'), r('2026-12-28', 'X')])).toBe('diciembre 2026 y enero 2027')
    expect(mesesDeLosProximos([r('2027-01-02', 'X')])).toBe('enero 2027')
  })

  it('la description nombra las provincias con más remates y no inventa cabezas', () => {
    const proximos = [r('2027-01-08', 'Corrientes'), r('2027-01-09', 'Corrientes'), r('2027-01-10', 'Entre Ríos'), r('2027-01-11', 'Buenos Aires'), r('2027-01-12', 'Buenos Aires'), r('2027-01-13', 'La Pampa')]
    expect(provinciasPrincipales(proximos)).toEqual(['Buenos Aires', 'Corrientes', 'Entre Ríos'])
    const { description } = metaRematesTipo(INVERNADA, proximos)
    expect(description).toContain('6 remates de invernada programados, sobre todo en Buenos Aires, Corrientes y Entre Ríos.')
    expect(description).not.toMatch(/cabezas/)
    expect(description.length).toBeLessThanOrEqual(160)
  })

  it('sin remates próximos no promete un número', () => {
    const { title, description } = metaRematesTipo(INVERNADA, [])
    expect(title).toBe('Remates de invernada en Argentina: calendario')
    expect(description).not.toMatch(/\d/)
  })

  it('las provincias del calendario (mayúsculas, sin tildes) salen bien escritas', () => {
    const proximos = [r('2026-12-28', 'CORDOBA'), r('2027-01-04', 'CORDOBA'), r('2027-01-05', 'ENTRE RIOS'), r('2027-01-06', 'BUENOS AIRES')]
    const { title, description } = metaRematesTipo(INVERNADA, proximos)
    expect(title).toBe('Remates de invernada: 4 próximos (diciembre 2026 y enero 2027)')
    expect(title.length).toBeLessThanOrEqual(65)
    expect(description).toContain('sobre todo en Córdoba, Buenos Aires y Entre Ríos.')
  })

  it('tipos con nombre en singular se pluralizan', () => {
    expect(metaRematesTipo({ name: 'general', displayName: 'Generales' }, [r('2027-01-08', 'Salta')]).title).toBe('Remates de generales: 1 próximo (enero 2027)')
  })
})
