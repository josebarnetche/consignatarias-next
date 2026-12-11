import { fechaDatoCorta } from '@/lib/fecha-dato'

/**
 * Formato argentino para fechas y porcentajes que salen en title, description y
 * cuerpo. Un snippet con «al 2026-12-04» o «+1.7%» se lee como dato técnico; con
 * «al 4/12/2026» y «+1,7 %», como el dato del día (corrida 379, 12-2026).
 * Los campos de structured data (dateModified, temporalCoverage) siguen en ISO.
 */

/** '2026-12-04' → '4/12/2026'. Si no es una fecha sola válida, devuelve el valor tal cual. */
export function fechaAR(iso: string): string {
  return fechaDatoCorta(iso, true) ?? iso
}

/** 1.7 → '+1,7 %' · -0.456 → '−0,5 %' · 0 → '0,0 %'. */
export function pctAR(n: number, decimales = 1): string {
  const r = Number(n.toFixed(decimales))
  const signo = r > 0 ? '+' : r < 0 ? '−' : ''
  const abs = Math.abs(r).toLocaleString('es-AR', {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  })
  return `${signo}${abs} %`
}
