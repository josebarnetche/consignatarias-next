import { describe, expect, it } from 'vitest'
import { AVISO_CONTACTO, ocultarContacto, sinContacto } from './campos-contacto'

describe('ocultarContacto', () => {
  it('tapa celulares escritos de distintas formas', () => {
    for (const t of ['Llamar al 3794 123456', 'WhatsApp +54 9 379 412-3456', 'cel (0379) 15-4123456', 'tel 3794123456'])
      expect(ocultarContacto(t)).toEqual({ texto: expect.stringContaining(AVISO_CONTACTO), oculto: true })
  })

  it('tapa correos y enlaces de WhatsApp', () => {
    expect(sinContacto('Escribir a dueno.campo@gmail.com')).toBe(`Escribir a ${AVISO_CONTACTO}`)
    expect(sinContacto('Mensaje a https://wa.me/5493794123456')).toBe(`Mensaje a ${AVISO_CONTACTO}`)
  })

  it('no toca hectáreas, precios, años ni distancias', () => {
    const t = '1.150 ha, 2 potreros, a 25 km de Mercedes. US$ 3.500/ha. Alambrado 2019. Capacidad 450 cabezas.'
    expect(ocultarContacto(t)).toEqual({ texto: t, oculto: false })
  })

  it('vacío o nulo queda igual', () => {
    expect(ocultarContacto(null)).toEqual({ texto: null, oculto: false })
    expect(ocultarContacto('')).toEqual({ texto: '', oculto: false })
  })
})
