/**
 * provincia-de-zona.ts — ¿la zona que escribió la persona es de la provincia que eligió?
 *
 * Nació el 22-12-2026: una consulta entró desde la página de valor de la tierra de
 * Corrientes con zona «Saladas» y provincia «BUENOS AIRES» (el campo de provincia
 * es texto libre y la persona lo pisó). La tasación automática salió con el valor
 * de Buenos Aires: US$ 3.400/ha en lugar de los ~US$ 1.900 de Corrientes.
 *
 * Padrón: `src/lib/data/departamentos-provincia.json` (departamentos de la serie
 * oficial de MAGyP + localidades de Corrientes), generado por
 * `scripts/departamentos-provincia.mjs`. NO tiene todas las localidades del país:
 * que una zona no figure no dice nada, y en ese caso no se toca la provincia.
 *
 * Regla: sólo hay desacuerdo cuando el nombre de la zona figura en UNA sola
 * provincia y no es la declarada. Si figura en varias («Mercedes» está en Buenos
 * Aires, Corrientes y San Luis) o en ninguna, la provincia declarada manda.
 */
import padron from '@/lib/data/departamentos-provincia.json'

function normalizar(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Quita prefijos que la gente escribe delante del nombre. */
function limpiarZona(s: string): string {
  return normalizar(s).replace(/^(partido|departamento|depto|dpto|localidad|ciudad) (de )?/, '')
}

let indice: Map<string, Set<string>> | null = null

function porNombre(): Map<string, Set<string>> {
  if (indice) return indice
  indice = new Map()
  for (const [provincia, nombre] of padron.nombres as string[][]) {
    const clave = limpiarZona(nombre)
    if (!clave) continue
    const set = indice.get(clave) ?? new Set<string>()
    set.add(provincia)
    indice.set(clave, set)
  }
  return indice
}

/** Provincias donde figura ese nombre de departamento o localidad (vacío si no figura). */
export function provinciasDeZona(zona: string | null | undefined): string[] {
  if (!zona) return []
  const mapa = porNombre()
  // «Irene, Coronel Dorrego»: se prueba el texto entero y cada parte.
  const partes = [zona, ...zona.split(/[,/(]/)].map(limpiarZona).filter(Boolean)
  for (const p of partes) {
    const hit = mapa.get(p)
    if (hit) return [...hit].sort()
  }
  return []
}

export function mismaProvincia(a: string, b: string): boolean {
  const na = normalizar(a)
  const nb = normalizar(b)
  return na === nb || na.includes(nb) || nb.includes(na)
}

export interface ControlProvincia {
  /** La provincia que figura en el padrón para esa zona, si hay desacuerdo. */
  provinciaDeLaZona: string | null
  /** Texto para dejar en el lead cuando hay desacuerdo. */
  motivo: string | null
}

/** Compara la provincia declarada con la de la zona. Sin desacuerdo, todo null. */
export function controlarProvincia(provincia: string, zona: string | null | undefined): ControlProvincia {
  const provs = provinciasDeZona(zona)
  if (provs.length !== 1) return { provinciaDeLaZona: null, motivo: null }
  const [laDeLaZona] = provs
  if (mismaProvincia(provincia, laDeLaZona)) return { provinciaDeLaZona: null, motivo: null }
  return {
    provinciaDeLaZona: laDeLaZona,
    motivo: `la zona «${zona}» figura en ${laDeLaZona}, no en ${provincia}`,
  }
}

/** Slug de provincia como el de las páginas /campos/valor-hectarea/[provincia]. */
export function slugProvincia(s: string): string {
  return normalizar(s).replace(/ /g, '-')
}
