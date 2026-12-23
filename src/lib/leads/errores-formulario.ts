/**
 * Traduce la respuesta de error de POST /api/producer-leads a un mensaje que el
 * productor entienda y al campo que tiene que corregir.
 *
 * Por qué existe: el servidor responde `400 { error: 'Datos inválidos', details }`
 * cuando zod rechaza un campo (por ejemplo, un email sin dominio). El formulario
 * mostraba "Datos inválidos" al pie y nada más, así que quien escribió
 * `juan@gmail` no sabía qué corregir y abandonaba. Del 21 al 23-12-2026 hubo
 * cuatro aperturas de formulario sin ningún envío, y hasta ahora no había forma
 * de saber si alguna se cayó acá.
 */

export type CampoError =
  | 'nombre'
  | 'telefono'
  | 'email'
  | 'contacto'
  | 'razon_social'
  | 'cuit'
  | 'mensaje'
  | 'envio'

export interface ErrorFormulario {
  mensaje: string
  campo: CampoError
}

/** Mensajes por campo del schema del servidor (claves de `details`). */
const POR_CAMPO: Record<string, ErrorFormulario> = {
  email: { mensaje: 'Revisá el email: parece incompleto (ej: nombre@gmail.com).', campo: 'email' },
  name: { mensaje: 'Revisá tu nombre: tiene que tener al menos 2 letras.', campo: 'nombre' },
  phone: { mensaje: 'Revisá el teléfono: es demasiado largo.', campo: 'telefono' },
  cuit: { mensaje: 'Revisá el CUIT: va completo, con sus 11 dígitos.', campo: 'cuit' },
  razonSocial: { mensaje: 'Revisá la razón social: es demasiado larga.', campo: 'razon_social' },
  message: { mensaje: 'El mensaje es demasiado largo: dejalo en menos de 1000 letras.', campo: 'mensaje' },
}

/** Email con forma mínima de email: algo@algo.algo, sin espacios. */
export function emailConForma(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
}

/**
 * Convierte status + cuerpo JSON de la API en mensaje y campo.
 * Nunca devuelve un texto técnico ("Datos inválidos", "HTTP 500").
 */
export function errorDeRespuesta(status: number, cuerpo: unknown): ErrorFormulario {
  const j = (cuerpo && typeof cuerpo === 'object' ? cuerpo : {}) as {
    error?: unknown
    details?: unknown
  }

  if (status === 429) {
    return {
      mensaje: 'Mandaste varias consultas seguidas. Esperá un rato y probá de nuevo.',
      campo: 'envio',
    }
  }

  if (status === 400 && j.details && typeof j.details === 'object') {
    for (const clave of Object.keys(j.details as Record<string, unknown>)) {
      if (POR_CAMPO[clave]) return POR_CAMPO[clave]
    }
  }

  const texto = typeof j.error === 'string' ? j.error : ''
  if (status === 400 && texto && texto !== 'Datos inválidos') {
    // Los 400 propios del servidor ya vienen en castellano llano.
    const campo: CampoError = /cuit/i.test(texto)
      ? 'cuit'
      : /tel[eé]fono|email/i.test(texto)
        ? 'contacto'
        : 'envio'
    return { mensaje: texto, campo }
  }

  return { mensaje: 'No pudimos enviar tu pedido. Probá de nuevo en un momento.', campo: 'envio' }
}
