/**
 * Precios detallados del Mercado Agroganadero (haciinfo000502): lectura de la tabla y
 * elección de las fechas que pide el cron `scrape-mag-detailed`.
 *
 * Lógica pura, sin red ni base, para poder probarla con el HTML real del MAG
 * (`src/lib/__fixtures__/mag-detallado/`).
 */

/**
 * Subcategoría → { group, threshold }. group es la categoría canónica de la API
 * pública; threshold codifica el rango de peso.
 */
export const SUBCAT_MAP: Record<string, { group: string; threshold: string | null }> = {
  'NOVILLOS Esp.Joven + 430': { group: 'novillos', threshold: 'esp_joven_plus_430' },
  'NOVILLOS Regular h 430': { group: 'novillos', threshold: 'regular_h_430' },
  'NOVILLOS Regular + 430': { group: 'novillos', threshold: 'regular_plus_430' },
  'NOVILLITOS Esp. h 390': { group: 'novillitos', threshold: 'esp_h_390' },
  'NOVILLITOS Esp. + 390': { group: 'novillitos', threshold: 'esp_plus_390' },
  'NOVILLITOS Regular': { group: 'novillitos', threshold: 'regular' },
  'VAQUILLONAS Esp. h 390': { group: 'vaquillonas', threshold: 'esp_h_390' },
  'VAQUILLONAS Esp. + 390': { group: 'vaquillonas', threshold: 'esp_plus_390' },
  'VAQUILLONAS Regular': { group: 'vaquillonas', threshold: 'regular' },
  'VACAS Esp.Joven h 430': { group: 'vacas', threshold: 'esp_joven_h_430' },
  'VACAS Esp.Joven + 430': { group: 'vacas', threshold: 'esp_joven_plus_430' },
  'VACAS Regular': { group: 'vacas', threshold: 'regular' },
  'VACAS Conserva Buena': { group: 'vacas', threshold: 'conserva_buena' },
  'VACAS Conserva Inferior': { group: 'vacas', threshold: 'conserva_inferior' },
  'TOROS Esp.': { group: 'toros', threshold: 'esp' },
  'TOROS Regular': { group: 'toros', threshold: 'regular' },
  'MEJ Esp. h 430': { group: 'mej', threshold: 'esp_h_430' },
  'MEJ Regular': { group: 'mej', threshold: 'regular' },
}

export interface FilaDetallada {
  date: string
  subcategory: string
  category_group: string
  weight_threshold: string | null
  price_min: number | null
  price_max: number | null
  price_avg: number | null
  price_median: number | null
  head_count: number | null
  total_amount: number | null
  total_kgs: number | null
  kg_avg: number | null
}

export function parseNumber(s: string): number | null {
  const cleaned = s.replace(/[^\d,.-]/g, '').replace(/\./g, '').replace(/,/g, '.')
  const v = parseFloat(cleaned)
  return Number.isFinite(v) ? v : null
}

export function parseInteger(s: string): number | null {
  const cleaned = s.replace(/[^\d-]/g, '')
  const v = parseInt(cleaned, 10)
  return Number.isFinite(v) ? v : null
}

function textoDeCelda(raw: string): string {
  return raw
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Lee la tabla de haciinfo000502 celda por celda.
 *
 * Antes se buscaba `<TR><TD>etiqueta</TD>` + 8 celdas con un solo regex. La primera
 * fila de cada grupo viene `<TD><BR>NOVILLOS …</TD>` y el MAG deja celdas sin cerrar,
 * así que ese regex leía 11 de las 18 subcategorías (medido con el HTML del 01-12 y del
 * 15-12-2026). Ahora se recorren todas las celdas en orden; cuando una celda es una
 * subcategoría conocida, las 8 siguientes son sus números.
 */
export function parseDetallado(html: string, isoDate: string): FilaDetallada[] {
  // Cada celda termina en su </TD> o donde empieza la próxima celda o fila: el MAG
  // deja algún <TD> sin cerrar antes de la tabla, y con </TD> solo esa celda se
  // tragaba la primera subcategoría (NOVILLOS Esp.Joven + 430).
  const celdas = [...html.matchAll(/<T[DH][^>]*>([\s\S]*?)(?=<\/T[DH]>|<T[DH][\s>]|<\/?TR[\s>])/gi)].map((m) =>
    textoDeCelda(m[1]),
  )
  const filas: FilaDetallada[] = []
  const vistas = new Set<string>()
  for (let i = 0; i < celdas.length; i++) {
    const map = SUBCAT_MAP[celdas[i]]
    if (!map || vistas.has(celdas[i])) continue
    const nums = celdas.slice(i + 1, i + 9)
    if (nums.length < 8) break
    const [minS, maxS, avgS, medS, headS, importeS, kgsS, kgAvgS] = nums
    vistas.add(celdas[i])
    filas.push({
      date: isoDate,
      subcategory: celdas[i],
      category_group: map.group,
      weight_threshold: map.threshold,
      price_min: parseNumber(minS),
      price_max: parseNumber(maxS),
      price_avg: parseNumber(avgS),
      price_median: parseNumber(medS),
      head_count: parseInteger(headS),
      total_amount: parseNumber(importeS),
      total_kgs: parseNumber(kgsS),
      kg_avg: parseNumber(kgAvgS),
    })
    i += 8
  }
  return filas
}

/**
 * Fecha que tiene que leer el cron, en hora de Buenos Aires.
 *
 * El cron está agendado 22:37 UTC (19:37 ART), pero GitHub Actions lo corre con horas
 * de atraso: el 22-12-2026 la corrida del lunes salió 00:28 ART del martes y pidió la
 * rueda del martes, que todavía no había pasado (HTTP 500). Antes del mediodía
 * argentino ninguna rueda del día está publicada, así que se toma el día anterior.
 */
export function fechaObjetivoArg(ahora: Date): string {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Argentina/Buenos_Aires',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(ahora)
  const v = (t: string) => partes.find((p) => p.type === t)?.value ?? ''
  const hoy = `${v('year')}-${v('month')}-${v('day')}`
  return Number(v('hour')) < 12 ? isoMenosDias(hoy, 1) : hoy
}

/**
 * ¿Se guarda el dólar en esta corrida? El dólar se pide EN VIVO, así que solo vale
 * para la fecha que el cron leería hoy. Una recarga manual de un día viejo no lo
 * toca: el 28-12-2026 tres recargas pisaron el dólar de 01-09, 11-11 y 27-11 con el
 * del 28-12.
 */
export function guardaDolarEnVivo(fechaPedida: string | null, ahora: Date): boolean {
  return !fechaPedida || fechaPedida === fechaObjetivoArg(ahora)
}

export function isoMenosDias(iso: string, dias: number): string {
  const d = new Date(`${iso}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() - dias)
  return d.toISOString().slice(0, 10)
}

export interface RuedaInmag {
  date: string
  head_count: number | null
  inmag_calculated: boolean
}

/**
 * Días de rueda según el propio INMAG, no según el día de la semana. El MAG fijaba
 * martes, miércoles y viernes, pero también opera otros días (lunes 14-12 y jueves
 * 10-12-2026, con 3.675 y 3.373 cabezas). Un día con hacienda vendida es rueda.
 */
export function ruedasDeLaVentana(inmag: RuedaInmag[], desde: string, hasta: string): string[] {
  return [
    ...new Set(
      inmag
        .filter((r) => r.date >= desde && r.date <= hasta && (r.head_count ?? 0) > 0)
        .map((r) => r.date),
    ),
  ].sort()
}

/**
 * Ruedas de la ventana que se vuelven a pedir: las que en la base tienen menos filas
 * que las subcategorías del tablero. Pedirlas de nuevo es inocuo (upsert por
 * date+subcategory) y rellena los huecos que dejó una corrida tardía o el lector viejo.
 * Un día en que alguna subcategoría no operó se vuelve a pedir en cada corrida
 * mientras siga en la ventana: son a lo sumo unas pocas consultas de ~13 KB.
 */
export function ruedasAPedir(ruedas: string[], filasEnBase: Map<string, number>): string[] {
  const total = Object.keys(SUBCAT_MAP).length
  return ruedas.filter((d) => (filasEnBase.get(d) ?? 0) < total)
}

/**
 * ¿La ventana tiene alguna rueda reciente? Reemplaza el chequeo «hoy es martes,
 * miércoles o viernes y falta la rueda». Cinco días seguidos sin ninguna rueda solo
 * pasan si el MAG cambió el formato o dejó de publicar.
 */
export function hayRuedaReciente(ruedas: string[], objetivo: string, dias = 5): boolean {
  const desde = isoMenosDias(objetivo, dias - 1)
  return ruedas.some((d) => d >= desde && d <= objetivo)
}
