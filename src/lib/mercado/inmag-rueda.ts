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
