/**
 * ¿El INMAG que tenemos es de la misma rueda que el tablero de Cañuelas?
 *
 * El scraper puede commitear el tablero por categoría de una rueda (detailedCategories)
 * antes de que el MAG cierre el INMAG de ese día (las filas «Falta cerrar» se descartan),
 * y entonces el último punto de inmag.series es de la rueda anterior. Pasó el 14-12-2026:
 * la página decía «rueda del 14 de diciembre … novillo $3.882 (INMAG)» con el INMAG del 11.
 * Con esto la página nunca publica un número con la fecha de otra rueda.
 */
export interface InmagVsRueda {
  /** Fecha (YYYY-MM-DD) del último punto de la serie del INMAG; null si no hay serie. */
  fecha: string | null
  /** true si esa fecha es la de la rueda del tablero. */
  alDia: boolean
}

export function inmagVsRueda(series: { date: string }[] | null | undefined, fechaRueda: string): InmagVsRueda {
  const fecha = series && series.length ? series[series.length - 1].date : null
  return { fecha, alDia: fecha != null && fecha === fechaRueda }
}

/**
 * ¿Los promedios por categoría (marketData.categories, cierre del MAG) son de la misma rueda
 * que el tablero (detailedCategories)? El tablero (haciinfo000502) se carga durante la rueda
 * y el cierre por categoría llega después. Pasó el 15-12-2026: la página decía «rueda del 15
 * de diciembre … la vaca promedió $3.147» con la vaca del cierre del 14 (provisorio del 15:
 * $2.724). Toma la observedDate (DD/MM/AAAA) de las categorías del MAG; el ternero es
 * mensual (AAAA-MM) y no cuenta.
 */
export interface CierreVsRueda {
  /** Fecha (YYYY-MM-DD) del cierre por categoría; null si no hay fecha diaria. */
  fecha: string | null
  /** true si es la rueda del tablero, o si no hay fecha (se mantiene el texto de antes). */
  alDia: boolean
}

export function cierreVsRueda(
  categorias: Record<string, { observedDate?: string | null } | undefined> | null | undefined,
  fechaRueda: string,
): CierreVsRueda {
  const fechas = new Set<string>()
  for (const slug of ['novillos', 'novillitos', 'vaquillonas', 'vacas', 'toros']) {
    const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(categorias?.[slug]?.observedDate ?? '')
    if (m) fechas.add(`${m[3]}-${m[2]}-${m[1]}`)
  }
  if (!fechas.size) return { fecha: null, alDia: true }
  const fecha = [...fechas].sort().at(-1) as string
  return { fecha, alDia: fechas.size === 1 && fecha === fechaRueda }
}
