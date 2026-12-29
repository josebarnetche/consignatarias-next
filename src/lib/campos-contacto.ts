/**
 * Contactos escritos dentro del texto libre de un campo publicado.
 *
 * El contacto del oferente se guarda aparte y no se publica nunca: las consultas pasan
 * por nosotros. Pero el alta aceptaba teléfonos y correos dentro de `descripcion` y
 * `mejoras`, y un campo publicado mostraba el WhatsApp del dueño (29-12-2026).
 * Se tapan al guardar y también al mostrar, para cubrir lo que ya está cargado.
 */
export const AVISO_CONTACTO = '[contacto por consignatarias.com.ar]'

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g
const LINK_WA = /(?:https?:\/\/)?(?:wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com)\/\S*/gi
// 8 o más dígitos seguidos o separados por espacios, guiones, barras o paréntesis
// (no por puntos ni comas: «1.150 ha» y «US$ 3.500» no son teléfonos).
const TELEFONO = /\+?\(?\d(?:[\s\-/()]*\d){7,}/g

export function ocultarContacto(texto: string | null | undefined): { texto: string | null; oculto: boolean } {
  if (!texto) return { texto: texto ?? null, oculto: false }
  const limpio = texto.replace(LINK_WA, AVISO_CONTACTO).replace(EMAIL, AVISO_CONTACTO).replace(TELEFONO, AVISO_CONTACTO)
  return { texto: limpio, oculto: limpio !== texto }
}

/** Atajo para mostrar: devuelve solo el texto ya tapado. */
export const sinContacto = (texto: string | null | undefined): string | null => ocultarContacto(texto).texto
