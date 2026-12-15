import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  FECHA_BASE,
  PROVINCIAS_NEA,
  esVigenteQueFaenaVacunos,
  habilitacion,
  lineaFuente,
  motivoPublicado,
  plantaPorNroOficial,
  plantasDeFicha,
  plantasHabilitadas,
  resumenHabilitaciones,
  textoHabilitacion,
  todasLasPlantas,
  vigentesQueFaenanVacunos,
} from './plantas-habilitadas'

describe('base de plantas habilitadas (lectura del 14-12-2026)', () => {
  it('es la lectura del 14-12-2026', () => {
    expect(FECHA_BASE).toBe('2026-12-14')
  })

  it('China, carne vacuna: 71 registradas, 66 vigentes y 5 suspendidas; Japón: 5', () => {
    const r = resumenHabilitaciones()
    expect(r.chinaVacuna).toBe(71)
    expect(r.chinaVacunaVigentes).toBe(66)
    expect(r.chinaVacunaSuspendidas).toBe(5)
    expect(r.japon).toBe(5)
    expect(plantasHabilitadas({ destino: 'China', especie: 'bovina', estado: 'suspendida' }).map((p) => p.nro_oficial))
      .toEqual(['2025', '2075', '2082', '2550', '4325'])
  })

  it('39 vigentes para China faenan vacunos', () => {
    expect(vigentesQueFaenanVacunos()).toHaveLength(39)
    expect(resumenHabilitaciones().chinaVacunaVigentesQueFaenan).toBe(39)
  })

  it('el número oficial es la clave: no hay duplicados', () => {
    const nros = todasLasPlantas().map((p) => p.nro_oficial)
    expect(new Set(nros).size).toBe(nros.length)
    expect(plantaPorNroOficial('02082')?.nro_oficial).toBe('2082')
    expect(plantaPorNroOficial(1301)?.nro_oficial).toBe('1301')
    expect(plantaPorNroOficial('999999')).toBeNull()
  })

  it('Arre Beef Escobar (1301, vigente) y Pérez Millán (2082, suspendida) salen por separado aunque compartan CUIT', () => {
    const escobar = plantaPorNroOficial('1301')!
    const perezMillan = plantaPorNroOficial('2082')!
    expect(escobar.cuit).toBe(perezMillan.cuit)
    expect(habilitacion(escobar, 'China', 'bovina')?.estado).toBe('vigente')
    expect(habilitacion(perezMillan, 'China', 'bovina')?.estado).toBe('suspendida')

    // La ficha del CUIT muestra las dos, cada una con su estado, aunque el padrón de SENASA
    // por CUIT sólo guarde una (la 2082).
    const enFicha = plantasDeFicha(escobar.cuit!, '2082')
    expect(enFicha.map((p) => p.nro_oficial)).toEqual(['2082', '1301'])
    // Escobar es despostada (ciclo II, sin faena) y Pérez Millán está suspendida: ninguna es
    // compradora de hacienda para China hoy, cada una por su propio motivo.
    expect(escobar.tipo_planta).toBe('elaboración o despostada')
    expect(esVigenteQueFaenaVacunos(escobar)).toBe(false)
    expect(esVigenteQueFaenaVacunos(perezMillan)).toBe(false)
    expect(plantasHabilitadas({ destino: 'China', estado: 'vigente' }).map((p) => p.nro_oficial)).toContain('1301')
    expect(plantasHabilitadas({ destino: 'China', estado: 'vigente' }).map((p) => p.nro_oficial)).not.toContain('2082')
  })

  it('Brekan (1974) está vigente en China pero no aparece como compradora de hacienda', () => {
    const brekan = plantaPorNroOficial('1974')!
    expect(habilitacion(brekan, 'China', 'bovina')?.estado).toBe('vigente')
    expect(esVigenteQueFaenaVacunos(brekan)).toBe(false)
    expect(vigentesQueFaenanVacunos().some((p) => p.nro_oficial === '1974')).toBe(false)
  })

  it('Corrientes, Chaco, Formosa y Misiones no tienen plantas habilitadas (ningún destino ni especie)', () => {
    for (const prov of PROVINCIAS_NEA) {
      expect(plantasHabilitadas({ provincia: prov })).toEqual([])
      expect(vigentesQueFaenanVacunos(prov)).toEqual([])
    }
  })

  it('sólo la 2082 tiene motivo de suspensión publicado; el resto va como «motivo no informado»', () => {
    const conMotivo = plantasHabilitadas({ estado: 'suspendida' })
      .flatMap((p) => p.habilitaciones.map((h) => ({ nro: p.nro_oficial, h })))
      .filter(({ h }) => motivoPublicado(h) !== null)
      .map(({ nro }) => nro)
    expect(conMotivo).toEqual(['2082'])
  })

  it('Fridevi (2534) es la única vigente para China (vacuna) que también está en la lista de Japón', () => {
    const ambas = plantasHabilitadas({ destino: 'Japón' }).filter(
      (p) => habilitacion(p, 'China', 'bovina')?.estado === 'vigente',
    )
    expect(ambas.map((p) => p.nro_oficial)).toEqual(['2534'])
  })

  it('cada habilitación lleva fuente y fecha', () => {
    for (const p of todasLasPlantas()) {
      for (const h of p.habilitaciones) {
        expect(h.fuente).toMatch(/^https:\/\//)
        expect(h.consultado).toBe('2026-12-14')
      }
    }
    const fridevi = plantaPorNroOficial('2534')!
    expect(lineaFuente(habilitacion(fridevi, 'China', 'bovina')!)).toBe('Aduana de China (CIFER), leído el 14-12-2026')
    expect(lineaFuente(habilitacion(fridevi, 'Japón')!)).toBe('MAFF de Japón, listado del 30-11-2026, leído el 14-12-2026')
  })

  it('el texto dice «habilitada», nunca «exporta»', () => {
    for (const p of todasLasPlantas()) {
      for (const h of p.habilitaciones) {
        expect(textoHabilitacion(h)).not.toMatch(/export/i)
      }
    }
    expect(textoHabilitacion(habilitacion(plantaPorNroOficial('1301')!, 'China', 'bovina')!)).toBe(
      'Habilitada para China · carne vacuna',
    )
  })

  it('el JSON del repo (público) no trae emails, teléfonos ni domicilios', () => {
    const raw = readFileSync(resolve(__dirname, '../data/frigorificos-exportadores.json'), 'utf8')
    expect(raw).not.toMatch(/@/)
    expect(raw).not.toMatch(/"(direccion|domicilio|telefono|email|address|phone)"/i)
    expect(raw).not.toMatch(/\b(calle|ruta|km\.?|av\.|avenida)\s+\d/i)
    // CUIT de personas humanas (20/23/24/27): sólo sociedades
    for (const p of todasLasPlantas()) {
      if (p.cuit) expect(p.cuit).toMatch(/^3[034]\d{9}$/)
    }
  })
})
