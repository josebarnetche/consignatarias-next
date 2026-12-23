import { describe, it, expect } from 'vitest'
import {
  clasificarResultado,
  dominioEmail,
  emailParaRegistro,
  esMetodo,
  hashEmail,
  ipValida,
  leerOrigen,
  mascaraEmail,
  normalizarEmail,
  sanearCodigo,
} from './login-intentos'

describe('normalizarEmail', () => {
  it('saca espacios y pasa a minúsculas', () => {
    expect(normalizarEmail('  Fulano@Ejemplo.COM ')).toBe('fulano@ejemplo.com')
  })
  it('conserva puntos y +etiqueta (Supabase los trata como cuentas distintas)', () => {
    expect(normalizarEmail('a.b+x@ejemplo.com')).toBe('a.b+x@ejemplo.com')
  })
  it('rechaza lo que no es un correo', () => {
    for (const malo of ['', 'sinarroba', '@ejemplo.com', 'a@', 'a@ejemplo', 'a b@ejemplo.com', 'a@.com', 'a@ejemplo.', 42, null, undefined]) {
      expect(normalizarEmail(malo)).toBeNull()
    }
  })
  it('rechaza correos de más de 254 caracteres', () => {
    expect(normalizarEmail(`${'a'.repeat(250)}@ej.com`)).toBeNull()
  })
})

describe('máscara, dominio y hash', () => {
  it('muestra dos letras del usuario y el dominio entero', () => {
    expect(mascaraEmail('fulano@ejemplo.com')).toBe('fu•••@ejemplo.com')
    expect(mascaraEmail('ab@ejemplo.com')).toBe('a•••@ejemplo.com')
    expect(dominioEmail('fulano@ejemplo.com')).toBe('ejemplo.com')
  })
  it('el hash es HMAC estable y depende del secreto', () => {
    const h1 = hashEmail('fulano@ejemplo.com', 'secreto-1')
    expect(h1).toMatch(/^[0-9a-f]{64}$/)
    expect(hashEmail('fulano@ejemplo.com', 'secreto-1')).toBe(h1)
    expect(hashEmail('fulano@ejemplo.com', 'secreto-2')).not.toBe(h1)
  })
  it('sin secreto no hay hash (no se guarda uno débil)', () => {
    expect(hashEmail('fulano@ejemplo.com', undefined)).toBeNull()
    expect(hashEmail('fulano@ejemplo.com', '')).toBeNull()
  })
  it('emailParaRegistro nunca devuelve el correo en claro', () => {
    const r = emailParaRegistro(' Fulano@Ejemplo.com', 's')
    expect(Object.values(r)).not.toContain('fulano@ejemplo.com')
    expect(r.email_dominio).toBe('ejemplo.com')
    expect(r.email_mascara).toBe('fu•••@ejemplo.com')
    expect(r.email_hash).toBe(hashEmail('fulano@ejemplo.com', 's'))
  })
  it('correo inválido → todo null', () => {
    expect(emailParaRegistro('nada', 's')).toEqual({ email_hash: null, email_dominio: null, email_mascara: null })
  })
})

describe('clasificarResultado', () => {
  it('éxito con contraseña = ok; éxito de enlace = enlace pedido', () => {
    expect(clasificarResultado({ metodo: 'password', exito: true })).toBe('ok')
    expect(clasificarResultado({ metodo: 'google', exito: true })).toBe('ok')
    expect(clasificarResultado({ metodo: 'magic_link', exito: true })).toBe('magic_link_pedido')
  })
  it('invalid_credentials: distingue usuario inexistente si se sabe', () => {
    expect(clasificarResultado({ metodo: 'password', exito: false, codigoError: 'invalid_credentials', emailExiste: true })).toBe('clave_incorrecta')
    expect(clasificarResultado({ metodo: 'password', exito: false, codigoError: 'invalid_credentials', emailExiste: false })).toBe('usuario_inexistente')
    expect(clasificarResultado({ metodo: 'password', exito: false, codigoError: 'invalid_credentials', emailExiste: null })).toBe('clave_incorrecta')
  })
  it('bloqueos por código o por 429', () => {
    expect(clasificarResultado({ metodo: 'password', exito: false, codigoError: 'user_banned' })).toBe('bloqueado')
    expect(clasificarResultado({ metodo: 'magic_link', exito: false, codigoError: 'over_email_send_rate_limit' })).toBe('bloqueado')
    expect(clasificarResultado({ metodo: 'magic_link', exito: false, codigoError: 'algo', statusError: 429 })).toBe('bloqueado')
  })
  it('user_not_found y otp_disabled sin cuenta = usuario inexistente', () => {
    expect(clasificarResultado({ metodo: 'password', exito: false, codigoError: 'user_not_found' })).toBe('usuario_inexistente')
    expect(clasificarResultado({ metodo: 'magic_link', exito: false, codigoError: 'otp_disabled', emailExiste: false })).toBe('usuario_inexistente')
  })
  it('lo desconocido = error', () => {
    expect(clasificarResultado({ metodo: 'password', exito: false, codigoError: 'email_not_confirmed' })).toBe('error')
    expect(clasificarResultado({ metodo: 'password', exito: false })).toBe('error')
  })
})

describe('leerOrigen', () => {
  it('toma la primera IP de x-forwarded-for y el país de Vercel', () => {
    const h = new Headers({
      'x-forwarded-for': '200.45.10.7, 10.0.0.1',
      'x-vercel-ip-country': 'ar',
      'user-agent': 'Mozilla/5.0 (prueba)',
    })
    expect(leerOrigen(h)).toEqual({ ip: '200.45.10.7', pais: 'AR', user_agent: 'Mozilla/5.0 (prueba)' })
  })
  it('cae a x-real-ip y descarta basura', () => {
    const h = new Headers({ 'x-real-ip': '2001:db8::1', 'x-vercel-ip-country': 'ARG' })
    expect(leerOrigen(h)).toEqual({ ip: '2001:db8::1', pais: null, user_agent: null })
    expect(leerOrigen(new Headers({ 'x-forwarded-for': 'no-es-ip' })).ip).toBeNull()
  })
  it('trunca el user-agent a 200 y limpia caracteres de control', () => {
    const ua = leerOrigen(new Headers({ 'user-agent': 'a\tb' + 'x'.repeat(500) })).user_agent!
    expect(ua.length).toBe(200)
    expect(ua.startsWith('a b')).toBe(true)
  })
})

describe('validaciones chicas', () => {
  it('ipValida', () => {
    expect(ipValida('1.2.3.4')).toBe('1.2.3.4')
    expect(ipValida('256.1.1.1')).toBeNull()
    expect(ipValida('::1')).toBe('::1')
    expect(ipValida('1::2::3')).toBeNull()
    expect(ipValida('')).toBeNull()
  })
  it('sanearCodigo', () => {
    expect(sanearCodigo('Invalid_Credentials')).toBe('invalid_credentials')
    expect(sanearCodigo('<script>')).toBe('script')
    expect(sanearCodigo('x'.repeat(100))!.length).toBe(64)
    expect(sanearCodigo(5)).toBeNull()
    expect(sanearCodigo('***')).toBeNull()
  })
  it('esMetodo', () => {
    expect(esMetodo('password')).toBe(true)
    expect(esMetodo('sms')).toBe(false)
  })
})
