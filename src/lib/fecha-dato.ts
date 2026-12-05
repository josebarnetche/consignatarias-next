/**
 * Fechas "solo día" (YYYY-MM-DD) de series de mercado.
 *
 * `new Date('2026-12-04')` se interpreta como medianoche UTC (= 21:00 del día
 * anterior en Córdoba), lo que hacía que los sellos de frescura dijeran
 * "hace 21 h" / "hace 1 día" con un dato de unas pocas horas. Estas fechas son
 * días de mercado argentinos: se muestran como fecha, sin calcular "hace X".
 */
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/

export function esFechaSola(value?: string | null): boolean {
  return !!value && ISO_DATE.test(value)
}

/** '2026-12-04' → '4/12' (o '4/12/2026' con conAnio). null si no es fecha sola válida. */
export function fechaDatoCorta(value?: string | null, conAnio = false): string | null {
  const m = value ? ISO_DATE.exec(value) : null
  if (!m) return null
  const [, y, mo, d] = m
  const dia = Number(d)
  const mes = Number(mo)
  if (mes < 1 || mes > 12 || dia < 1 || dia > 31) return null
  return conAnio ? `${dia}/${mes}/${y}` : `${dia}/${mes}`
}
