/**
 * Tasador de lote: «¿cuánto vale tu lote hoy?», con la misma referencia que usa
 * /valuar-hacienda, Mi Ganado y la tool value_cattle_lot del MCP (VR v1.0, lotes
 * vendidos en el MAG por categoría y rango de peso).
 *
 * POR QUÉ EXISTE. /valuar-hacienda recibe la búsqueda «cuánto vale mi hacienda»
 * (63 visitantes en 30 días, medido el 23-12-2026) y no tenía cómo calcular el
 * lote propio ni cómo pedir contacto: 0 consultas. El tasador resuelve las dos
 * cosas en la misma pantalla y pasa el lote ya cargado al formulario de siempre.
 *
 * REGLA DEL VR: si no hay referencia observada, el lote NO se valúa. No se cae al
 * INMAG ni se interpola. El tasador lo dice y ofrece igual el contacto.
 *
 * Función pura: no lee nada fuera de `getReferenciaPorPeso`, así se prueba sola.
 */
import { getReferenciaPorPeso, type VrReferenciaPeso } from '@/lib/vr'

export const CATEGORIAS_TASADOR: Array<{ value: string; label: string; kg: number }> = [
  { value: 'novillos', label: 'Novillos', kg: 450 },
  { value: 'novillitos', label: 'Novillitos', kg: 390 },
  { value: 'vaquillonas', label: 'Vaquillonas', kg: 380 },
  { value: 'vacas', label: 'Vacas', kg: 470 },
  { value: 'toros', label: 'Toros', kg: 700 },
  // Sin terneros: el MAG no los opera, no hay banda de lotes vendidos y el tasador
  // nunca les daba precio (25-12-2026). La página ya lo aclara debajo.
]

export const CABEZAS_MAX = 100_000
export const KG_MIN = 50
export const KG_MAX = 1200

export type ErrorTasador = 'categoria' | 'cabezas' | 'kg'

export interface Tasacion {
  categoria: string
  cabezas: number
  kg: number
  kgTotales: number
  /** null = no hay referencia observada: el lote no se valúa. */
  porKg: { p10: number; mediana: number; p90: number } | null
  total: { conservador: number; central: number; optimista: number } | null
  porCabeza: { conservador: number; central: number; optimista: number } | null
  /** De dónde salió la banda: el rango de peso del lote o toda la categoría. */
  base: VrReferenciaPeso['base']
  rango: VrReferenciaPeso['rango']
  lotes: number | null
  fechaDato: string
  ventanaDias: number
  limites: string[]
}

export function validarTasacion(categoria: string, cabezas: number, kg: number): ErrorTasador | null {
  if (!CATEGORIAS_TASADOR.some((c) => c.value === categoria)) return 'categoria'
  if (!Number.isInteger(cabezas) || cabezas < 1 || cabezas > CABEZAS_MAX) return 'cabezas'
  if (!Number.isFinite(kg) || kg < KG_MIN || kg > KG_MAX) return 'kg'
  return null
}

export function tasarLote(categoria: string, cabezas: number, kg: number): Tasacion {
  const ref = getReferenciaPorPeso(categoria, kg)
  const kgTotales = cabezas * kg
  const b = ref.banda
  const por = (precio: number) => Math.round(precio * kg)
  return {
    categoria,
    cabezas,
    kg,
    kgTotales,
    porKg: b ? { p10: b.p10, mediana: b.mediana, p90: b.p90 } : null,
    total: b
      ? {
          conservador: Math.round(b.p10 * kgTotales),
          central: Math.round(b.mediana * kgTotales),
          optimista: Math.round(b.p90 * kgTotales),
        }
      : null,
    porCabeza: b ? { conservador: por(b.p10), central: por(b.mediana), optimista: por(b.p90) } : null,
    base: ref.base,
    rango: ref.rango,
    lotes: b ? b.lotes : null,
    fechaDato: ref.fecha_dato,
    ventanaDias: ref.ventana_dias,
    limites: ref.limites,
  }
}

/**
 * Texto que viaja al formulario de contacto. Solo el lote y el rango: nada que la
 * persona no haya cargado o visto en pantalla.
 */
export function resumenParaConsulta(t: Tasacion): string {
  const cat = CATEGORIAS_TASADOR.find((c) => c.value === t.categoria)?.label.toLowerCase() ?? t.categoria
  const base = `Tasé ${t.cabezas.toLocaleString('es-AR')} ${cat} de ${t.kg} kg en el sitio.`
  if (!t.total) return `${base} No había referencia de lotes vendidos para ese peso.`
  const p = (n: number) => '$' + n.toLocaleString('es-AR')
  return `${base} Rango de hoy: ${p(t.total.conservador)} a ${p(t.total.optimista)}.`
}
