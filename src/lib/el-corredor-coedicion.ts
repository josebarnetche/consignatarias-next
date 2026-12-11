/**
 * El Corredor · co-edición — una consignataria co-edita la edición del mes.
 *
 * Dos cosas viven acá, las dos sin datos de la firma en el repo (es público):
 *
 * 1. El ALTA POR LA FIRMA. El enlace `/el-corredor?co=<slug>` registra el suscriptor
 *    con source `el-corredor-co-<slug>`, así se cuentan las altas que trajo la firma.
 *    El slug se valida (solo [a-z0-9-], 1 a 40, sin guion en las puntas): un `co`
 *    cualquiera no puede escribir un source arbitrario en newsletter_subscribers. Si
 *    además está `EL_CORREDOR_CO_SLUGS` (lista separada por comas), solo cuentan esos
 *    slugs; un slug válido que no está en la lista entra como 'el-corredor' común.
 *    Esas altas SON audiencia de El Corredor: ver EL_CORREDOR_SOURCE_PREFIJOS en
 *    newsletter-segments.ts (el envío las incluye por prefijo).
 *
 * 2. La LÍNEA DEL MAIL de entrega. `EL_CORREDOR_COEDITORA_NOMBRE` (el nombre como va
 *    impreso) y `EL_CORREDOR_COEDITORA_EDICIONES` (los meses AAAA-MM que co-edita, por
 *    ejemplo `2026-12,2027-01,2027-02`). Fuera de esos meses, o sin las variables, el
 *    mail sale igual que siempre.
 *
 * El PDF toma la marca de otro lado (scripts/monthly-report/coeditora.json,
 * gitignorado); el slug tiene que ser el mismo en los dos.
 */

import { EL_CORREDOR_CO_PREFIJO } from '@/lib/newsletter-segments'

/** Las variables que se leen; los tests pasan un objeto en vez de process.env. */
type Entorno = Record<string, string | undefined>

/** El mismo patrón que SLUG en scripts/monthly-report/coedicion.py. */
export const SLUG_COEDITORA = /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/

/** El slug, si es válido (y está habilitado, si hay lista). Si no, null. */
export function slugCoedicion(co: unknown, env: Entorno = process.env): string | null {
  if (typeof co !== 'string' || !SLUG_COEDITORA.test(co)) return null
  const habilitados = (env.EL_CORREDOR_CO_SLUGS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
  if (habilitados.length && !habilitados.includes(co)) return null
  return co
}

/** El source del alta: 'el-corredor-co-<slug>' con un slug válido, 'el-corredor' si no. */
export function sourceAltaCorredor(co: unknown, env: Entorno = process.env): string {
  const slug = slugCoedicion(co, env)
  return slug ? `${EL_CORREDOR_CO_PREFIJO}${slug}` : 'el-corredor'
}

/** El nombre de la co-editora de la edición `ym` (AAAA-MM), o null. */
export function coeditoraDeEdicion(ym: string | null | undefined, env: Entorno = process.env): string | null {
  const nombre = (env.EL_CORREDOR_COEDITORA_NOMBRE ?? '').trim()
  if (!ym || !nombre || nombre.length > 80) return null
  const ediciones = (env.EL_CORREDOR_COEDITORA_EDICIONES ?? '').split(',').map((s) => s.trim())
  return ediciones.includes(ym) ? nombre : null
}
