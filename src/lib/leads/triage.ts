/**
 * triage.ts — decide si un lead entrante se trabaja, se revisa a mano o es un duplicado.
 *
 * Nació el 2026-08-21 leyendo los 12 `producer_leads` acumulados: cuatro filas de
 * doce no eran leads. Dos eran el mismo proveedor de etiquetas para frigoríficos
 * cargando el formulario dos veces ("ETIQUETAS PARA LA INDUSTRIA FRIGORIFICA"), una
 * decía sólo "CONTACTO" sin provincia ni cabezas, y el par 13/14 era el mismo
 * productor mandando dos veces el mismo pedido el mismo día.
 *
 * Importa porque el plan es dejar de rutear a mano: el día que el ruteo salga solo,
 * la primera impresión que una consignataria tenga del producto no puede ser un lead
 * de etiquetas.
 *
 * DOS REGLAS QUE NO HAY QUE ROMPER:
 *  · **Nunca se descarta solo.** El peor resultado posible es tirar un lead bueno,
 *    así que lo dudoso va a `needs_review` y lo mira una persona. `discarded` es
 *    siempre una decisión humana desde /admin/leads.
 *  · **Esto no es un clasificador de spam.** Son reglas deterministas sobre señales
 *    que ya vimos. No intenta generalizar a spam que todavía no apareció; cuando el
 *    volumen justifique juzgar texto libre, acá entra un modelo — no antes.
 */

/** Estado con el que nace un lead recién capturado. */
export type TriageStatus = 'new' | 'needs_review'

export interface TriageResult {
  status: TriageStatus
  /** Motivo legible, se guarda en `notes` para que la revisión no adivine. */
  motivo: string | null
}

/**
 * Rubros que venden A la industria en vez de comprar o vender hacienda. Se usan
 * sólo para MARCAR, nunca para descartar: un productor puede nombrar "seguro" o
 * "transporte" en un mensaje legítimo, y en ese caso la revisión lo devuelve a `new`.
 */
const RUBROS_PROVEEDOR = [
  'etiqueta', 'imprenta', 'impresion', 'packaging', 'embalaje',
  'publicidad', 'marketing', 'diseño web', 'pagina web', 'sitio web',
  'software', 'sistema de gestion', 'crm',
  'prestamo', 'credito personal', 'inversion', 'criptomoneda',
  'curriculum', 'busco empleo', 'cv adjunto',
]

/** Normaliza para comparar: sin acentos, minúsculas, espacios colapsados. */
function norm(s: string | null | undefined): string {
  if (!s) return ''
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

export interface TriageInput {
  intent: string
  province?: string | null
  zona?: string | null
  headCount?: number | null
  hectareas?: number | null
  message?: string | null
  name?: string | null
  email?: string | null
  phone?: string | null
}

/**
 * ¿El contacto es de relleno? Devuelve el motivo, o null si parece real.
 *
 * Nació el 22-12-2026: el parte de El Ovejero del 21-12 armó cruces con consultas
 * cargadas con `aaa@aaa.aaa`, `1@memo.com` y el teléfono `1111111111`. Son pruebas
 * o gente que no quiere dejar sus datos: con ese contacto no se puede llamar a
 * nadie, y cruzarlas con una consulta real hace perder tiempo.
 *
 * Señales deliberadamente estrechas (las que ya vimos), para no marcar a nadie
 * real: un dominio como `hotmal.com` es un error de tipeo, no relleno.
 *  · Teléfono con un solo dígito repetido (1111111111) o la escalera 1234567890.
 *  · Email cuyo usuario es un único carácter repetido (`aaa`, `1`, `xx`).
 *  · Email con un dominio hecho de un solo carácter repetido (`aaa.aaa`).
 *
 * Si hay un email de relleno pero el teléfono es real, igual se marca: la
 * revisión lo devuelve a `new` en un clic, y nunca se descarta solo.
 */
export function contactoDeRelleno(email?: string | null, phone?: string | null): string | null {
  const digitos = (phone || '').replace(/\D/g, '')
  if (digitos.length >= 6) {
    if (/^(\d)\1+$/.test(digitos)) return `teléfono de relleno (${digitos.slice(0, 4)}…)`
    if ('01234567890'.includes(digitos) || '9876543210'.includes(digitos)) {
      return 'teléfono de relleno (números correlativos)'
    }
  }

  const e = norm(email)
  if (e.includes('@')) {
    const [usuario, dominio = ''] = e.split('@')
    const usuarioPlano = usuario.replace(/[._-]/g, '')
    if (usuarioPlano.length > 0 && /^(.)\1*$/.test(usuarioPlano)) return 'email de relleno (usuario de un solo carácter)'
    const dominioPlano = dominio.replace(/\./g, '')
    if (dominioPlano.length > 0 && /^(.)\1*$/.test(dominioPlano)) return 'email de relleno (dominio inventado)'
  }
  return null
}

/**
 * ¿Este lead se puede trabajar tal como vino?
 *
 * Va a `needs_review` si:
 *  1. No tiene NADA operable — ni provincia, ni zona, ni cabezas, ni hectáreas.
 *     Sin eso ninguna firma sabe de dónde le hablan (es el mismo criterio que el
 *     Ovejero ya aplica en `leadConsultable()` para no salir a preguntar al vacío).
 *  2. El mensaje nombra un rubro de proveedor.
 *  3. El contacto es de relleno (ver `contactoDeRelleno`).
 */
export function triageLead(input: TriageInput): TriageResult {
  const relleno = contactoDeRelleno(input.email, input.phone)
  if (relleno) return { status: 'needs_review', motivo: relleno }

  const texto = `${norm(input.message)} ${norm(input.name)}`

  const rubro = RUBROS_PROVEEDOR.find((r) => texto.includes(r))
  if (rubro) {
    return { status: 'needs_review', motivo: `posible oferta de proveedor (menciona "${rubro}")` }
  }

  const sinGeo = !input.province && !input.zona
  const sinVolumen = !input.headCount && !input.hectareas
  if (sinGeo && sinVolumen) {
    return {
      status: 'needs_review',
      motivo: 'sin provincia, zona, cabezas ni hectáreas: no hay con qué rutearlo',
    }
  }

  return { status: 'new', motivo: null }
}

/**
 * Clave de deduplicación de un lead.
 *
 * Misma persona + misma intención + mismo día = un solo lead. Es lo que pasó con
 * el par 13/14 (mismo email, mismo pedido, mismo día, cargado dos veces) y con el
 * 11/12. Preferimos el email; si no hay, el teléfono en dígitos —así `2915550105`
 * y `+5492915550105` no cuentan como dos personas—. Sin ninguno de los dos no hay
 * dedup posible y el lead pasa (la captura ya exige teléfono o email, así que este
 * caso no debería darse).
 */
export function dedupeKey(input: {
  email?: string | null
  phone?: string | null
  intent: string
}): string | null {
  const email = norm(input.email)
  if (email) return `email:${email}|${input.intent}`

  const digits = (input.phone || '').replace(/\D/g, '')
  if (digits.length >= 8) {
    // Los últimos 8 dígitos identifican la línea sin importar el prefijo de país
    // o el 9 de celular: 2915550105 y +5492915550105 caen en la misma clave.
    return `phone:${digits.slice(-8)}|${input.intent}`
  }

  return null
}

/**
 * Dos consultas de la misma persona y la misma intención son repetidas solo si piden
 * lo mismo: misma categoría, mismas cabezas y misma zona. El 28-12-2026 un comprador
 * mandó dos pedidos distintos con dos minutos de diferencia desde dos fichas, y el
 * segundo se descartó como repetido sin guardarse. Un dato que falta en uno de los dos
 * no los distingue: así un doble clic con el formulario a medio cargar sigue siendo uno.
 */
export interface PedidoLead {
  category?: string | null
  head_count?: number | null
  province?: string | null
  zona?: string | null
}

const normPedido = (s: string | null | undefined) =>
  String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

export function mismoPedido(a: PedidoLead, b: PedidoLead): boolean {
  const distinto = (x: string, y: string) => x !== '' && y !== '' && x !== y
  if (distinto(normPedido(a.category), normPedido(b.category))) return false
  if (a.head_count != null && b.head_count != null && Number(a.head_count) !== Number(b.head_count)) return false
  if (distinto(normPedido(a.province), normPedido(b.province))) return false
  if (distinto(normPedido(a.zona), normPedido(b.zona))) return false
  return true
}

/** Ventana de deduplicación: dos cargas del mismo pedido dentro del día son una. */
export const DEDUPE_WINDOW_HOURS = 24
