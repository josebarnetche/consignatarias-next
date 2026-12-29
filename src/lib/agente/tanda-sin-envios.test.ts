import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { elegirContrapartes, type Candidato } from './contrapartes'
import { refDeOrigen } from './reglas'

const firma = (ref: string, provincia = 'CORDOBA'): Candidato => ({ tipo: 'firma', ref, nombre: ref, email: `${ref}@firma.com.ar`, provincia })
const planta = (ref: string, provincia = 'CORDOBA'): Candidato => ({ tipo: 'frigorifico', ref, nombre: ref, email: `${ref}@planta.com.ar`, provincia, faenaBovina: true, opera: true })

describe('refDeOrigen', () => {
  it('lee el CUIT de la planta de cuya ficha vino la consulta', () => {
    expect(refDeOrigen('frigorifico:30708327162')).toBe('30708327162')
    expect(refDeOrigen('remate:ferias-x')).toBe(null)
    expect(refDeOrigen(null)).toBe(null)
  })
})

describe('elegirContrapartes con planta preferida', () => {
  const datos = { categoria: 'vaquillonas', cabezas: 50, provincia: 'Córdoba' }
  it('la planta de origen va primero aunque sea de una provincia vecina', () => {
    const candidatos = [planta('30500000001'), firma('f1'), planta('30708327162', 'SANTA FE')]
    const r = elegirContrapartes({ lado: 'vende', datos, candidatos, yaConsultados: new Set(), bajas: new Set(), cuantos: 2, preferida: '30708327162' })
    expect(r[0].ref).toBe('30708327162')
  })
  it('sin preferida, el orden es el de siempre', () => {
    const candidatos = [firma('f1'), planta('30500000001')]
    const r = elegirContrapartes({ lado: 'vende', datos, candidatos, yaConsultados: new Set(), bajas: new Set(), cuantos: 2 })
    expect(r.map((c) => c.ref)).toEqual(['30500000001', 'f1'])
  })
  it('la que falló (ya consultada) no se vuelve a elegir', () => {
    const r = elegirContrapartes({ lado: 'vende', datos, candidatos: [firma('f1'), firma('f2')], yaConsultados: new Set(['firma:f1']), bajas: new Set(), cuantos: 1 })
    expect(r.map((c) => c.ref)).toEqual(['f2'])
  })
})

describe('motor: una tanda sin envíos no cuenta', () => {
  const src = readFileSync(join(__dirname, 'motor.ts'), 'utf8').replace(/\r\n/g, '\n')
  it('suma la tanda solo si salió alguna oferta y reemplaza a la que falló', () => {
    expect(src).toContain('} else if (tocaTanda && (enviadas > 0 || dryRun)) {')
    expect(src).toMatch(/if \(!id\) \{\n\s+await db\.from\('agente_ofertas'\)\.delete\(\)\.eq\('id', nueva\.id\)\n[\s\S]{0,200}fallo\(c\)/)
  })
})
