import { fetchInmagSeries, fetchUsdSeries } from '@/lib/charts/data'
import { aMensual, dolarizarInmag, estacionalidad, type Estacionalidad } from '@/lib/mercado/senales'

/** Una celda del mapa mes × año. `zScore` es lo que el SVG usa para el color. */
export interface CeldaEstacional {
  year: number
  month: number
  value: number
  zScore: number
}

/**
 * Cuánto se aparta el mes de su entorno para que la celda sature el color:
 * ±10 % es el doble de la amplitud típica de un mes.
 */
const PASO_COLOR = 0.05

/** Pasa las razones de `estacionalidad()` a celdas del mapa de calor. */
export function celdasEstacionales(e: Estacionalidad): CeldaEstacional[] {
  return e.razones.map((r) => ({
    year: Number(r.ym.slice(0, 4)),
    month: Number(r.ym.slice(5, 7)),
    value: r.razon,
    zScore: (r.razon - 1) / PASO_COLOR,
  }))
}

/**
 * La estacionalidad del INMAG en dólares que usan las páginas: la misma cuenta
 * que el MCP (`price_seasonality`), para que el sitio y el MCP no digan cosas
 * distintas. En pesos, la inflación dentro del año pone siempre a diciembre
 * arriba y a enero abajo, y eso no es la época del año.
 */
export async function estacionalidadInmagUsd(): Promise<{
  estacionalidad: Estacionalidad
  celdas: CeldaEstacional[]
  /** Ruedas del INMAG con valor (en pesos), para el rótulo de la descarga. */
  ruedasInmag: number
} | null> {
  const hoy = new Date().toISOString().slice(0, 10)
  const [inmag, blue] = await Promise.all([
    fetchInmagSeries('2015-01-01', hoy),
    fetchUsdSeries('2011-01-01', hoy),
  ])
  const serie = dolarizarInmag(
    inmag.map((r) => ({ date: r.date, valor: r.inmag })),
    blue,
  )
  if (serie.length < 60) return null
  const e = estacionalidad(aMensual(serie))
  if (e.indicePorMes.length === 0) return null
  return {
    estacionalidad: e,
    celdas: celdasEstacionales(e),
    ruedasInmag: inmag.filter((r) => r.inmag !== null).length,
  }
}
