import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  SUBCAT_MAP,
  fechaObjetivoArg,
  guardaDolarEnVivo,
  hayRuedaReciente,
  parseDetallado,
  ruedasAPedir,
  ruedasDeLaVentana,
} from './mag-detallado'

const fixture = (f: string) => readFileSync(join(__dirname, '__fixtures__', 'mag-detallado', f), 'utf8')

describe('parseDetallado (HTML real de haciinfo000502)', () => {
  it('lee las 18 subcategorías del 01-12-2026 (el lector viejo leía 11)', () => {
    const filas = parseDetallado(fixture('haciinfo000502-2026-12-01.html'), '2026-12-01')
    expect(filas).toHaveLength(18)
    expect(new Set(filas.map((f) => f.subcategory))).toEqual(new Set(Object.keys(SUBCAT_MAP)))
  })

  it('lee las 18 del 15-12-2026 (el lector viejo leía 11)', () => {
    expect(parseDetallado(fixture('haciinfo000502-2026-12-15.html'), '2026-12-15')).toHaveLength(18)
  })

  it('toma la primera fila de cada grupo, que viene con <BR> antes de la etiqueta', () => {
    const filas = parseDetallado(fixture('haciinfo000502-2026-12-01.html'), '2026-12-01')
    const nov = filas.find((f) => f.subcategory === 'NOVILLOS Esp.Joven + 430')
    expect(nov).toMatchObject({
      date: '2026-12-01',
      category_group: 'novillos',
      weight_threshold: 'esp_joven_plus_430',
      price_min: 3300,
      price_max: 4500,
      price_avg: 4096.513,
      price_median: 4200,
      head_count: 1095,
      total_amount: 2184383500,
      total_kgs: 533230,
      kg_avg: 487,
    })
  })

  it('una página sin tabla no da filas', () => {
    expect(parseDetallado('<HTML><BODY>Sin datos</BODY></HTML>', '2026-12-13')).toEqual([])
  })
})

describe('fechaObjetivoArg', () => {
  it('la corrida del lunes que GitHub larga 00:28 ART del martes lee el lunes', () => {
    // 22-12-2026 03:28 UTC = 00:28 ART del martes 22
    expect(fechaObjetivoArg(new Date('2026-12-22T03:28:55Z'))).toBe('2026-12-21')
  })

  it('a las 11:59 ART todavía toma el día anterior', () => {
    expect(fechaObjetivoArg(new Date('2026-12-22T14:59:00Z'))).toBe('2026-12-21')
  })

  it('desde el mediodía ART toma el mismo día', () => {
    expect(fechaObjetivoArg(new Date('2026-12-22T15:00:00Z'))).toBe('2026-12-22')
    // el horario agendado: 22:37 UTC = 19:37 ART
    expect(fechaObjetivoArg(new Date('2026-12-22T22:37:00Z'))).toBe('2026-12-22')
  })

  it('cruza el cambio de mes', () => {
    expect(fechaObjetivoArg(new Date('2026-12-01T05:00:00Z'))).toBe('2026-11-30')
  })
})

describe('ruedasDeLaVentana', () => {
  const inmag = [
    { date: '2026-12-09', head_count: 11294, inmag_calculated: true },
    { date: '2026-12-10', head_count: 3373, inmag_calculated: true }, // jueves
    { date: '2026-12-14', head_count: 3675, inmag_calculated: true }, // lunes
    { date: '2026-12-21', head_count: 260, inmag_calculated: false },
    { date: '2026-12-08', head_count: 0, inmag_calculated: false },
    { date: '2026-11-30', head_count: 36, inmag_calculated: false },
  ]

  it('toma los días con hacienda vendida, cualquiera sea el día de la semana', () => {
    expect(ruedasDeLaVentana(inmag, '2026-12-01', '2026-12-21')).toEqual([
      '2026-12-09',
      '2026-12-10',
      '2026-12-14',
      '2026-12-21',
    ])
  })

  it('respeta los bordes de la ventana', () => {
    expect(ruedasDeLaVentana(inmag, '2026-12-10', '2026-12-14')).toEqual(['2026-12-10', '2026-12-14'])
  })
})

describe('ruedasAPedir', () => {
  it('pide las ruedas que faltan o están incompletas en la base', () => {
    const enBase = new Map([
      ['2026-12-09', 0],
      ['2026-12-11', 10],
      ['2026-12-15', 18],
    ])
    expect(
      ruedasAPedir(['2026-12-09', '2026-12-10', '2026-12-11', '2026-12-15'], enBase),
    ).toEqual(['2026-12-09', '2026-12-10', '2026-12-11'])
  })

  it('no pide nada si la ventana está completa', () => {
    expect(ruedasAPedir(['2026-12-15'], new Map([['2026-12-15', 18]]))).toEqual([])
  })
})

describe('hayRuedaReciente', () => {
  it('un fin de semana sin rueda no es error', () => {
    expect(hayRuedaReciente(['2026-12-18'], '2026-12-21')).toBe(true)
  })

  it('cinco días seguidos sin rueda sí lo es', () => {
    expect(hayRuedaReciente(['2026-12-11'], '2026-12-17')).toBe(false)
  })
})

describe('guardaDolarEnVivo', () => {
  const ahora = new Date('2026-12-28T06:16:45Z') // 03:16 ART: el cron leería el 27-12
  it('guarda en la corrida programada, sin fecha pedida', () => {
    expect(guardaDolarEnVivo(null, ahora)).toBe(true)
  })
  it('guarda si la fecha pedida es la que el cron leería hoy', () => {
    expect(guardaDolarEnVivo('2026-12-27', ahora)).toBe(true)
  })
  it('no guarda en una recarga de un día viejo (caso real del 28-12-2026)', () => {
    expect(guardaDolarEnVivo('2026-11-11', ahora)).toBe(false)
    expect(guardaDolarEnVivo('2026-09-01', ahora)).toBe(false)
  })
})
