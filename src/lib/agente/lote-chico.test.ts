import { describe, expect, it } from 'vitest'
import * as M from './mensajes'
import { esExenta } from './tope'

// Datos inventados: no son de ningún lead.
const datos = { cabezas: 10, categoria: 'novillos', zona: 'Localidad Ejemplo', provincia: 'Córdoba' }

describe('loteChico', () => {
  it('dice que no y por qué, sin prometer nada más', () => {
    const c = M.loteChico({ leadId: 12, nombre: 'Persona Ejemplo', lado: 'vende', datos, minimo: 40 })
    expect(c.asunto).toContain('Ref. C-12')
    expect(c.texto).toMatch(/^Hola Persona,/)
    expect(c.texto).toContain('10 novillos en Localidad Ejemplo, Córdoba')
    expect(c.texto).toContain('desde 40 cabezas')
    expect(c.texto).toContain('/remates')
    expect(c.texto).not.toMatch(/te (vamos a )?(contactar|avisar|llamar)|te avisamos/i)
  })
  it('a quien compra le habla de comprar', () => {
    expect(M.loteChico({ leadId: 1, nombre: null, lado: 'compra', datos, minimo: 40 }).texto).toContain('Para comprar esta cantidad')
  })
  it('no espera el tope diario: el caso ya quedó cerrado y se perdería', () => {
    expect(esExenta('lote_chico')).toBe(true)
  })
})
