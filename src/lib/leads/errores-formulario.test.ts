import { describe, it, expect } from 'vitest'
import { emailConForma, errorDeRespuesta } from './errores-formulario'

describe('errorDeRespuesta', () => {
  it('traduce el 400 genérico de zod por email al campo email', () => {
    const r = errorDeRespuesta(400, { error: 'Datos inválidos', details: { email: ['Email inválido'] } })
    expect(r.campo).toBe('email')
    expect(r.mensaje).toMatch(/email/i)
    expect(r.mensaje).not.toMatch(/Datos inválidos/)
  })

  it('nunca muestra "Datos inválidos" aunque el campo no esté mapeado', () => {
    const r = errorDeRespuesta(400, { error: 'Datos inválidos', details: { zona: ['x'] } })
    expect(r.mensaje).not.toMatch(/Datos inválidos/)
    expect(r.campo).toBe('envio')
  })

  it('deja pasar los 400 propios del servidor, ya escritos en castellano', () => {
    expect(errorDeRespuesta(400, { error: 'El CUIT no es válido' })).toEqual({
      mensaje: 'El CUIT no es válido',
      campo: 'cuit',
    })
    expect(errorDeRespuesta(400, { error: 'Dejanos un teléfono o email para que te contacten' }).campo).toBe(
      'contacto',
    )
  })

  it('explica el límite de envíos (429) sin jerga', () => {
    const r = errorDeRespuesta(429, { error: 'Too many requests' })
    expect(r.campo).toBe('envio')
    expect(r.mensaje).toMatch(/varias consultas/)
  })

  it('un 500 o un cuerpo ilegible da un mensaje para reintentar', () => {
    expect(errorDeRespuesta(500, null).campo).toBe('envio')
    expect(errorDeRespuesta(500, 'html').mensaje).toMatch(/Probá de nuevo/)
  })
})

describe('emailConForma', () => {
  it('acepta un email común y rechaza los incompletos', () => {
    expect(emailConForma('juan@gmail.com')).toBe(true)
    expect(emailConForma(' juan@gmail.com ')).toBe(true)
    expect(emailConForma('juan@gmail')).toBe(false)
    expect(emailConForma('juan gmail.com')).toBe(false)
    expect(emailConForma('')).toBe(false)
  })
})
