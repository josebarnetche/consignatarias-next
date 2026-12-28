import { NextRequest, NextResponse } from 'next/server'
import { requireServiceClient } from '@/lib/supabase'
import { authorizeCron } from '@/lib/cron-auth'
import {
  fechaObjetivoArg,
  guardaDolarEnVivo,
  hayRuedaReciente,
  isoMenosDias,
  parseDetallado,
  parseInteger,
  parseNumber,
  ruedasAPedir,
  ruedasDeLaVentana,
} from '@/lib/mag-detallado'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

/**
 * Daily fetch of MAG's data: (1) headline INMAG (haciinfo000011) into
 * mag_inmag_history; (2) detailed 18-sub-category board (haciinfo000502)
 * into mag_prices_detailed.
 *
 * Two fetches, one cron. Keeps both tables current going forward
 * after the one-shot backfill.
 *
 * Auth: x-cron-secret header or ?secret= query param.
 * Optional ?date=YYYY-MM-DD to backfill a specific date (default: hoy en Buenos Aires,
 * o ayer si corre antes del mediodía — ver fechaObjetivoArg en src/lib/mag-detallado.ts).
 */

const USER_AGENT = 'consignatarias.com.ar scraper (contact: agro@memola.com.ar)'
const URL_BASE_DETAILED = 'https://www.mercadoagroganadero.com.ar/dll/hacienda1.dll/haciinfo000502'
const URL_BASE_INMAG = 'https://www.mercadoagroganadero.com.ar/dll/hacienda2.dll/haciinfo000011'
const URL_DOLAR_BLUE = 'https://dolarapi.com/v1/dolares/blue'
const URL_DOLAR_OFICIAL = 'https://dolarapi.com/v1/dolares/oficial'

function ddmmyyyy(iso: string): string {
  const [y, m, d] = iso.split('-')
  return `${d}/${m}/${y}`
}

/**
 * El scrape de un solo día no perdona: si Actions retrasa el run pasada la
 * medianoche ART, o si el MAG publica la rueda después de las 19:37, esa rueda
 * no se pide nunca más y el agujero queda para siempre. Al 04-sep-2026 la serie
 * tenía 11 ruedas faltantes contra el MAG (2.278 de 2.289), diez de ellas de
 * 2026: siete de junio, el 01-sep y el 04-sep. Todas se perdieron así.
 *
 * Pedir una ventana en vez de un día hace el cron auto-reparable: el DLL acepta
 * rango, `parseInmag` lee la fecha de cada fila y el upsert es onConflict:'date',
 * así que cada corrida vuelve a barrer los últimos días y rellena lo que falte.
 * Diez días cubren un fin de semana largo más un par de corridas fallidas.
 */
const LOOKBACK_DAYS = 10

interface InmagRow {
  date: string
  head_count: number | null
  total_amount: number | null
  inmag_value: number | null
  inmag_calculated: boolean
  variation: number | null
}

function parseInmag(html: string): InmagRow[] {
  const rowRegex =
    /<TR[^>]*>\s*<TD[^>]*>(?:[A-Za-zñÑáéíóú&;]+\s*)?(\d{2})\/(\d{2})\/(\d{4})<\/TD>\s*<TD[^>]*>([^<]+)<\/TD>\s*<TD[^>]*>([^<]+)<\/TD>\s*<TD[^>]*>([^<]+)<\/TD>(?:\s*<TD[^>]*>([^<]*)<\/TD>)?/gi

  const rows: InmagRow[] = []
  let match: RegExpExecArray | null
  while ((match = rowRegex.exec(html)) !== null) {
    const [, dd, mm, yyyy, headStr, importeStr, inmagStr, varStr] = match
    const date = `${yyyy}-${mm}-${dd}`
    const head_count = parseInteger(headStr)
    const total_amount = parseNumber(importeStr)

    const rawInmag = inmagStr.trim()
    let inmag_value: number | null = null
    let inmag_calculated = true
    if (rawInmag.includes('*') || rawInmag.startsWith('-')) {
      inmag_calculated = false
    } else {
      const v = parseNumber(rawInmag)
      inmag_value = v
      if (v === null) inmag_calculated = false
    }

    let variation: number | null = null
    if (varStr && varStr.trim() && !varStr.includes('*')) {
      const v = parseNumber(varStr)
      if (v !== null) variation = v
    }

    rows.push({ date, head_count, total_amount, inmag_value, inmag_calculated, variation })
  }
  return rows
}

export async function POST(req: NextRequest) {
  // Fail CLOSED in every environment (was only enforced when NODE_ENV==='production').
  if (!authorizeCron(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  const dateParam = searchParams.get('date') // YYYY-MM-DD optional

  let targetDateIso: string
  let targetDateMag: string
  if (dateParam) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateParam)) {
      return NextResponse.json({ error: 'invalid_date_format' }, { status: 400 })
    }
    targetDateIso = dateParam
    const [y, m, d] = dateParam.split('-')
    targetDateMag = `${d}/${m}/${y}`
  } else {
    // La fecha va en hora de BUENOS AIRES, no en UTC (agosto 2026: con toISOString()
    // una corrida demorada pedía el día siguiente). Y antes del mediodía argentino se
    // toma el día ANTERIOR: el 22-12-2026 la corrida del lunes salió 00:28 ART del
    // martes, pidió la rueda del martes, que no había pasado, y devolvió 500.
    targetDateIso = fechaObjetivoArg(new Date())
    targetDateMag = ddmmyyyy(targetDateIso)
  }

  // La ventana que se vuelve a barrer en cada corrida (ver LOOKBACK_DAYS).
  const windowStartIso = isoMenosDias(targetDateIso, LOOKBACK_DAYS)
  const windowStartMag = ddmmyyyy(windowStartIso)

  const supabase = requireServiceClient()
  const result = {
    date: targetDateIso,
    window: `${windowStartIso}..${targetDateIso}`,
    detailed_upserted: 0,
    detailed_days: [] as string[],
    inmag_upserted: 0,
    novillito_upserted: 0,
    usd_upserted: 0,
    usd_omitido: false,
    errors: [] as string[],
  }

  // 1. INMAG (haciinfo000011) de toda la ventana. Va PRIMERO: sus filas dicen qué días
  //    hubo rueda, y con eso se piden los precios detallados del paso 2.
  let inmagRows: ReturnType<typeof parseInmag> = []
  let inmagOk = false
  try {
    const urlInmag =
      `${URL_BASE_INMAG}?txtFECHAINI=${encodeURIComponent(windowStartMag)}` +
      `&txtFECHAFIN=${encodeURIComponent(targetDateMag)}&CP=&LISTADO=SI`
    const res = await fetch(urlInmag, { headers: { 'User-Agent': USER_AGENT } })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const html = await res.text()
    inmagRows = parseInmag(html)
    inmagOk = true
    if (inmagRows.length > 0) {
      const { error } = await supabase
        .from('mag_inmag_history')
        .upsert(inmagRows, { onConflict: 'date' })
      if (error) result.errors.push(`inmag upsert: ${error.message}`)
      else result.inmag_upserted = inmagRows.length
    }
    const ruedas = ruedasDeLaVentana(inmagRows, windowStartIso, targetDateIso)
    if (!hayRuedaReciente(ruedas, targetDateIso)) {
      // Cinco días sin ninguna rueda en la serie solo pasan si el MAG dejó de publicar o
      // cambió el DLL. Reemplaza el chequeo por día fijo (martes, miércoles y viernes):
      // el MAG también opera otros días y antes no se sabía qué día era rueda.
      result.errors.push(
        `inmag: la ventana ${windowStartMag}..${targetDateMag} no trajo ninguna rueda en los últimos 5 días — ¿cambió el DLL del MAG?`,
      )
    }
  } catch (err) {
    result.errors.push(
      `inmag fetch: ${err instanceof Error ? err.message : 'unknown'}`,
    )
  }

  // 2. Precios detallados (haciinfo000502), uno por cada rueda de la ventana que en la
  //    base esté incompleta. Los días de rueda salen del INMAG del paso 1, no de un día
  //    de la semana fijo. Volver a pedir es inocuo (upsert por date+subcategory), así
  //    que una corrida tardía o fallida se repara sola en los 10 días siguientes.
  if (inmagOk) {
    try {
      const ruedas = ruedasDeLaVentana(inmagRows, windowStartIso, targetDateIso)
      const filasEnBase = new Map<string, number>()
      if (ruedas.length > 0) {
        const { data, error } = await supabase
          .from('mag_prices_detailed')
          .select('date')
          .gte('date', windowStartIso)
          .lte('date', targetDateIso)
        if (error) throw new Error(`lectura de la base: ${error.message}`)
        for (const r of data ?? []) {
          const d = String((r as { date: string }).date).slice(0, 10)
          filasEnBase.set(d, (filasEnBase.get(d) ?? 0) + 1)
        }
      }
      for (const dia of ruedasAPedir(ruedas, filasEnBase)) {
        const diaMag = ddmmyyyy(dia)
        const urlDetailed =
          `${URL_BASE_DETAILED}?txtFECHAINI=${encodeURIComponent(diaMag)}` +
          `&txtFECHAFIN=${encodeURIComponent(diaMag)}&LISTADO=SI`
        const res = await fetch(urlDetailed, { headers: { 'User-Agent': USER_AGENT } })
        if (!res.ok) {
          result.errors.push(`detailed ${dia}: HTTP ${res.status}`)
          continue
        }
        const rows = parseDetallado(await res.text(), dia)
        const inmagDelDia = inmagRows.find((r) => r.date === dia)
        if (rows.length === 0) {
          // Rueda con INMAG calculado y tablero vacío = el formato cambió o el MAG no
          // publicó el detalle. Una rueda chica sin INMAG calculado puede no tenerlo.
          if (inmagDelDia?.inmag_calculated) {
            result.errors.push(`detailed ${dia}: el MAG no devolvió subcategorías para una rueda con INMAG`)
          }
          continue
        }
        const { error } = await supabase
          .from('mag_prices_detailed')
          .upsert(rows, { onConflict: 'date,subcategory' })
        if (error) result.errors.push(`detailed upsert ${dia}: ${error.message}`)
        else {
          result.detailed_upserted += rows.length
          result.detailed_days.push(dia)
        }
      }
    } catch (err) {
      result.errors.push(`detailed fetch: ${err instanceof Error ? err.message : 'unknown'}`)
    }
  }

  // 2b. Serie Novillitos 401/420 (haciinfo000307) para la misma fecha —
  //     mantiene mag_novillito_history al día tras el backfill 2005→hoy
  //     (scripts/backfill-novillitos.mjs). Nota: el DLL responde latin-1,
  //     pero acá solo parseamos dígitos/fechas → res.text() alcanza.
  try {
    const urlNov =
      `https://www.mercadoagroganadero.com.ar/dll/hacienda6.dll/haciinfo000307` +
      `?txtFECHAINI=${encodeURIComponent(windowStartMag)}` +
      `&txtFECHAFIN=${encodeURIComponent(targetDateMag)}`
    const res = await fetch(urlNov, { headers: { 'User-Agent': USER_AGENT } })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const html = await res.text()
    // Fila: Fecha | Máx | Mín | Prom | Mediana | Cabezas | Kgs | Kgs/Cab | Importe
    interface NovRow {
      date: string
      price_max: number | null
      price_min: number | null
      price_avg: number
      price_median: number | null
      head_count: number | null
      total_kgs: number | null
      kg_per_head: number | null
      total_amount: number | null
    }
    const novRows: NovRow[] = []
    for (const tr of html.matchAll(/<TR[^>]*>([\s\S]*?)<\/TR>/gi)) {
      const cells = [...tr[1].matchAll(/<T[DH][^>]*>([\s\S]*?)<\/T[DH]>/gi)]
        .map((c) => c[1].replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').trim())
        .filter(Boolean)
      if (cells.length < 9) continue
      const dm = cells[0].match(/(\d{2})\/(\d{2})\/(\d{4})/)
      if (!dm) continue
      const num = (v: string) => {
        const n = parseFloat(v.replace(/[$\s]/g, '').replace(/\./g, '').replace(',', '.'))
        return Number.isFinite(n) ? n : null
      }
      const [pMax, pMin, pAvg, pMed, cab, kgs, kgCab, imp] = cells.slice(1, 9).map(num)
      if (pAvg === null || pAvg <= 0) continue
      novRows.push({
        date: `${dm[3]}-${dm[2]}-${dm[1]}`,
        price_max: pMax,
        price_min: pMin,
        price_avg: pAvg,
        price_median: pMed && pMed > 0 ? pMed : null,
        head_count: cab !== null ? Math.round(cab) : null,
        total_kgs: kgs,
        kg_per_head: kgCab,
        total_amount: imp,
      })
    }
    if (novRows.length > 0) {
      const { error } = await supabase
        .from('mag_novillito_history')
        .upsert(novRows, { onConflict: 'date' })
      if (error) result.errors.push(`novillito upsert: ${error.message}`)
      else result.novillito_upserted = novRows.length
    }
  } catch (err) {
    result.errors.push(
      `novillito fetch: ${err instanceof Error ? err.message : 'unknown'}`,
    )
  }

  // El dólar se pide EN VIVO a dolarapi, así que solo se guarda cuando la fecha
  // pedida es la de hoy. El 28-12-2026 tres recargas manuales (?date=2026-09-01,
  // 2026-11-11 y 2026-11-27) pisaron el dólar de esos días con la cotización del
  // 28-12. Para fechas viejas, el dólar se recarga con scripts/backfill-usd-oficial.mjs.
  const guardaDolar = guardaDolarEnVivo(dateParam, new Date())
  if (!guardaDolar) result.usd_omitido = true
  if (guardaDolar) {
    // 3. USD blue today (dolarapi live endpoint) → usd_blue_history.
    //    Today's date only; the historical backfill runs separately.
    try {
      const res = await fetch(URL_DOLAR_BLUE, { headers: { 'User-Agent': USER_AGENT } })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const json = (await res.json()) as { compra?: number; venta?: number }
      if (typeof json.venta === 'number' || typeof json.compra === 'number') {
        const { error } = await supabase.from('usd_blue_history').upsert(
          [
            {
              date: targetDateIso,
              compra: typeof json.compra === 'number' ? json.compra : null,
              venta: typeof json.venta === 'number' ? json.venta : null,
            },
          ],
          { onConflict: 'date' },
        )
        if (error) result.errors.push(`usd upsert: ${error.message}`)
        else result.usd_upserted = 1
      }
    } catch (err) {
      result.errors.push(`usd fetch: ${err instanceof Error ? err.message : 'unknown'}`)
    }

    // 3b. USD OFICIAL today → usd_oficial_history (para las series largas en USD;
    //     backfill 2006→hoy: scripts/backfill-usd-oficial.mjs).
    try {
      const res = await fetch(URL_DOLAR_OFICIAL, { headers: { 'User-Agent': USER_AGENT } })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const json = (await res.json()) as { compra?: number; venta?: number }
      if (typeof json.venta === 'number' && json.venta > 0) {
        const { error } = await supabase.from('usd_oficial_history').upsert(
          [
            {
              date: targetDateIso,
              venta: json.venta,
              compra: typeof json.compra === 'number' ? json.compra : null,
              source: 'dolarapi',
            },
          ],
          { onConflict: 'date' },
        )
        if (error) result.errors.push(`usd oficial upsert: ${error.message}`)
      }
    } catch (err) {
      result.errors.push(
        `usd fetch: ${err instanceof Error ? err.message : 'unknown'}`,
      )
    }
  }

  const allEmpty =
    result.detailed_upserted === 0 &&
    result.inmag_upserted === 0 &&
    result.usd_upserted === 0
  // HTTP 500 cuando hubo errores: el workflow solo mira el http_code, así que un 200
  // con `ok:false` daba verde mientras la serie se congelaba. RC=0 no es valor.
  return NextResponse.json({
    ok: result.errors.length === 0,
    ...result,
    ...(allEmpty
      ? { note: 'Sin datos nuevos: la ventana ya estaba completa o no hubo rueda.' }
      : {}),
  }, { status: result.errors.length > 0 ? 500 : 200 })
}

export const GET = POST
