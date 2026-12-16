/**
 * exportaciones.ts — cuánta carne vacuna sale de la Argentina y adónde, según el INDEC.
 *
 * Lee la MISMA serie que usa El Corredor (`scripts/monthly-report/cache/…-destinos.json`), que se
 * regenera con `python3 -m fuentes_nuevas.exportaciones_destinos --actualizar`. No hay copia: cuando
 * el informe mensual la actualiza, esta página se actualiza sola.
 *
 * Importar SÓLO desde el servidor (el archivo pesa ~340 KB).
 *
 * Trampas:
 *  1. Peso producto, NCM 02.01 + 02.02. Incluye carne con hueso y huesos con carne, que pesan
 *     mucho en China: las toneladas y el dólar por tonelada no son comparables entre destinos.
 *  2. Secreto estadístico: cuando hay pocos exportadores, el INDEC manda el dato a «reservado»
 *     (país 999). Un destino en cero NO quiere decir que no se le vendió.
 *  3. Mide lo que SALE de la Argentina. No se compara con el avance del cupo chino, que mide lo
 *     que ENTRA a China.
 */
import serie from '../../../scripts/monthly-report/cache/externa-exportaciones-carne-bovina-destinos.json'

export type Punto = { periodo: string } & Record<string, number | string>

interface Serie {
  puntos: Punto[]
  procedencia: { url: string; fecha_observacion: string; fecha_dato: string }
}

const base = serie as unknown as Serie

export const FUENTE_INDEC = {
  nombre: 'INDEC, comercio exterior de bienes',
  url: 'https://comex.indec.gob.ar/',
  leido: base.procedencia.fecha_observacion,
}

interface GrupoDestino {
  id: string
  nombre: string
  campos: string[]
}

/** Filas de la tabla. Disjuntas: suman exacto el total del INDEC. */
const GRUPOS: GrupoDestino[] = [
  { id: 'china', nombre: 'China', campos: ['china'] },
  { id: 'ue27', nombre: 'Unión Europea', campos: ['ue27'] },
  { id: 'estados_unidos', nombre: 'Estados Unidos', campos: ['estados_unidos'] },
  { id: 'israel', nombre: 'Israel', campos: ['israel'] },
  { id: 'chile', nombre: 'Chile', campos: ['chile'] },
  { id: 'brasil', nombre: 'Brasil', campos: ['brasil'] },
  {
    id: 'otros',
    nombre: 'Otros destinos',
    campos: ['rusia', 'hong_kong', 'canada', 'mexico', 'reino_unido', 'resto'],
  },
  { id: 'reservado', nombre: 'Reservado por el INDEC', campos: ['confidencial'] },
]

export interface FilaDestino {
  id: string
  nombre: string
  mesT: number
  mesUsdM: number
  /** Variación de toneladas del mes contra el mismo mes del año anterior, en %. null si la base es 0. */
  mesVar: number | null
  acumT: number
  acumUsdM: number
  acumVar: number | null
  /** Parte de las toneladas del acumulado, en %. */
  parte: number
}

export interface ResumenExportaciones {
  /** 'AAAA-MM' */
  periodo: string
  anio: number
  mes: number
  filas: FilaDestino[]
  total: FilaDestino
  /** US$ FOB por tonelada del acumulado y su variación interanual en %. */
  usdTonelada: number
  usdToneladaVar: number | null
}

const variacion = (hoy: number, antes: number): number | null => (antes > 0 ? (hoy / antes - 1) * 100 : null)

export function resumenExportaciones(puntos: Punto[] = base.puntos): ResumenExportaciones {
  const porPeriodo = new Map(puntos.map((p) => [p.periodo, p]))
  const periodo = [...porPeriodo.keys()].sort().at(-1)!
  const [anio, mes] = periodo.split('-').map(Number)

  const valor = (a: number, m: number, medida: 'toneladas' | 'fob_musd', campos: string[]): number => {
    const p = porPeriodo.get(`${a}-${String(m).padStart(2, '0')}`)
    // «No pude leer» no es «no hay»: un mes o un campo que falta corta, nunca cuenta como cero.
    if (!p) throw new Error(`Falta ${a}-${m} en la serie del INDEC`)
    return campos.reduce((s, c) => {
      const v = p[`${medida}_${c}`]
      if (typeof v !== 'number') throw new Error(`Falta ${medida}_${c} en ${p.periodo}`)
      return s + v
    }, 0)
  }
  const acumulado = (a: number, medida: 'toneladas' | 'fob_musd', campos: string[]) =>
    Array.from({ length: mes }, (_, i) => valor(a, i + 1, medida, campos)).reduce((s, v) => s + v, 0)

  const totalT = acumulado(anio, 'toneladas', ['total'])
  const fila = (g: GrupoDestino): FilaDestino => {
    const mesT = valor(anio, mes, 'toneladas', g.campos)
    const acumT = acumulado(anio, 'toneladas', g.campos)
    return {
      id: g.id,
      nombre: g.nombre,
      mesT,
      mesUsdM: valor(anio, mes, 'fob_musd', g.campos),
      mesVar: variacion(mesT, valor(anio - 1, mes, 'toneladas', g.campos)),
      acumT,
      acumUsdM: acumulado(anio, 'fob_musd', g.campos),
      acumVar: variacion(acumT, acumulado(anio - 1, 'toneladas', g.campos)),
      parte: (acumT / totalT) * 100,
    }
  }

  const total = fila({ id: 'total', nombre: 'Total', campos: ['total'] })
  const usdAntes =
    (acumulado(anio - 1, 'fob_musd', ['total']) * 1e6) / acumulado(anio - 1, 'toneladas', ['total'])
  const usdTonelada = (total.acumUsdM * 1e6) / total.acumT
  // Por toneladas del acumulado; «otros» y «reservado» siempre al final.
  const alFinal = (f: FilaDestino) => (f.id === 'reservado' ? 2 : f.id === 'otros' ? 1 : 0)
  const filas = GRUPOS.map(fila).sort((a, b) => alFinal(a) - alFinal(b) || b.acumT - a.acumT)
  return { periodo, anio, mes, filas, total, usdTonelada, usdToneladaVar: variacion(usdTonelada, usdAntes) }
}

/**
 * Japón: en el archivo 2026 del INDEC (leído el 16-12-2026) figura en marzo, mayo y junio, siempre
 * con la cantidad y el valor reservados («s»). Va como «sin cifra pública», nunca como cero.
 */
export const JAPON_RESERVADO =
  'Japón va sin cifra pública: con datos a octubre de 2026, el INDEC registra ventas en marzo, mayo y junio, pero no muestra cuánto.'

const MESES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
]
export const nombreMes = (mes: number): string => MESES[mes - 1]
