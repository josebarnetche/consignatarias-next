/**
 * plantas-habilitadas.ts — plantas argentinas habilitadas para exportar carne, por destino.
 *
 * Fuente: `src/lib/data/frigorificos-exportadores.json`, armado el 14-12-2026 y ampliado el 16-12-2026 con
 *   - China: registro de la Aduana china (GACC), consulta CIFER (https://ciferquery.singlewindow.cn/).
 *   - Japón: listado de plantas del MAFF (Sanidad Animal de Japón), PDF del 30-11-2026.
 *   - Unión Europea: TRACES NT, carne de ungulados domésticos, lista del 11-12-2026 (sin las de sólo equinos).
 *   - Estados Unidos: USDA FSIS, listado del 16-11-2026. No separa por especie.
 *   - Chile: SAG, planilla de bovinos, actualizada al 08-07-2026.
 *   - Arabia Saudita: SFDA, listado de carne vacuna del 17-03-2026.
 *   - Datos de planta (titular, CUIT, provincia, ciclo, rubros): padrón de SENASA por planta.
 *
 * Trampas, leer antes de tocar:
 *  1. **Habilitada no es exportando.** No hay fuente pública de embarques por planta. Todo texto
 *     que salga de acá dice «habilitada para China», nunca «exporta a China».
 *  2. **La clave es el número oficial de SENASA.** Una empresa (un CUIT) tiene varias plantas y
 *     cada una tiene su habilitación: Arre Beef Escobar (1301, vigente) y Pérez Millán (2082,
 *     suspendida) comparten CUIT. `senasa-habilitados.json` guarda una sola planta por CUIT y
 *     pierde las demás: no sirve para este cruce.
 *  3. **El número oficial no es la matrícula RUCA** de `frigorificos.json`.
 *  4. **Suspensiones:** sólo la 2082 tiene un motivo publicado. Para las demás se muestra
 *     «motivo no informado». Es la reputación de empresas reales: no se inventa nada.
 *  5. Brekan (1974) está vigente en China pero su rubro de faena bovina figuraba suspendido en
 *     SENASA el 6-10-2026: no es compradora de hacienda.
 */
import data from '@/lib/data/frigorificos-exportadores.json'

export type Destino = 'China' | 'Unión Europea' | 'Estados Unidos' | 'Chile' | 'Arabia Saudita' | 'Japón'
/** Orden en que se muestran los destinos. */
export const DESTINOS: readonly Destino[] = ['China', 'Unión Europea', 'Estados Unidos', 'Chile', 'Arabia Saudita', 'Japón']
export type EstadoHabilitacion = 'vigente' | 'suspendida'

export interface Habilitacion {
  destino: Destino
  /** 'bovina' | 'porcina' | 'ovina' | 'aviar' | 'sin separar' (la lista no indica especie); Japón trae su propio texto. */
  especie: string
  estado: EstadoHabilitacion
  /** Número de registro en el país de destino. */
  registro: string
  desde: string | null
  vence: string | null
  organismo: string
  fuente: string
  /** Fecha de lectura de la fuente, YYYY-MM-DD. */
  consultado: string
  /** Fecha que declara el listado oficial (China no la trae: se consulta en línea). */
  fecha_listado?: string
  /** Sólo en suspensiones de carne vacuna. */
  suspendida_desde?: string | null
  motivo?: string | null
  fuente_suspension?: string | null
}

export interface PlantaExportadora {
  /** Número oficial de SENASA. La clave de todo este módulo. */
  nro_oficial: string
  titular_senasa: string | null
  /** Nombre con el que la registra el país de destino (puede diferir del titular en SENASA). */
  nombre_registro_destino: string
  cuit: string | null
  provincia: string | null
  localidad: string | null
  ciclo_senasa: string | null
  tipo_planta: string
  faena_bovina: boolean | null
  estado_rubro_faena_bovina_oct2026: string | null
  figura_en_senasa_2026_12_14: boolean | null
  tiene_ficha_en_el_sitio: boolean
  aclaracion: string | null
  habilitaciones: Habilitacion[]
}

interface BaseExportadores {
  generado: string
  aviso: string
  plantas: PlantaExportadora[]
}

const base = data as unknown as BaseExportadores

/** Fecha de lectura de las fuentes, YYYY-MM-DD. */
export const FECHA_BASE = base.generado
export const AVISO_HABILITADA = base.aviso

export const PROVINCIAS_NEA = ['CORRIENTES', 'CHACO', 'FORMOSA', 'MISIONES'] as const

/** Normaliza el número oficial: sin ceros a la izquierda ni espacios. */
export function normalizarNroOficial(nro: string | number): string {
  return String(nro).trim().replace(/^0+(?=\d)/, '')
}

const porNro = new Map(base.plantas.map((p) => [normalizarNroOficial(p.nro_oficial), p]))

export function todasLasPlantas(): PlantaExportadora[] {
  return base.plantas
}

/** Planta por número oficial de SENASA, o null. */
export function plantaPorNroOficial(nro: string | number): PlantaExportadora | null {
  return porNro.get(normalizarNroOficial(nro)) ?? null
}

/** La habilitación de una planta para un destino (y especie), o null. */
export function habilitacion(p: PlantaExportadora, destino: Destino, especie?: string): Habilitacion | null {
  return p.habilitaciones.find((h) => h.destino === destino && (!especie || h.especie === especie)) ?? null
}

export interface FiltroPlantas {
  destino?: Destino
  especie?: string
  estado?: EstadoHabilitacion
  /** Provincia tal como la escribe SENASA ('BUENOS AIRES'). */
  provincia?: string
}

/** Plantas que tienen al menos una habilitación que cumple el filtro, ordenadas por número oficial. */
export function plantasHabilitadas(f: FiltroPlantas = {}): PlantaExportadora[] {
  return base.plantas
    .filter((p) => (f.provincia ? p.provincia === f.provincia : true))
    .filter((p) =>
      p.habilitaciones.some(
        (h) =>
          (!f.destino || h.destino === f.destino) &&
          (!f.especie || h.especie === f.especie) &&
          (!f.estado || h.estado === f.estado),
      ),
    )
    .sort((a, b) => Number(a.nro_oficial) - Number(b.nro_oficial))
}

/**
 * ¿Es una posible compradora de hacienda para China? Habilitación vigente para carne vacuna,
 * faena bovina en SENASA y el rubro de faena no suspendido.
 */
export function esVigenteQueFaenaVacunos(p: PlantaExportadora): boolean {
  const h = habilitacion(p, 'China', 'bovina')
  return (
    h?.estado === 'vigente' &&
    p.faena_bovina === true &&
    p.estado_rubro_faena_bovina_oct2026 !== 'SUSPENDIDO'
  )
}

/** Plantas vigentes para China (carne vacuna) que faenan vacunos. Opcionalmente, de una provincia. */
export function vigentesQueFaenanVacunos(provincia?: string): PlantaExportadora[] {
  return plantasHabilitadas({ destino: 'China', especie: 'bovina', estado: 'vigente', provincia }).filter(
    esVigenteQueFaenaVacunos,
  )
}

/**
 * Habilitaciones que corresponden a la ficha de un frigorífico (directorio por CUIT).
 *
 * Cruza por número oficial: junta las plantas cuyo número oficial es el del padrón de SENASA
 * para esa ficha y todas las plantas de la base con ese CUIT, sin colapsar por CUIT. Cada
 * planta sale por separado, con su propio estado. La del número oficial de la ficha va primero.
 */
export function plantasDeFicha(cuit: string, nroOficialFicha?: string | null): PlantaExportadora[] {
  const nroFicha = nroOficialFicha ? normalizarNroOficial(nroOficialFicha) : null
  const out = new Map<string, PlantaExportadora>()
  if (nroFicha) {
    const p = porNro.get(nroFicha)
    if (p) out.set(nroFicha, p)
  }
  for (const p of base.plantas) {
    if (p.cuit && p.cuit === cuit) out.set(normalizarNroOficial(p.nro_oficial), p)
  }
  return [...out.values()].sort((a, b) => {
    if (nroFicha) {
      if (normalizarNroOficial(a.nro_oficial) === nroFicha) return -1
      if (normalizarNroOficial(b.nro_oficial) === nroFicha) return 1
    }
    return Number(a.nro_oficial) - Number(b.nro_oficial)
  })
}

/**
 * Motivo publicado de una suspensión, o null si no hay causa publicada. Los textos de la base
 * para los casos sin causa («Motivo no informado…», «…sin confirmar») cuentan como null: en
 * pantalla va «motivo no informado».
 */
export function motivoPublicado(h: Habilitacion): string | null {
  if (h.estado !== 'suspendida' || !h.motivo || !h.fuente_suspension) return null
  if (/no informado|sin confirmar/i.test(h.motivo)) return null
  return h.motivo
}

/** "2026-12-14" → "14-12-2026" */
export function fechaGuion(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso)
  return m ? `${m[3]}-${m[2]}-${m[1]}` : iso
}

const FUENTES: Record<Destino, string> = {
  China: 'Aduana de China (CIFER)',
  'Unión Europea': 'Comisión Europea (TRACES)',
  'Estados Unidos': 'USDA (FSIS)',
  Chile: 'SAG de Chile',
  'Arabia Saudita': 'SFDA de Arabia Saudita',
  Japón: 'MAFF de Japón',
}

/** Nombre corto de la fuente para la línea de cita. */
export function nombreFuente(h: Habilitacion): string {
  return FUENTES[h.destino]
}

/** «Aduana de China (CIFER), leído el 14-12-2026» / «MAFF de Japón, listado del 30-11-2026, leído el 14-12-2026». */
export function lineaFuente(h: Habilitacion): string {
  const listado = h.fecha_listado ? `, listado del ${fechaGuion(h.fecha_listado)}` : ''
  return `${nombreFuente(h)}${listado}, leído el ${fechaGuion(h.consultado)}`
}

/** «carne vacuna», «carne porcina»… Japón no separa por especie. */
export function etiquetaEspecie(h: Habilitacion): string {
  if (h.destino === 'Japón') return 'carnes de pezuña hendida (el listado no separa por especie)'
  const m: Record<string, string> = {
    bovina: 'carne vacuna',
    porcina: 'carne porcina',
    ovina: 'carne ovina',
    aviar: 'carne aviar',
    'sin separar': 'carne (la lista no indica la especie)',
  }
  return m[h.especie] ?? h.especie
}

/** «Habilitada para China · carne vacuna» / «Suspendida para China · carne vacuna». Nunca «exporta». */
export function textoHabilitacion(h: Habilitacion): string {
  const estado = h.estado === 'vigente' ? 'Habilitada' : 'Suspendida'
  const destino = h.destino === 'Unión Europea' ? 'la Unión Europea' : h.destino
  return `${estado} para ${destino} · ${etiquetaEspecie(h)}`
}

/** Destinos en los que figuran estas plantas, en el orden de `DESTINOS`. */
export function destinosDe(plantas: PlantaExportadora[]): Destino[] {
  const presentes = new Set(plantas.flatMap((p) => p.habilitaciones.map((h) => h.destino)))
  return DESTINOS.filter((d) => presentes.has(d))
}

/** Conteos de China (carne vacuna) y Japón, calculados sobre la base. */
export function resumenHabilitaciones() {
  const chinaVacuna = plantasHabilitadas({ destino: 'China', especie: 'bovina' })
  const vigentes = chinaVacuna.filter((p) => habilitacion(p, 'China', 'bovina')?.estado === 'vigente')
  return {
    fecha: FECHA_BASE,
    chinaVacuna: chinaVacuna.length,
    chinaVacunaVigentes: vigentes.length,
    chinaVacunaSuspendidas: chinaVacuna.length - vigentes.length,
    chinaVacunaVigentesQueFaenan: vigentesQueFaenanVacunos().length,
    japon: plantasHabilitadas({ destino: 'Japón' }).length,
  }
}
