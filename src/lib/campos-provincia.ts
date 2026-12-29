/**
 * Campos publicados de una provincia, para mostrarlos donde la gente busca cuánto vale
 * la hectárea (/campos/valor-hectarea/<provincia>). La tabla `campos` guarda la
 * provincia como la escribió quien publicó («SANTA FE», «entre rios»), así que se
 * compara sin acentos ni mayúsculas (29-12-2026: 419 personas pasaron por esas
 * páginas desde el 1-10 y no veían ningún campo).
 */
export const normalizarProvincia = (s: string | null | undefined): string =>
  String(s ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/^provincia de\s+/, '')
    .replace(/[^a-z]+/g, ' ')
    .trim()

export function deLaProvincia<T extends { provincia: string | null }>(campos: T[], provincia: string): T[] {
  const clave = normalizarProvincia(provincia)
  return campos.filter((c) => normalizarProvincia(c.provincia) === clave)
}
