import { describe, expect, it } from 'vitest'
import serie from '../../../scripts/monthly-report/cache/externa-exportaciones-carne-bovina-destinos.json'
import { resumenExportaciones, type Punto } from './exportaciones'
import { CUPO_CHINA, OTROS_CUPOS, ultimoAvisoChina } from './cupos'
import { novedades } from './novedades'
import { LIMITROFES, PROVINCIAS, pasosDesde, plantasCerca } from './cerca'
import { plantasCompradoras, plantasPorProvincia } from './compradoras'
import { PROVINCIAS_NEA, todasLasPlantas } from './plantas-habilitadas'

describe('exportaciones (INDEC)', () => {
  const puntos = (serie as unknown as { puntos: Punto[] }).puntos
  const r = resumenExportaciones()

  it('las filas suman el total, en el mes y en el acumulado', () => {
    const suma = (k: 'mesT' | 'acumT' | 'acumUsdM') => r.filas.reduce((s, f) => s + f[k], 0)
    expect(Math.abs(suma('mesT') - r.total.mesT)).toBeLessThan(1)
    expect(Math.abs(suma('acumT') - r.total.acumT)).toBeLessThan(5)
    expect(Math.abs(suma('acumUsdM') - r.total.acumUsdM)).toBeLessThan(1)
  })

  it('reproduce octubre de 2026', () => {
    const oct = resumenExportaciones(puntos.filter((p) => p.periodo <= '2026-10'))
    expect(oct.periodo).toBe('2026-10')
    expect(Math.round(oct.total.mesT)).toBe(76097)
    expect(Math.round(oct.total.acumT)).toBe(626517)
    expect(oct.filas[0].id).toBe('china')
    expect(Math.round(oct.filas[0].acumT)).toBe(394845)
    expect(oct.filas.at(-1)!.id).toBe('reservado')
  })

  it('un mes faltante corta en vez de contar como cero', () => {
    expect(() => resumenExportaciones(puntos.filter((p) => p.periodo !== '2026-03' && p.periodo <= '2026-10'))).toThrow(
      /Falta 2026-3/,
    )
  })
})

describe('cupos', () => {
  it('China: el mayor umbral del año, y null (no cero) si no hay aviso leído', () => {
    expect(ultimoAvisoChina(2026)?.umbral).toBe(80)
    expect(ultimoAvisoChina(2030)).toBeNull()
    expect(CUPO_CHINA.toneladas).toEqual({ 2026: 511_000, 2027: 521_000, 2028: 532_000 })
  })
  it('todo cupo tiene fuente', () => {
    for (const c of OTROS_CUPOS) expect(c.fuentes.length, c.id).toBeGreaterThan(0)
  })
})

describe('novedades', () => {
  const fichas = novedades()

  it('cada una contesta las tres preguntas, con fuente y fechas, de la más nueva a la más vieja', () => {
    for (const f of fichas) {
      expect(f.queCambio && f.aQuienLeToca && f.queMirar, f.id).toBeTruthy()
      expect(f.fecha).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(f.leido).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(f.fuentes.length, f.id).toBeGreaterThan(0)
      for (const s of f.fuentes) expect(s.url).toMatch(/^https:\/\//)
    }
    expect(new Set(fichas.map((f) => f.id)).size).toBe(fichas.length)
    expect(fichas.map((f) => f.fecha)).toEqual(fichas.map((f) => f.fecha).sort().reverse())
  })

  it('ninguna nombra a una empresa de la base de plantas', () => {
    const texto = fichas
      .map((f) => [f.titulo, f.queCambio, f.aQuienLeToca, f.queMirar].join(' '))
      .join(' ')
      .toUpperCase()
    for (const p of todasLasPlantas())
      for (const nombre of [p.titular_senasa, p.nombre_registro_destino])
        if (nombre) expect(texto.includes(nombre.toUpperCase()), nombre).toBe(false)
  })
})

describe('plantas cerca', () => {
  const plantas = plantasCompradoras()

  it('los límites son recíprocos y conectan las 24 jurisdicciones', () => {
    expect(PROVINCIAS).toHaveLength(24)
    for (const [a, vecinas] of Object.entries(LIMITROFES))
      for (const b of vecinas) expect(LIMITROFES[b], `${a}-${b}`).toContain(a)
    for (const p of PROVINCIAS) expect(pasosDesde(p).size).toBe(24)
  })

  it('toda provincia de la base está en el mapa de límites', () => {
    for (const p of plantas) expect(PROVINCIAS).toContain(p.provincia)
  })

  it('si la provincia no tiene, lo avisa y muestra las más cercanas', () => {
    for (const p of PROVINCIAS_NEA) expect(plantasCerca(plantas, p, null).enLaProvincia).toBe(false)
    expect(plantasCerca(plantas, 'CORRIENTES', 'China').provincias).toEqual(['ENTRE RIOS', 'SANTA FE'])
    expect(plantasCerca(plantas, 'MISIONES', 'China').provincias).toEqual(['ENTRE RIOS', 'SANTA FE'])
    expect(plantasCerca(plantas, 'SANTA FE', 'China').provincias).toEqual(['SANTA FE'])
  })

  it('sin faena vacuna activa, o suspendida en el destino, no sale', () => {
    expect(plantas.some((p) => p.nro === '1974')).toBe(false)
    for (const p of todasLasPlantas())
      for (const h of p.habilitaciones)
        if (h.estado === 'suspendida' && h.especie === 'bovina')
          expect(plantas.find((x) => x.nro === p.nro_oficial)?.destinos ?? []).not.toContain(h.destino)
  })

  it('el conteo por provincia suma todas las plantas', () => {
    expect(plantas.length).toBeGreaterThan(40)
    expect(plantasPorProvincia(plantas).reduce((s, f) => s + f.total, 0)).toBe(plantas.length)
  })
})
