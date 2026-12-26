import { describe, expect, it } from 'vitest'
import { getReferenciaPorPeso } from '@/lib/vr'
import { CATEGORIAS_TASADOR, resumenParaConsulta, tasarLote, validarTasacion } from './tasador'

describe('validarTasacion', () => {
  it('acepta un lote normal', () => {
    expect(validarTasacion('vacas', 20, 420)).toBeNull()
  })
  it('rechaza categoría desconocida, cabezas y kilos fuera de rango', () => {
    expect(validarTasacion('caballos', 20, 420)).toBe('categoria')
    expect(validarTasacion('vacas', 0, 420)).toBe('cabezas')
    expect(validarTasacion('vacas', 2.5, 420)).toBe('cabezas')
    expect(validarTasacion('vacas', 100_001, 420)).toBe('cabezas')
    expect(validarTasacion('vacas', 20, 30)).toBe('kg')
    expect(validarTasacion('vacas', 20, 1500)).toBe('kg')
    expect(validarTasacion('vacas', 20, Number.NaN)).toBe('kg')
  })
})

describe('tasarLote', () => {
  it('da el mismo número que la referencia VR que usan la página y el MCP', () => {
    for (const c of CATEGORIAS_TASADOR) {
      const t = tasarLote(c.value, 20, c.kg)
      const ref = getReferenciaPorPeso(c.value, c.kg)
      if (!ref.banda) {
        expect(t.total).toBeNull()
        expect(t.porKg).toBeNull()
        continue
      }
      const kgTot = 20 * c.kg
      expect(t.kgTotales).toBe(kgTot)
      expect(t.total).toEqual({
        conservador: Math.round(ref.banda.p10 * kgTot),
        central: Math.round(ref.banda.mediana * kgTot),
        optimista: Math.round(ref.banda.p90 * kgTot),
      })
      expect(t.total!.conservador).toBeLessThanOrEqual(t.total!.central)
      expect(t.total!.central).toBeLessThanOrEqual(t.total!.optimista)
      expect(t.base).toBe(ref.base)
    }
  })

  it('siempre devuelve los límites de la referencia', () => {
    const t = tasarLote('vacas', 20, 420)
    expect(t.limites.length).toBeGreaterThan(0)
  })
})

describe('resumenParaConsulta', () => {
  it('lleva el lote y el rango, sin datos personales', () => {
    const t = tasarLote('vacas', 20, 420)
    const r = resumenParaConsulta(t)
    expect(r).toContain('20 vacas de 420 kg')
    if (t.total) expect(r).toContain('Rango de hoy')
    else expect(r).toContain('No había referencia')
  })
})

describe('categorías del tasador', () => {
  it('no ofrece terneros: el MAG no los opera y nunca tendrían precio', () => {
    expect(CATEGORIAS_TASADOR.map((c) => c.value)).not.toContain('terneros')
    expect(validarTasacion('terneros', 10, 220)).toBe('categoria')
  })
})
