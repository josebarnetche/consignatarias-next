import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { destinatariosPresentacion } from './reglas'

describe('destinatariosPresentacion', () => {
  it('suma a la persona que aceptó desde su correo propio', () => {
    expect(destinatariosPresentacion('productor@campo.com', 'info@firma.com.ar', 'persona.firma@gmail.com')).toEqual([
      'productor@campo.com',
      'info@firma.com.ar',
      'persona.firma@gmail.com',
    ])
  })

  it('si aceptó desde la casilla de la oferta, no la repite', () => {
    expect(destinatariosPresentacion('productor@campo.com', 'info@firma.com.ar', 'INFO@firma.com.ar')).toEqual(['productor@campo.com', 'info@firma.com.ar'])
  })

  it('el motor usa esta lista en la presentación de hacienda', () => {
    const src = readFileSync(join(__dirname, 'motor.ts'), 'utf8').replace(/\r\n/g, '\n')
    expect(src).toContain('para: destinatariosPresentacion(lead.email, of.email, m.de),')
    expect(src).not.toContain('para: [lead.email!, of.email],')
  })
})
