/**
 * Un lead cuyo correo no recibe no se ofrece a las firmas (v1.278.8). Caso real: la
 * consulta 57 (correo aaa@aaa.aaa) se les ofreció a 7 consignatarias en 28 correos.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CORREO_DEL_LEAD_NO_RECIBE, crearChequeoMx } from './dominios'

const err = (code: string) => Object.assign(new Error(code), { code })

describe('correo del lead que no recibe', () => {
  it('un dominio inexistente (aaa.aaa) no recibe', async () => {
    const tieneMx = crearChequeoMx(async () => {
      throw err('ENOTFOUND')
    })
    expect(await tieneMx('aaa@aaa.aaa')).toBe(false)
  })

  it('un timeout del DNS deja pasar, como antes', async () => {
    const tieneMx = crearChequeoMx(async () => {
      throw err('ETIMEOUT')
    })
    expect(await tieneMx('alguien@campo.com.ar')).toBe(true)
  })

  it('el motor descarta el caso antes de elegir contrapartes', () => {
    const src = readFileSync(join(__dirname, 'motor.ts'), 'utf8').replace(/\r\n/g, '\n')
    const corte = src.indexOf('if (!(await tieneMx(lead.email))) {')
    const descarte = src.indexOf("estado: 'descartado', motivo: CORREO_DEL_LEAD_NO_RECIBE", corte)
    const eleccion = src.indexOf('const cruces = elegirContrapartes(', corte)
    expect(corte).toBeGreaterThan(-1)
    expect(descarte).toBeGreaterThan(corte)
    expect(eleccion).toBeGreaterThan(descarte)
    expect(CORREO_DEL_LEAD_NO_RECIBE).toMatch(/no recibe/)
  })
})
