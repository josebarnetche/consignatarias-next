/**
 * Title y description de /remates/tipo/[tipo] (23-12-2026).
 *
 * Search Console, 4 semanas al 23-12: /remates/tipo/invernada tuvo 44 impresiones en posición 6
 * y ningún clic. El title anterior decía el mes del día del render («Calendario diciembre de
 * 2026») aunque los remates que se buscan son los de enero y febrero, y la description prometía
 * «0 cabezas estimadas» cuando las firmas no cargan cabezas. Ahora el title dice cuántos remates
 * hay y de qué meses, y la description nombra las provincias con más remates (las cabezas no van:
 * casi ninguna firma las carga y una suma parcial engaña). Todo sale del
 * calendario en el render: no hay números escritos a mano.
 */

import { provinciaNombre } from '@/lib/ui/tokens'

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

export interface RemateParaMeta {
  date: string // YYYY-MM-DD
  province: string
}

/** «enero 2027», «enero y febrero 2027» o «diciembre 2026 y enero 2027» (cabe en el title). */
export function mesesDeLosProximos(remates: RemateParaMeta[]): string {
  const meses = [...new Set(remates.map((r) => r.date.slice(0, 7)))].sort().slice(0, 2)
  if (meses.length === 0) return ''
  const nombre = (ym: string) => MESES[Number(ym.slice(5, 7)) - 1]
  const anio = (ym: string) => ym.slice(0, 4)
  if (meses.length === 1) return `${nombre(meses[0])} ${anio(meses[0])}`
  const [a, b] = meses
  return anio(a) === anio(b)
    ? `${nombre(a)} y ${nombre(b)} ${anio(b)}`
    : `${nombre(a)} ${anio(a)} y ${nombre(b)} ${anio(b)}`
}

/** Las provincias con más remates, de mayor a menor (empate: orden alfabético), con su nombre
 * bien escrito: el calendario las guarda en mayúsculas y sin tildes («CORDOBA» → «Córdoba»). */
export function provinciasPrincipales(remates: RemateParaMeta[], cuantas = 3): string[] {
  const conteo = new Map<string, number>()
  for (const r of remates) {
    const p = provinciaNombre(r.province)
    if (p) conteo.set(p, (conteo.get(p) ?? 0) + 1)
  }
  return [...conteo.entries()]
    .sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0], 'es'))
    .slice(0, cuantas)
    .map(([p]) => p)
}

function enumerar(xs: string[]): string {
  if (xs.length <= 1) return xs.join('')
  return `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}`
}

export function metaRematesTipo(
  tipo: { name: string; displayName: string },
  proximos: RemateParaMeta[],
): { title: string; description: string } {
  const n = proximos.length
  const nombre = tipo.name === 'general' ? 'generales' : tipo.name === 'especial' ? 'especiales' : tipo.name
  if (n === 0) {
    return {
      title: `Remates de ${nombre} en Argentina: calendario`,
      description: `Calendario de remates de ${nombre} en todo el país: fecha, firma y lugar de cada uno, en cuanto las consignatarias los publican.`,
    }
  }
  const meses = mesesDeLosProximos(proximos)
  const provincias = provinciasPrincipales(proximos)
  const title = `Remates de ${nombre}: ${n} ${n === 1 ? 'próximo' : 'próximos'} (${meses})`
  const partes = [
    `${n} ${n === 1 ? 'remate' : 'remates'} de ${nombre} ${n === 1 ? 'programado' : 'programados'}`,
    provincias.length ? `, sobre todo en ${enumerar(provincias)}` : '',
    '. Fecha, firma y lugar de cada uno, en todo el país.',
  ]
  return { title, description: partes.join('') }
}
