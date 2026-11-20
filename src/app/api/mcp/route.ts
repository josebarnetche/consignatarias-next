import { createHash } from 'node:crypto'
import { COLUMNAS_DEMANDA } from '@/lib/mercado/demanda-agregada'
import { esIntegracionAnonima, conAvisoIntegracion } from '@/lib/mcp/integracion'
import { conPuente } from '@/lib/mcp/puente'
import { esProbe } from '@/lib/mcp-probe'
import { panoramaContraparte, textoPanorama, type ConsultaMercado } from '@/lib/mcp/market-match'
import { validarContacto, consultaALead } from '@/lib/mcp/registrar-lead'
import { insertarLeadConDedupe } from '@/lib/leads/insertar-lead'
import type { LeadFila } from '@/lib/mercado/leads-mesa'
import { rematesDeLaRegion, sugerenciaPedido } from '@/lib/mcp/remates-region'
import { rematesAhora, ahoraArgentina, type FilaAhora } from '@/lib/mcp/remates-ahora'
import { construirPared, nombreDeFirma } from '@/lib/remates-en-vivo'
import { getCanonicalSlug } from '@/lib/data/consignataria-slugs'
import { NextRequest, NextResponse } from 'next/server'
import { requireServiceClient } from '@/lib/supabase'
import { authenticate } from '@/lib/api-auth'
import { logEvent } from '@/lib/ops'
import marketPrices from '@/lib/data/market-prices.json'
import rematesData from '@/lib/data/remates-calendario'
import { enriquecerRemate } from '@/lib/remates-enriq'
import { getConsignatariaLogoMap } from '@/lib/dal/consignatarias'
import frigorificosData from '@/lib/data/frigorificos.json'
import { isValidCategory, categoryLabel, getCurrentPrice, CATEGORY_VALUES } from '@/lib/price-alerts'
import {
  SANIDAD_DISCLAIMER, PLANES, CALENDARIO_AFTOSA_2026, REQUISITOS_MOVIMIENTO,
  FUENTES, fuentesDe, planPorId, zonaAftosaDe, decodeRenspa, DTE_INFO,
} from '@/lib/data/senasa-sanidad'
import { BPG_TEMAS, BPG_FUENTE } from '@/lib/data/bpg-ganaderas'
import { getLiquidacion, LIQUIDACION_CAVEAT } from '@/lib/data/liquidacion'
import { valuarTropa, valuarArrendamiento, KG_DEFAULT } from '@/lib/valuaciones'
import { valuarCampoTexto, TIERRA, TIERRA_PROVINCIAS, zonasDe } from '@/lib/valuacion-campos'
import { provinciaNombre } from '@/lib/ui/tokens'
import { getX402Config } from '@/lib/x402'
import { cotizarProUsdCents, proArsMensual, proMeses, validarSlugPro } from '@/lib/pro-x402'
import { CATEGORIAS_DEMANDA, crearDemanda, formatMatches, matchRemates, normalizarCategoria } from '@/lib/demanda'
import { enforceRateLimit, clientIp } from '@/lib/rate-limit-db'
import { techoListado, ventanaAcotada } from '@/lib/mcp/techo-listados'
import { aMensual, estacionalidad, rentaCampo } from '@/lib/mercado/senales'
import { bandaSemanal, type PuntoBanda } from '@/lib/mercado/banda-consignatarias'
import tierraData from '@/lib/data/tierra-por-kilo.json'
import internacionales from '@/lib/data/precios-internacionales.json'
import {
  SERIE_ARRANCA, VENTANA_GRATIS_DIAS, aplicarTecho, contarRuedasOcultas,
  formatearSerie, leerSerie, notaDeRecorte, resolverRango,
} from '@/lib/inmag-historico'
import {
  leerSerieVr,
  resumirSerieVr,
  rangoSerieVr,
  vrIsoRestar,
  categoriaALote,
  CATEGORIAS_CON_LOTE,
  VR_METODOLOGIA,
  VR_METODOLOGIA_URL,
  VR_SERIE_VENTANA_GRATIS_DIAS,
} from '@/lib/vr'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

/**
 * MCP server (Streamable HTTP, JSON-RPC 2.0) — "Consignatarias como servicio para IAs".
 *
 * Expone la data ganadera argentina como TOOLS que cualquier agente MCP (Claude,
 * Cursor, etc.) usa nativamente conectándose a https://www.consignatarias.com.ar/api/mcp
 *
 * Implementación propia (sin mcp-handler) para no arrastrar el conflicto zod v3/v4 ni
 * Redis: el subset que necesita un tool-server es chico — initialize / tools/list /
 * tools/call. TODOS los tools son públicos: `create_price_alert` tiene free tier
 * (3 alertas activas por origen sin key; con key Enterprise sin límite) y las
 * las 29 tools responden gratis y sin cupo; lo pago es la descarga masiva (/api/x402/*, exports Enterprise).
 */

// `title` es el nombre legible: es lo que muestran los clientes MCP y los directorios
// cuando listan el server. Sin él, un directorio cae en el slug ("consignatarias-cattle-market")
// y el server aparece sin nombre propio. `websiteUrl` le da a quién lo evalúa adónde ir.
const SERVER_INFO = {
  name: 'consignatarias',
  title: 'Consignatarias — Mercado Ganadero Argentino',
  version: '1.10.0',
  websiteUrl: 'https://www.consignatarias.com.ar/mcp',
}
// Versiones del protocolo MCP que soportamos. Somos tools-only + stateless, así que
// la compatibilidad es hacia adelante: negociamos la que pida el cliente si la conocemos.
// Si pide una desconocida NO devolvemos la última a ciegas: un cliente que pide
// 2026-03-26 no implementa 2026-07-28 y corta la conexión ("Server's protocol version
// is not supported") — bajamos a la más nueva que no sea posterior a la pedida.
// LATEST se emite además en el header MCP-Protocol-Version de cada respuesta
// (lo exige el spec 2026-07-28 — "routing-headers").
const SUPPORTED_PROTOCOL_VERSIONS = ['2026-07-28', '2025-06-18', '2025-03-26'] as const
const LATEST_PROTOCOL_VERSION = SUPPORTED_PROTOCOL_VERSIONS[0]
const OLDEST_PROTOCOL_VERSION = SUPPORTED_PROTOCOL_VERSIONS[SUPPORTED_PROTOCOL_VERSIONS.length - 1]

// Las versiones son fechas ISO: comparan lexicográficamente. SUPPORTED va de más
// nueva a más vieja, así que find() da la más nueva compatible con lo pedido.
function negotiateProtocolVersion(requested?: string): string {
  if (!requested) return LATEST_PROTOCOL_VERSION
  return SUPPORTED_PROTOCOL_VERSIONS.find((v) => v <= requested) ?? OLDEST_PROTOCOL_VERSION
}

// ── Tools (wrappers finos sobre data/lógica existente) ───────────────────────
/**
 * `structuredContent` (MCP 2025-06-18): el mismo dato que el texto, como objeto
 * JSON que valida contra el `outputSchema` de la tool. Se AGREGA al texto, nunca
 * lo reemplaza: hay una integración en producción que parsea la prosa.
 */
type ToolResult = {
  content: Array<{ type: 'text'; text: string }>
  isError?: boolean
  structuredContent?: Record<string, unknown>
  /** Metadatos MCP: cita y aviso para integraciones que no leen el texto. */
  _meta?: Record<string, unknown>
}
interface Tool {
  name: string
  description: string
  inputSchema: Record<string, unknown>
  /** JSON Schema del `structuredContent`. Solo se anuncia en tools/list si está. */
  outputSchema?: object
  requiresAuth?: boolean
  run: (args: Record<string, unknown>, req: NextRequest) => Promise<ToolResult>
}

// Títulos humanos por tool (annotation `title`) — Glama y los clientes MCP los muestran.
const TOOL_TITLES: Record<string, string> = {
  cattle_price_index: 'Índice Novillo (INMAG) hoy',
  inmag_history: 'Histórico del Índice Novillo (INMAG)',
  livestock_prices: 'Precios de hacienda por categoría',
  livestock_prices_detailed: 'Precios por subcategoría',
  macro_context: 'Contexto macro ganadero',
  herd_liquidation_index: 'Índice de Liquidación (% hembras)',
  upcoming_auctions: 'Próximos remates de hacienda',
  live_auctions: 'Remates en vivo ahora',
  find_livestock_broker: 'Buscar consignataria',
  broker_activity_ranking: 'Ranking de actividad de consignatarias',
  find_meat_plant: 'Buscar frigorífico',
  calculate_farmland_rent: 'Calcular arrendamiento rural',
  animal_health_plan: 'Plan sanitario SENASA (ficha)',
  fmd_vaccination_calendar: 'Calendario de vacunación antiaftosa',
  livestock_movement_rules: 'Requisitos sanitarios de movimiento',
  renspa_lookup: 'Validar / decodificar RENSPA',
  dte_lookup: 'DT-e (número de tropa) — referencia',
  good_farming_practices: 'Buenas Prácticas Ganaderas (BPG)',
  create_price_alert: 'Crear alerta de precio',
  // Las diez de abajo caían al slug: el directorio de conectores de Claude pide un título humano
  // por tool, y mcp-superficies.test.ts ahora exige que ninguna quede sin el suyo.
  price_seasonality: 'Estacionalidad del novillo en dólares',
  farmland_yield: 'Renta de un campo ganadero en dólares',
  international_price_gap: 'Brecha del novillo contra EE.UU., Uruguay y Australia',
  value_cattle_lot: 'Valuar una tropa de hacienda',
  consignatarias_band: 'Banda Consignatarias (dispersión semanal)',
  price_dispersion_history: 'Histórico de la dispersión de precios',
  value_farmland_rent: 'Arrendamiento de un campo al índice oficial',
  value_farmland: 'Valor de la hectárea por zona',
  cattle_buying_request: 'Publicar una búsqueda de hacienda para comprar',
  market_match: '¿Hay compradores o vendedores? (anónimo)',
  subscribe_broker_pro: 'PRO Consignataria: cotizar y activar en USDC',
}

// MCP tool annotations (spec 2025-03-26+): declaran el comportamiento de forma
// ESTRUCTURADA — es lo que Glama (y otros scorers) esperan para la dimensión
// "side effects / auth / destructive". Todas las tools son de solo lectura sobre
// datos de mercado (open-world) salvo las tres que crean un recurso: create_price_alert (la
// alerta) y cattle_buying_request (deja una demanda de compra que el agente de operaciones
// trabaja), más market_match, que con registrar: true deja el pedido en producer_leads. Hasta v1.238.0 la segunda se declaraba readOnly, y el directorio de conectores de
// Claude revisa justamente eso: una tool que escribe con readOnlyHint=true es motivo de rechazo.
const TOOLS_QUE_ESCRIBEN = new Set(['create_price_alert', 'cattle_buying_request', 'market_match'])
function toolAnnotations(t: Tool) {
  const readOnly = !TOOLS_QUE_ESCRIBEN.has(t.name)
  return {
    title: TOOL_TITLES[t.name] ?? t.name,
    readOnlyHint: readOnly, // no muta estado del mundo (solo consulta)
    destructiveHint: false, // ninguna borra/sobreescribe datos
    idempotentHint: readOnly, // repetir una lectura no cambia nada; crear_alerta sí genera otra
    openWorldHint: true, // consultan datos de mercado en vivo (fuente externa)
  }
}

/** `source` que pone scripts/scrape-auctions.mjs cuando el precio es observado en el MAG. */
const MAG_OBSERVADO = 'mercadoagroganadero.com.ar (observed)'
/** Ratios del respaldo sintético de scripts/scrape-auctions.mjs (fallbackRatios). */
const RATIO_SINTETICO: Record<string, string> = { novillos: '1,00', novillitos: '0,95', vaquillonas: '0,90', vacas: '0,72', toros: '0,65', terneros: '1,10' }

const prices = marketPrices as unknown as {
  inmag: { current: number; change: number; prev: number; series?: Array<{ date: string; value: number; volume: number }> }
  categories: Record<string, { current: number; change: number; prev?: number; sioWeek?: string; latestVolume?: number; source?: string; observedDate?: string | null; observado?: boolean }>
  corn: { current: number; change: number; unit: string }
  usdBlue: { current: number; change: number }
  usdOficial: { current: number; change: number }
  lastUpdate: string
}
const remates = rematesData as unknown as Array<{
  title: string; consignatariaName: string; consignatariaSlug: string; date: string
  time: string | null; location: string; province: string; mainCategory: string
  estimatedHeads: number | null; youtubeUrl: string | null; status: string
}>
const frigorificos = frigorificosData as unknown as Array<{
  cuit: string; name: string; matricula: string | null; province: string; stage: number; senasaActive?: boolean
}>

const ok = (text: string): ToolResult => ({ content: [{ type: 'text', text }] })
/** Texto + el mismo dato estructurado. La `fuente` la agrega conFuente() en el handler. */
const okData = (text: string, structuredContent: Record<string, unknown>): ToolResult => ({
  content: [{ type: 'text', text }],
  structuredContent,
})
const fail = (text: string): ToolResult => ({ content: [{ type: 'text', text }], isError: true })

/**
 * ¿La llamada trae una API key Enterprise válida?
 *
 * Acepta la key por header (Authorization: Bearer) o por el arg `api_key`, porque no
 * todos los clientes MCP dejan mandar headers propios.
 *
 * Una key INVÁLIDA es un error, no un free tier: si degradáramos en silencio, quien
 * cree estar autenticado se llevaría una serie recortada creyéndola completa y la
 * citaría como tal. Es el mismo criterio que usa create_price_alert.
 */
/** ¿Trae credencial válida? Para las tools de listado, donde una key inválida no
 *  es un error: simplemente no levanta el techo. */
async function tieneKey(
  args: Record<string, unknown>,
  req: NextRequest,
): Promise<boolean> {
  const r = await autorizacionEnterprise(args, req)
  return 'autorizado' in r && r.autorizado
}

async function autorizacionEnterprise(
  args: Record<string, unknown>,
  req: NextRequest,
): Promise<{ autorizado: boolean } | { error: string }> {
  const apiKeyArg = typeof args.api_key === 'string' ? args.api_key.trim() : ''
  let authReq = req
  if (!req.headers.get('authorization') && apiKeyArg) {
    const headers = new Headers(req.headers)
    headers.set('authorization', apiKeyArg.toLowerCase().startsWith('bearer ') ? apiKeyArg : `Bearer ${apiKeyArg}`)
    authReq = new NextRequest(req.url, { headers })
  }
  if (!authReq.headers.get('authorization')) return { autorizado: false }

  const auth = await authenticate(authReq)
  if (!auth.ok) {
    let motivo = ''
    try {
      const b = await auth.response.json()
      motivo = b?.error?.message || ''
    } catch {
      /* ignore */
    }
    return {
      error:
        `${motivo || 'API key inválida.'}\n\nLa key que pasaste no autentica. Reintentá sin key ` +
        `(la ventana abierta son ${VENTANA_GRATIS_DIAS} días) o gestioná tu key en ` +
        'https://www.consignatarias.com.ar/cuenta/api-keys',
    }
  }
  return { autorizado: true }
}

const fmt = (n: number) => '$' + Math.round(n).toLocaleString('es-AR')

// Ubicación limpia: evita duplicar la provincia cuando ya viene en location
// (635/763 remates traen "Ciudad, Provincia" + province → "…, Provincia, PROVINCIA").
function cleanLocation(location: string | null | undefined, province: string | null | undefined): string {
  const loc = (location || '').trim()
  const prov = (province || '').trim()
  if (!loc) return prov
  if (!prov || loc.toLowerCase().includes(prov.toLowerCase())) return loc
  return `${loc}, ${prov}`
}


/**
 * La serie del INMAG dolarizada al blue, completa desde 2015.
 *
 * Pagina a mano porque PostgREST capea en 1.000 filas sin avisar, y rellena el
 * blue hacia adelante: el dólar no cotiza fines de semana ni feriados y la rueda
 * del lunes se cuelga del viernes. Sin el forward-fill se pierde un tercio de las
 * ruedas y la estacionalidad se calcula sobre una serie con agujeros.
 */
async function serieInmagUsd(
  service: ReturnType<typeof requireServiceClient>,
): Promise<{ date: string; valor: number }[]> {
  const PAGE = 1000
  const inmag: { date: string; inmag_value: number | null }[] = []
  for (let from = 0; ; from += PAGE) {
    const { data } = await service
      .from('mag_inmag_history')
      .select('date, inmag_value')
      .order('date', { ascending: true })
      .range(from, from + PAGE - 1)
    const lote = (data || []) as typeof inmag
    inmag.push(...lote)
    if (lote.length < PAGE) break
  }
  const blue: { date: string; venta: number | null }[] = []
  for (let from = 0; ; from += PAGE) {
    const { data } = await service
      .from('usd_blue_history')
      .select('date, venta')
      .order('date', { ascending: true })
      .range(from, from + PAGE - 1)
    const lote = (data || []) as typeof blue
    blue.push(...lote)
    if (lote.length < PAGE) break
  }
  const porFecha = new Map(blue.filter((b) => b.venta).map((b) => [b.date, Number(b.venta)]))
  const fechas = [...new Set([...blue.map((b) => b.date), ...inmag.map((i) => i.date)])].sort()
  const lleno = new Map<string, number>()
  let ultimo: number | null = null
  for (const f of fechas) {
    if (porFecha.has(f)) ultimo = porFecha.get(f)!
    if (ultimo) lleno.set(f, ultimo)
  }
  return inmag
    .filter((r) => r.inmag_value && lleno.get(r.date))
    .map((r) => ({ date: r.date, valor: Number(r.inmag_value) / lleno.get(r.date)! }))
}


/**
 * Nombres viejos → nombres nuevos.
 *
 * El 07-10-2026 se unificó el naming: la review automática de Glama (4,1/5) marcó
 * que mezclábamos inglés y español —`get_indice_novillo` junto a
 * `broker_activity_ranking`— y que los patrones eran inconsistentes: unos con
 * prefijo `get_`, otros verbos, otros sustantivos pelados. Ahora la regla es una:
 * **todo en castellano**, sustantivo para lo que devuelve un dato y verbo para lo
 * que hace algo (`buscar_`, `valuar_`, `calcular_`, `crear_`, `contratar_`).
 *
 * Los nombres viejos siguen funcionando y no se van a quitar: un cliente MCP
 * configurado contra la v1.5 no se tiene que enterar de que renombramos. Cambiar
 * un nombre de tool rompe integraciones ajenas en silencio, y eso no se hace.
 */
const ALIAS_DE_TOOL: Record<string, string> = {
  get_indice_novillo: 'cattle_price_index',
  get_inmag_historico: 'inmag_history',
  get_precios_hacienda: 'livestock_prices',
  get_precios_detallados: 'livestock_prices_detailed',
  get_contexto_macro: 'macro_context',
  get_indice_liquidacion: 'herd_liquidation_index',
  get_vr_historico: 'price_dispersion_history',
  list_remates: 'upcoming_auctions',
  get_estacionalidad: 'price_seasonality',
  get_renta_campo: 'farmland_yield',
  indice_novillo: 'cattle_price_index',
  inmag_historico: 'inmag_history',
  precios_hacienda: 'livestock_prices',
  precios_detallados: 'livestock_prices_detailed',
  contexto_macro: 'macro_context',
  indice_liquidacion: 'herd_liquidation_index',
  vr_historico: 'price_dispersion_history',
  estacionalidad_precio: 'price_seasonality',
  renta_campo: 'farmland_yield',
  remates_programados: 'upcoming_auctions',
  remates_en_vivo: 'live_auctions',
  buscar_consignataria: 'find_livestock_broker',
  buscar_frigorifico: 'find_meat_plant',
  actividad_consignatarias: 'broker_activity_ranking',
  valuar_tropa: 'value_cattle_lot',
  valuar_campo: 'value_farmland',
  valuar_arrendamiento_campo: 'value_farmland_rent',
  calcular_arrendamiento: 'calculate_farmland_rent',
  sanidad_plan: 'animal_health_plan',
  sanidad_calendario_aftosa: 'fmd_vaccination_calendar',
  sanidad_requisitos_movimiento: 'livestock_movement_rules',
  sanidad_renspa: 'renspa_lookup',
  sanidad_dte_tropa: 'dte_lookup',
  buenas_practicas: 'good_farming_practices',
  crear_alerta_precio: 'create_price_alert',
  contratar_pro_consignataria: 'subscribe_broker_pro',
  quiero_comprar: 'cattle_buying_request',
}


// ── outputSchema de las tools con structuredContent ──────────────────────────
// Cada objeto lleva `fuente` (la agrega conFuente() con el nombre canónico, así
// que también la reciben las llamadas por alias). Los números son los mismos que
// el texto: cada tool calcula una vez y deriva texto y objeto de ahí.
const num = { type: 'number' } as const
const str = { type: 'string' } as const
const bool = { type: 'boolean' } as const
const numONull = { type: ['number', 'null'] } as const
const strONull = { type: ['string', 'null'] } as const
const FUENTE_SCHEMA = {
  type: 'object',
  description: 'Cita: página de consignatarias.com.ar que respalda el dato (utm_source=mcp) y fecha de consulta ISO (hora argentina).',
  properties: { url: str, consultado: str },
  required: ['url', 'consultado'],
}
const conFuenteSchema = (properties: Record<string, unknown>, required: string[]) => ({
  type: 'object',
  properties: { ...properties, fuente: FUENTE_SCHEMA },
  required: [...required, 'fuente'],
})

const OUTPUT_CATTLE_PRICE_INDEX = conFuenteSchema(
  {
    inmag: num, date: str, volume: numONull,
    change_dia_pct: num, prev_date: strONull, prev: numONull,
    avg_5_ruedas: numONull, change_vs_avg5_pct: numONull, prev_low_volume: bool,
    unit: str, metric: str,
  },
  ['inmag', 'date', 'change_dia_pct', 'unit', 'metric'],
)
const OUTPUT_LIVESTOCK_PRICES = conFuenteSchema(
  {
    metric: str,
    week: strONull,
    prices: {
      type: 'object',
      description: 'Por categoría: precio ARS/kg vivo y cabezas de la observación. estimado: true = no observado, derivado del INMAG (ver metodo).',
      additionalProperties: { type: 'object', properties: { price: num, head: numONull, estimado: bool, metodo: strONull }, required: ['price', 'head'] },
    },
  },
  ['metric', 'week', 'prices'],
)
const OUTPUT_MACRO_CONTEXT = conFuenteSchema(
  {
    usd_blue: num, usd_oficial: num, maiz_usd_tn: num, maiz_ars_kg: num,
    novillo_ars_kg: num, kg_maiz_por_kg_novillo: num,
    indice_arrendamiento_oficial: { type: ['object', 'null'], properties: { index: num, date: str } },
  },
  ['usd_blue', 'usd_oficial', 'maiz_usd_tn', 'maiz_ars_kg', 'novillo_ars_kg', 'kg_maiz_por_kg_novillo', 'indice_arrendamiento_oficial'],
)
const REMATE_SCHEMA = {
  type: 'object',
  properties: {
    date: str, time: strONull, consignataria: str, consignataria_slug: strONull,
    lugar: str, provincia: str, categoria: strONull, en_vivo: bool,
    pin: {
      type: ['object', 'null'],
      description: 'Ubicación del remate. precision "predio" = el lugar del remate (Sociedad Rural, feria); "localidad" = centro del pueblo.',
      properties: { lat: num, lng: num, precision: str, predio: strONull, maps_url: str },
    },
    logo_url: { type: ['string', 'null'], description: 'Logo de la consignataria (de su sitio web).' },
    web_firma: { type: ['string', 'null'], description: 'Sitio web de la consignataria.' },
  },
  required: ['date', 'time', 'consignataria', 'lugar', 'provincia', 'categoria', 'en_vivo'],
}
const OUTPUT_UPCOMING_AUCTIONS = conFuenteSchema(
  {
    remates: { type: 'array', items: REMATE_SCHEMA },
    region: {
      type: 'object',
      description: 'Solo cuando la provincia pedida no tiene remates: los más cercanos, de su región.',
      properties: { codigo: strONull, nombre: str, remates: { type: 'array', items: REMATE_SCHEMA } },
      required: ['codigo', 'nombre', 'remates'],
    },
    sugerencia: str,
    corte: { type: 'string', description: 'Presente solo si el listado se cortó por el techo de consultas.' },
  },
  ['remates'],
)
const FILA_AHORA_SCHEMA = {
  type: 'object',
  properties: {
    consignataria: str, consignataria_slug: strONull, hora: strONull, lugar: str,
    provincia: str, categoria: strONull,
    ver: { type: ['string', 'null'], description: 'Link a la transmisión. Solo en al_aire.' },
  },
  required: ['consignataria', 'consignataria_slug', 'hora', 'lugar', 'provincia', 'categoria', 'ver'],
}
const OUTPUT_LIVE_AUCTIONS = conFuenteSchema(
  {
    hora_argentina: str,
    al_aire: { type: 'array', items: FILA_AHORA_SCHEMA, description: 'Con transmisión al aire ahora (YouTube o nuestro capturador).' },
    en_horario: { type: 'array', items: FILA_AHORA_SCHEMA, description: 'Según el calendario, entre la hora de inicio y 3 h después, sin transmisión que lo confirme.' },
    mas_tarde: { type: 'array', items: FILA_AHORA_SCHEMA, description: 'Hoy, todavía no empezó.' },
    sin_hora: { type: 'array', items: FILA_AHORA_SCHEMA, description: 'Hoy, sin hora informada por la firma.' },
  },
  ['hora_argentina', 'al_aire', 'en_horario', 'mas_tarde', 'sin_hora'],
)
const OUTPUT_VALUE_CATTLE_LOT = conFuenteSchema(
  {
    categoria: str, cabezas: num, kg_promedio: num, kg_asumido: bool,
    precio_kg_ars: num, precio_kg_mag: num, brecha_vs_mag_pct: num,
    total_ars: num, total_usd_blue: num, total_usd_oficial: num,
    usd_blue: num, usd_oficial: num, fecha_indice: str,
    origen: { type: 'string', description: 'De dónde salen los precios (MAG + dolarapi.com).' },
    provincia: strONull,
    referencia: { type: 'object', description: 'Referencia VR v1.0: banda observada, ventana y límites.' },
    valuacion: {
      type: 'object',
      properties: { conservador_ars: num, central_ars: num, optimista_ars: num, uso_banda: bool },
      required: ['conservador_ars', 'central_ars', 'optimista_ars', 'uso_banda'],
    },
  },
  ['categoria', 'cabezas', 'kg_promedio', 'precio_kg_ars', 'precio_kg_mag', 'total_ars', 'total_usd_blue', 'total_usd_oficial', 'valuacion'],
)
const OUTPUT_MARKET_MATCH = conFuenteSchema(
  {
    // Consulta: el panorama AGREGADO. Nunca datos de un lead.
    vertical: { type: 'string', enum: ['hacienda', 'campos'] },
    ladoBuscado: str,
    hay: bool,
    // Rangos ("2 a 4"), nunca conteos exactos ni volumen: se deducían por diferencia.
    grupos: {
      type: 'array',
      items: { type: 'object', properties: { zona: str, rango: str }, required: ['zona', 'rango'] },
    },
    // Registro (registrar: true): siempre la misma respuesta. Ni número de pedido ni
    // "ya existía": eso revelaba si un email tenía un pedido abierto.
    registrado: bool,
  },
  [],
)

const TOOLS: Tool[] = [
  {
    name: 'cattle_price_index',
    description:
      'INMAG diario del Mercado Agroganadero (MAG/Cañuelas): novillo de referencia HOY en ARS/kg vivo, ponderado por volumen. Devuelve valor, volumen, variación vs rueda previa (marca ruedas flacas) y promedio 5 ruedas. Sin args. Histórico: inmag_history. NO da precios por categoría (livestock_prices, semanal) ni subcategoría (livestock_prices_detailed); no comparar 1:1. [EN] Today\'s Argentine cattle price index (INMAG): live-weight steer reference price in ARS/kg, volume-weighted, plus the daily change.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    outputSchema: OUTPUT_CATTLE_PRICE_INDEX,
    async run() {
      const series = prices.inmag.series || []
      const n = series.length
      if (n === 0) {
        const { current, change, prev } = prices.inmag
        return okData(
          `Índice Novillo (INMAG) — ${prices.lastUpdate}\nHoy: ${fmt(current)}/kg vivo (${change >= 0 ? '+' : ''}${change}% vs ${fmt(prev)})`,
          {
            inmag: current, date: prices.lastUpdate, volume: null,
            change_dia_pct: change, prev_date: null, prev,
            avg_5_ruedas: null, change_vs_avg5_pct: null, prev_low_volume: false,
            unit: 'ARS/kg vivo', metric: 'inmag_daily_volume_weighted',
          },
        )
      }
      const hoy = series[n - 1]
      const prevRueda = n > 1 ? series[n - 2] : null
      const last5 = series.slice(-5)
      const avg5 = last5.reduce((s, p) => s + p.value, 0) / last5.length
      const diaChange = prevRueda ? ((hoy.value - prevRueda.value) / prevRueda.value) * 100 : 0
      const vsAvg = avg5 ? ((hoy.value - avg5) / avg5) * 100 : 0
      // Flag de rueda flaca: la INMAG diaria es ruidosa y una rueda de bajo volumen
      // puede exagerar el % día-a-día. Comparamos el volumen previo con la mediana reciente.
      const recentVols = last5.map((p) => p.volume).sort((a, b) => a - b)
      const medVol = recentVols[Math.floor(recentVols.length / 2)] || 0
      const thinPrev = !!prevRueda && medVol > 0 && prevRueda.volume < medVol * 0.6
      const data = {
        inmag: hoy.value, date: hoy.date, volume: hoy.volume,
        change_dia_pct: Math.round(diaChange * 10) / 10, prev_date: prevRueda?.date ?? null, prev: prevRueda?.value ?? null,
        avg_5_ruedas: Math.round(avg5 * 100) / 100, change_vs_avg5_pct: Math.round(vsAvg * 10) / 10,
        prev_low_volume: thinPrev, unit: 'ARS/kg vivo', metric: 'inmag_daily_volume_weighted',
      }
      return okData(
        `Índice Novillo (INMAG) — ${hoy.date}\n` +
          `Hoy: ${fmt(hoy.value)}/kg vivo · volumen ${hoy.volume.toLocaleString('es-AR')} cab\n` +
          (prevRueda
            ? `Variación vs rueda previa (${prevRueda.date}, ${fmt(prevRueda.value)}): ${diaChange >= 0 ? '+' : ''}${diaChange.toFixed(1)}%` +
              (thinPrev ? ' ⚠ la rueda previa fue de bajo volumen; la variación diaria puede exagerar' : '') + '\n'
            : '') +
          `Tendencia: promedio últimas 5 ruedas ${fmt(avg5)} — hoy ${vsAvg >= 0 ? '+' : ''}${vsAvg.toFixed(1)}% vs esa media\n` +
          `Métrica: índice DIARIO ponderado por volumen del canal formal MAG (Cañuelas). Los precios por categoría (livestock_prices) son una observación SEMANAL distinta — no comparar 1:1.\n\n` +
          JSON.stringify(data),
        data,
      )
    },
  },
  {
    name: 'inmag_history',
    description:
      'Serie histórica del Índice Novillo (INMAG) — TENDENCIA. Serie diaria desde 2015-01-05: MAG/Cañuelas desde may-2022, antes era Mercado de Liniers (índice empalmado; la respuesta lo aclara cuando el rango cruza esa frontera). Devuelve valor inicial y final, variación %, mínimo, máximo, nº de ruedas y una muestra (~8 puntos). Índice DIARIO ponderado por volumen, en ARS o en USD (dólar blue). Para una fecha puntual, desde=hasta. Si necesitás la serie fila por fila para cargarla en tu propio modelo, eso va por API key Enterprise o US$0,25 en USDC vía x402 (/api/x402/inmag-historico). Valor de HOY → cattle_price_index; por categoría (semanal) → livestock_prices, no comparar 1:1. [EN] Historical Argentine cattle price index (INMAG) since 2015, in ARS or USD.',
    inputSchema: {
      type: 'object',
      properties: {
        dias: { type: 'number', description: 'Ventana en días hacia atrás (default 30, máx 5000; la serie arranca 2015-01-05). Sin techo: cualquier ventana responde gratis. Ignorado si se pasa desde/hasta.' },
        desde: { type: 'string', description: 'Fecha inicial YYYY-MM-DD (opcional; la serie arranca 2015-01-05)' },
        hasta: { type: 'string', description: 'Fecha final YYYY-MM-DD (opcional; default hoy). desde=hasta consulta una fecha puntual.' },
        moneda: { type: 'string', enum: ['ars', 'usd'], description: 'ars (default) o usd — conversión por dólar blue venta, último valor conocido a cada fecha (regla de /mercado/novillo-historico)' },
        api_key: { type: 'string', description: 'API key Enterprise (cnsg_live_...). Opcional y ya no necesaria para la consulta: sirve para la descarga masiva fila por fila y los exports. Si ya va por el header Authorization: Bearer, no hace falta acá.' },
      },
      additionalProperties: false,
    },
    async run(args, req) {
      const hoy = new Date().toISOString().slice(0, 10)
      const moneda = args.moneda === 'usd' ? 'usd' : 'ars'

      const pedido = resolverRango(args, hoy)
      if ('error' in pedido) return fail(pedido.error)

      // DE-GATEADO (03-10-2026): la CONSULTA no tiene techo de profundidad. Esta tool
      // devuelve análisis + una muestra de ~8 puntos a cualquier ventana; lo que sigue
      // detrás de la key o del x402 es la DESCARGA MASIVA fila por fila
      // (/api/x402/inmag-historico y el export Enterprise), que es donde el sector
      // cobra: redistribución, no consulta. Ver mcp-doctrina.test.ts.
      // Una key inválida sigue siendo error y no degrada en silencio.
      const auth = await autorizacionEnterprise(args, req)
      if ('error' in auth) return fail(auth.error)

      const { rango, recorte } = aplicarTecho(pedido, true)

      const service = requireServiceClient()
      const serie = await leerSerie(service, rango, moneda)
      if ('error' in serie) return fail(serie.error)
      if (serie.rows.length === 0) {
        return ok(
          `Sin ruedas INMAG en el rango ${rango.label}. La serie arranca el ${SERIE_ARRANCA} y solo hay ` +
            `valor en días de rueda (Lun-Vie, sin feriados).`,
        )
      }

      const { texto, data } = formatearSerie(serie.rows, rango, moneda, fmt)
      if (!recorte) return ok(`${texto}\n\n${JSON.stringify(data)}`)

      // Recortada: el JSON lo dice explícito para que un agente lo detecte sin
      // tener que leer la prosa, y no presente el tramo abierto como la serie entera.
      const ruedasOcultas = await contarRuedasOcultas(service, recorte)
      return ok(
        texto +
          notaDeRecorte(recorte, ruedasOcultas) +
          '\n\n' +
          JSON.stringify({
            ...data,
            recortado: true,
            desde_pedido: recorte.desdePedido,
            ruedas_ocultas: ruedasOcultas,
            ventana_gratis_dias: VENTANA_GRATIS_DIAS,
            serie_completa: 'Disponible fila por fila con API key Enterprise o por US$0,25 en USDC vía x402: GET https://www.consignatarias.com.ar/api/x402/inmag-historico con los mismos params.',
          }),
      )
    },
  },
  {
    name: 'livestock_prices',
    description:
      'Precios de hacienda por categoría (novillos, novillitos, vaquillonas, vacas, toros) del Mercado Agroganadero: observación SEMANAL del SIO, ARS/kg vivo. terneros no lo opera el MAG: sale estimado (INMAG × 1,10, estimado: true) o, si hay dato observado de otra fuente, con esa fuente y su fecha. Cada una: precio actual, cabezas y aviso si <200 cab (pocos datos). categoria (enum) filtra una; sin arg, todas. NO es el INMAG diario (cattle_price_index, no comparar 1:1) ni subcategorías (livestock_prices_detailed). [EN] Argentine cattle prices by category (steer, young steer, heifer, cow, bull, calf), ARS per live kilogram.',
    inputSchema: {
      type: 'object',
      properties: {
        categoria: { type: 'string', enum: Object.keys((marketPrices as { categories: object }).categories) },
      },
      additionalProperties: false,
    },
    outputSchema: OUTPUT_LIVESTOCK_PRICES,
    async run(args) {
      const cat = typeof args.categoria === 'string' ? args.categoria : null
      const entries = Object.entries(prices.categories).filter(([k]) => !cat || k === cat)
      if (entries.length === 0) return fail(`Categoría desconocida. Válidas: ${Object.keys(prices.categories).join(', ')}`)
      // `sioWeek` quedó fosilizado en "Sem 9" desde el 10-03 (el scraper nunca lo escribe):
      // la referencia temporal es la fecha de la última rueda observada del MAG.
      const week =
        entries.filter(([, v]) => v.source === MAG_OBSERVADO).map(([, v]) => v.observedDate).find(Boolean) || null
      // Solo es observación lo que el scraper trajo del MAG. El resto (terneros siempre:
      // el MAG no los opera) es INMAG × ratio fijo y se declara así, nunca como dato del SIO.
      // También a la integración anónima (Misiones): es quien más recibe este número
      // (decisión de José, 20-11, «Misiones también»).
      // Observado = lo dice el scraper (`observado: true`, p. ej. el ternero mensual de MAGyP) o viene del MAG.
      const esObservado = (v: { source?: string; observado?: boolean }) => v.observado === true || v.source === MAG_OBSERVADO
      const metodoDe = (k: string, v: { source?: string; observado?: boolean }) =>
        esObservado(v) ? null : `INMAG × ${RATIO_SINTETICO[k] ?? 'ratio fijo'} (el MAG no opera ${k}: no es un precio observado)`
      // Observado fuera del SIO semanal (otra fuente u otra frecuencia): se dice cuál y de cuándo.
      const otraFuente = (v: { source?: string; observedDate?: string | null; observado?: boolean }) =>
        esObservado(v) && v.source !== MAG_OBSERVADO ? ` · fuente: ${v.source ?? 's/d'}${v.observedDate ? ` (${v.observedDate})` : ''}` : ''
      const lines = entries.map(([k, v]) => {
        const vol = v.latestVolume
        const thin = vol != null && vol < 200
        const metodo = metodoDe(k, v)
        if (metodo) return `${k}: ${fmt(v.current)}/kg · ESTIMADO: ${metodo}`
        return `${k}: ${fmt(v.current)}/kg${vol != null ? ` · ${vol} cab` : ''}${thin ? ' (pocos datos)' : ''}${otraFuente(v)}`
      })
      const data = {
        metric: 'sio_weekly_by_category', week,
        prices: Object.fromEntries(entries.map(([k, v]) => {
          const metodo = metodoDe(k, v)
          return [k, { price: v.current, head: metodo ? null : v.latestVolume ?? null, estimado: metodo != null, metodo }]
        })),
      }
      return okData(
        `Precios de hacienda por categoría — observación SIO ${week ? `(última rueda: ${week})` : 'semanal'}, ARS/kg vivo\n` +
          `⚠ Métrica SEMANAL por categoría — distinta del índice INMAG diario (ver cattle_price_index). No comparar 1:1.\n` +
          `${lines.join('\n')}\n\n` +
          JSON.stringify(data),
        data,
      )
    },
  },
  {
    name: 'livestock_prices_detailed',
    description:
      'Precios por SUBCATEGORÍA del Mercado Agroganadero (MAG/Cañuelas), último día hábil: ej. "NOVILLOS Regular +430", "VACAS Conserva Buena" — mín/prom/máx en ARS/kg vivo + cabezas. Más granular que livestock_prices (categorías); NO es el índice INMAG diario (cattle_price_index). Param opcional grupo (novillos/novillitos/vaquillonas/vacas/toros); sin filtro, todas. [EN] Argentine cattle prices by sub-category with min/avg/max and head count.',
    inputSchema: {
      type: 'object',
      properties: {
        grupo: { type: 'string', enum: ['novillos', 'novillitos', 'vaquillonas', 'vacas', 'toros'] },
      },
      additionalProperties: false,
    },
    async run(args) {
      const grupo = typeof args.grupo === 'string' ? args.grupo.toLowerCase() : null
      const service = requireServiceClient()
      const { data: latest } = await service
        .from('mag_prices_detailed')
        .select('date')
        .order('date', { ascending: false })
        .limit(1)
        .maybeSingle()
      if (!latest?.date) return ok('Sin datos de precios detallados por ahora.')
      let qb = service
        .from('mag_prices_detailed')
        .select('subcategory, category_group, price_min, price_avg, price_max, head_count')
        .eq('date', latest.date)
      if (grupo) qb = qb.eq('category_group', grupo)
      const { data, error } = await qb.order('category_group')
      if (error) return fail('Error leyendo precios detallados.')
      if (!data || data.length === 0) return ok('Sin subcategorías para ese filtro.')
      const lines = data.map(
        (r) =>
          `${r.subcategory}: prom ${r.price_avg != null ? fmt(Number(r.price_avg)) : 's/d'}` +
          `${r.price_min != null && r.price_max != null ? ` (${fmt(Number(r.price_min))}–${fmt(Number(r.price_max))})` : ''}` +
          `${r.head_count ? ` · ${r.head_count} cab` : ''}`,
      )
      return ok(`Precios detallados por subcategoría — ${latest.date} (ARS/kg vivo)\n${lines.join('\n')}`)
    },
  },
  {
    name: 'macro_context',
    description:
      'Contexto macro del mercado ganadero argentino, sin parámetros: dólar blue y oficial (ARS), maíz FOB (USD/tn y ARS/kg), novillo INMAG (ARS/kg) y el spread novillo/maíz (kg de maíz que compra 1 kg novillo; proxy de rentabilidad de feedlot); y, si hay, índice de arrendamiento MAG (ARS/kg). NO da la serie INMAG (→cattle_price_index) ni precios por categoría (→livestock_prices). [EN] Argentine macro context for cattle trading: parallel and official USD rates, FOB corn, and the steer/corn spread.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    outputSchema: OUTPUT_MACRO_CONTEXT,
    async run() {
      const maizArsKg = (prices.corn.current * prices.usdBlue.current) / 1000 // USD/tn → ARS/kg
      const novilloArsKg = prices.inmag.current
      const kgMaizPorKgNovillo = maizArsKg > 0 ? novilloArsKg / maizArsKg : 0
      const arrOficial = (prices as { arrendamientoOficial?: { index: number; date: string } }).arrendamientoOficial ?? null
      const data = {
        usd_blue: prices.usdBlue.current,
        usd_oficial: prices.usdOficial.current,
        maiz_usd_tn: prices.corn.current,
        maiz_ars_kg: Math.round(maizArsKg * 100) / 100,
        novillo_ars_kg: novilloArsKg,
        kg_maiz_por_kg_novillo: Math.round(kgMaizPorKgNovillo * 10) / 10,
        indice_arrendamiento_oficial: arrOficial ?? null,
      }
      return okData(
        `Contexto macro — ${prices.lastUpdate}\n` +
          `Dólar blue: ${fmt(prices.usdBlue.current)} ARS · oficial: ${fmt(prices.usdOficial.current)} ARS\n` +
          `Maíz FOB: USD ${prices.corn.current}/tn (≈ ${fmt(maizArsKg)} ARS/kg)\n` +
          `Novillo (INMAG): ${fmt(novilloArsKg)} ARS/kg\n` +
          `Spread novillo/maíz: ${kgMaizPorKgNovillo.toFixed(1)} kg de maíz por kg de novillo\n` +
          (arrOficial ? `Índice arrendamiento oficial (MAG): ${fmt(arrOficial.index)} ARS/kg (${arrOficial.date})\n` : '') +
          `\n` +
          JSON.stringify(data),
        data,
      )
    },
  },
  {
    name: 'herd_liquidation_index',
    description:
      'Índice de Liquidación: participación de HEMBRAS (vacas + vaquillonas) en la hacienda operada en el Mercado Agroganadero (Cañuelas), indicador adelantado de liquidación (descarga de vientres) contra retención (armado de rodeo). Sin parámetros. Devuelve la lectura mensual de Cañuelas (desde 2026) con su interpretación y las últimas 4 lecturas, el ancla nacional actual si está publicada (acumulado del año, informe mensual MAGyP), el mínimo, máximo y último de la faena de hembras NACIONAL 1998-2025 (MAGyP mensual + IPCVA trimestral) y un JSON con la serie. Cañuelas corre por encima de la faena nacional: no comparar los niveles 1:1. Mide el ciclo del rodeo, no el precio: para el precio usá cattle_price_index o livestock_prices; para la época del año, price_seasonality; para dólar y maíz, macro_context. [EN] Share of females in Argentine cattle slaughter: herd liquidation vs rebuilding.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    async run() {
      const { actual, canuelas, nacional, nacionalActual, interpretacion, fuenteNacional } = await getLiquidacion()
      if (!actual) return ok('Índice de Liquidación — sin dato reciente del mercado.')
      const recientes = canuelas.slice(-4).map((p) => `${p.mes}: ${p.pct}% (${p.cabezas?.toLocaleString('es-AR')} cab)`).join(' · ')
      const natMin = nacional.reduce((m, p) => (p.pct < m.pct ? p : m), nacional[0])
      const natMax = nacional.reduce((m, p) => (p.pct > m.pct ? p : m), nacional[0])
      const anclaNac = nacionalActual?.pct_hembras != null
        ? `Ancla nacional actual (faena, acumulado a ${nacionalActual.mes_informe}): ${nacionalActual.pct_hembras}%${nacionalActual.pct_hembras_anio_previo != null ? ` (vs ${nacionalActual.pct_hembras_anio_previo}% el año previo)` : ''}. Fuente: informe mensual MAGyP.\n`
        : ''
      return ok(
        `Índice de Liquidación (% hembras) — lectura de Cañuelas ${actual.mes}: ${actual.pct}%\n` +
          `${interpretacion}\n\n` +
          `Serie Cañuelas reciente: ${recientes}\n\n` +
          `${anclaNac}` +
          `Contexto histórico — faena de hembras NACIONAL (mensual MAGyP/DNCCA 1998-2019 + trimestral IPCVA 2019-2025): mínimo ${natMin.pct}% (${natMin.mes}, retención), máximo ${natMax.pct}% (${natMax.mes}, liquidación), último ${nacional[nacional.length - 1].pct}% (${nacional[nacional.length - 1].mes}).\n\n` +
          `${LIQUIDACION_CAVEAT}\n` +
          JSON.stringify({
            metric: 'participacion_hembras',
            canuelas_actual_pct: actual.pct, mes: actual.mes, cabezas: actual.cabezas,
            canuelas_serie: canuelas,
            nacional_actual: nacionalActual?.pct_hembras != null ? { pct: nacionalActual.pct_hembras, periodo: nacionalActual.mes_informe, anio_previo: nacionalActual.pct_hembras_anio_previo } : null,
            nacional_min: { pct: natMin.pct, mes: natMin.mes }, nacional_max: { pct: natMax.pct, mes: natMax.mes },
            nacional_ultimo: nacional[nacional.length - 1], fuente_nacional: fuenteNacional.url,
          }),
      )
    },
  },
  {
    name: 'upcoming_auctions',
    description:
      'Calendario de próximos remates de hacienda en Argentina: de hoy (hora argentina) en adelante, ordenados por fecha. Devuelve fecha, hora, consignataria, localidad/provincia, categoría principal, si el remate tiene link de transmisión, el pin del lugar (lat/lng y link a Google Maps; precision dice si es el predio o el centro del pueblo) y el logo y sitio web de la firma. Params: provincia (subcadena, opcional), limite (default 10, máx 50). Qué se está rematando AHORA → live_auctions. No da precios ni INMAG: usá livestock_prices/cattle_price_index. [EN] Calendar of upcoming Argentine cattle auctions, filterable by province.',
    inputSchema: {
      type: 'object',
      properties: {
        provincia: { type: 'string', description: 'Filtra por provincia (ej. "Buenos Aires")' },
        limite: { type: 'number', minimum: 1, maximum: 50, description: 'Máximo de remates (default 10, tope 50)' },
      },
      additionalProperties: false,
    },
    outputSchema: OUTPUT_UPCOMING_AUCTIONS,
    async run(args, req) {
      // Fecha ARGENTINA: con la de UTC, de 21 a 24 h los remates de hoy desaparecían.
      const today = ahoraArgentina().fecha
      const prov = typeof args.provincia === 'string' ? args.provincia.toLowerCase() : null
      const techo = await techoListado({
        tool: 'upcoming_auctions', req, autorizado: await tieneKey(args, req),
        pedido: typeof args.limite === 'number' ? args.limite : undefined,
        tope: 50, porDefecto: 10, enumera: !prov,
      })
      if (techo.corte) return okData(techo.corte, { remates: [], corte: techo.corte })
      const limite = techo.limite
      const logosPerfil = await logosPerfilCache()
      // Cada remate se arma UNA vez; la línea de texto y la fila estructurada salen de ahí.
      const fila = (r: (typeof remates)[number]) => {
        const e = enriquecerRemate(r, logosPerfil)
        return {
        date: r.date,
        time: e.hora,
        consignataria: r.consignatariaName,
        consignataria_slug: r.consignatariaSlug ?? null,
        lugar: cleanLocation(r.location, r.province),
        provincia: r.province,
        categoria: r.mainCategory || null,
        en_vivo: !!r.youtubeUrl,
        pin: e.pin,
        logo_url: e.logo_url,
        web_firma: e.web,
        }
      }
      // Una integración anónima recibe EXACTAMENTE el texto de siempre (una línea por
      // remate: su parser puede tomarlas por regex). Al resto, el mapa y la web van
      // también en el texto: un cliente anterior a la 2025-06-18 no recibe
      // structuredContent y era la única forma de que le llegaran. El logo no: es
      // una URL de imagen y no le sirve a quien lee.
      const legado = esIntegracionAnonima(reqMeta(req))
      const enlaces = (f: ReturnType<typeof fila>) => {
        const partes: string[] = []
        if (f.pin) {
          const donde = f.pin.precision === 'predio' ? `predio${f.pin.predio ? ' ' + f.pin.predio : ''}` : 'zona, centro de la localidad'
          partes.push(`Mapa (${donde}): ${f.pin.maps_url}`)
        }
        if (f.web_firma) partes.push(`Web: ${f.web_firma}`)
        return partes.length ? `\n   ${partes.join(' · ')}` : ''
      }
      const linea = (f: ReturnType<typeof fila>) =>
        `${f.date}${f.time ? ' ' + f.time : ''} · ${f.consignataria} · ${f.lugar}` +
        `${f.categoria ? ' · ' + f.categoria : ''}${f.en_vivo ? ' · 🔴 en vivo' : ''}` +
        (legado ? '' : enlaces(f))
      const upcoming = remates
        // 'live' también: el scraper marca así a TODOS los de hoy, y con 'scheduled' solo
        // los remates del día no aparecían (25 de 25 el 12-11-2026).
        .filter((r) => (r.status === 'scheduled' || r.status === 'live') && r.date >= today && (!prov || r.province.toLowerCase().includes(prov)))
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(0, limite)
        .map(fila)
      if (upcoming.length === 0) {
        // Una integración anónima recibe EXACTAMENTE el texto de siempre: si su parser
        // detecta el vacío por esta frase o toma las líneas por regex, los remates de
        // otra provincia se le cargarían como propios. La región va solo en
        // structuredContent (revisión del 21-10-2026, integración de Misiones).
        if (!prov) return okData(legado ? TEXTO_SIN_REMATES : 'No hay remates próximos en el calendario.', { remates: [] })
        const provNombre = String(args.provincia)
        const cerca = rematesDeLaRegion(provNombre, remates, today, limite)
        const vecinos = cerca.remates.map(fila)
        const sugerencia = sugerenciaPedido(provNombre)
        const datos = { remates: [], region: { codigo: cerca.region, nombre: cerca.nombreRegion, remates: vecinos }, sugerencia }
        if (legado) return okData(TEXTO_SIN_REMATES, datos)
        return okData(
          `No hay remates programados en ${provNombre}.` +
          (vecinos.length ? `\n\nLos más cercanos, en ${cerca.nombreRegion}:\n${vecinos.map(linea).join('\n')}` : '') +
          `\n\n${sugerencia}`,
          datos,
        )
      }
      return okData(`Próximos ${upcoming.length} remates:\n${upcoming.map(linea).join('\n')}`, { remates: upcoming })
    },
  },
  {
    name: 'live_auctions',
    description:
      'Remates de hacienda en vivo AHORA en Argentina (hora argentina). Separa: al_aire = con transmisión al aire confirmada por YouTube o por nuestro capturador, con el link para verla; en_horario = según el calendario está entre su hora de inicio y 3 h después, sin transmisión que lo confirme (puede estar rematándose sin cámara o haberse corrido); mas_tarde = de hoy, todavía no empezó; sin_hora = de hoy sin hora informada. Param: provincia (subcadena, opcional). Fechas de otros días → upcoming_auctions. No da precios: usá livestock_prices/cattle_price_index. [EN] Argentine cattle auctions live right now: streaming now (with link), within scheduled hours, later today.',
    inputSchema: {
      type: 'object',
      properties: {
        provincia: { type: 'string', description: 'Filtra por provincia (ej. "Corrientes")' },
      },
      additionalProperties: false,
    },
    outputSchema: OUTPUT_LIVE_AUCTIONS,
    async run(args) {
      const ahora = ahoraArgentina()
      const provincia = typeof args.provincia === 'string' && args.provincia.trim() ? args.provincia.trim() : null
      // La misma pared que /remates/en-vivo, con 60 s de frescura contra YouTube. Si
      // YouTube no contesta a tiempo, se sigue con el calendario solo: mejor decir
      // "en horario" que no contestar.
      let corte: ReturnType<typeof setTimeout> | undefined
      const pared = await Promise.race([
        construirPared(ahora.fecha, 60).catch(() => []),
        new Promise<[]>((ok) => { corte = setTimeout(() => ok([]), 8000) }),
      ])
      clearTimeout(corte)
      const r = rematesAhora({
        remates,
        pared,
        hoy: ahora.fecha,
        ahoraMin: ahora.minutos,
        provincia,
        canonico: (s) => getCanonicalSlug(s) ?? s,
        nombre: (x) => nombreDeFirma(x),
      })
      const linea = (f: FilaAhora) =>
        `${f.hora ? f.hora + ' · ' : ''}${f.consignataria} · ${f.lugar}${f.categoria ? ' · ' + f.categoria : ''}${f.ver ? ' · ver: ' + f.ver : ''}`
      const donde = provincia ? ` en ${provincia}` : ''
      const partes: string[] = [`Remates${donde} ahora (${ahora.fecha} ${ahora.hora}, hora argentina):`]
      if (r.al_aire.length) partes.push(`🔴 Al aire:\n${r.al_aire.map(linea).join('\n')}`)
      if (r.en_horario.length) partes.push(`En horario según el calendario (sin transmisión confirmada):\n${r.en_horario.map(linea).join('\n')}`)
      if (!r.al_aire.length && !r.en_horario.length) partes.push('No hay ningún remate al aire ni en horario en este momento.')
      if (r.mas_tarde.length) partes.push(`Más tarde hoy:\n${r.mas_tarde.map(linea).join('\n')}`)
      if (r.sin_hora.length) partes.push(`Hoy, sin hora informada:\n${r.sin_hora.map(linea).join('\n')}`)
      if (!r.mas_tarde.length && !r.al_aire.length && !r.en_horario.length) partes.push('Los próximos días: upcoming_auctions.')
      return okData(partes.join('\n\n'), { hora_argentina: `${ahora.fecha} ${ahora.hora}`, ...r })
    },
  },
  {
    name: 'find_livestock_broker',
    description:
      'Directorio de consignatarias/casas de remate de hacienda por nombre, razón social o localidad. Devuelve nombre, localidad/provincia, categoría, CUIT, un contacto (WhatsApp/teléfono/web) y el perfil en consignatarias.com.ar. Alcanza con el nombre O con la provincia: "¿qué consignatarias hay en Salta?" es una consulta válida sin término. Limite def 8, máx 25. NO da actividad de mercado: para cabezas/precio en el MAG usá broker_activity_ranking. [EN] Directory of Argentine livestock brokers and auction houses, by name, province or tax ID (CUIT).',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Nombre, localidad o razón social (opcional si pasás provincia)' },
        provincia: { type: 'string', description: 'Provincia (opcional si pasás query)' },
        limite: { type: 'number', minimum: 1, maximum: 25, description: 'Máximo de resultados (default 8, tope 25)' },
      },
      additionalProperties: false,
    },
    async run(args, req) {
      // Sanitizar el término para el filtro .or() de PostgREST (evita romper la query).
      const q = String(args.query || '').replace(/[^\p{L}\p{N}\s]/gu, '').trim().slice(0, 80)
      const prov = typeof args.provincia === 'string' ? args.provincia.replace(/[^\p{L}\p{N}\s]/gu, '').trim() : ''
      /**
       * "¿Qué consignatarias hay en Salta?" es una pregunta entera y no lleva
       * término de búsqueda. Antes `query` era obligatorio y con menos de dos
       * caracteres se rechazaba, así que esa pregunta se contestaba con un error:
       * 43 veces en una sola corrida de un banco de pruebas, siempre con la
       * provincia puesta. `find_meat_plant` ya aceptaba la provincia sola —
       * eran dos tools del mismo directorio con reglas distintas.
       *
       * Lo que sí se mantiene: algo hay que acotar. Sin término NI provincia no
       * es una búsqueda, es un volcado.
       */
      if (q.length < 2 && !prov) {
        return fail('Pasá un término de al menos 2 caracteres o una provincia.')
      }
      const techo = await techoListado({
        tool: 'find_livestock_broker', req, autorizado: await tieneKey(args, req),
        pedido: typeof args.limite === 'number' ? args.limite : undefined,
        tope: 25, porDefecto: 8,
      })
      if (techo.corte) return ok(techo.corte)
      const limite = techo.limite

      const service = requireServiceClient()
      let qb = service
        .from('consignatarias')
        .select('display_name, canonical_slug, province, location, category, phone, whatsapp, website, cuit')
      if (q.length >= 2) {
        qb = qb.or(`display_name.ilike.%${q}%,name.ilike.%${q}%,location.ilike.%${q}%`)
      }
      if (prov) qb = qb.ilike('province', `%${prov}%`)
      // Orden neutral (30-10-2026, MCP 1.9.1): el directorio que ve un agente
      // no se ordena por plan pago ni marca a nadie como PRO. Entre el
      // 17-10 y el 30-10 las PRO iban primero con "★ PRO · … · pro: true";
      // se sacó para poder contestar con verdad que el servidor no devuelve
      // contenido patrocinado. El sitio sigue ordenando sus propios listados.
      const { data, error } = await qb.limit(limite)
      if (error) return fail('Error buscando en el directorio.')
      if (!data || data.length === 0) return ok(`Sin resultados para "${q}".`)

      const lines = data.map((c) => {
        const contacto = c.whatsapp || c.phone || c.website || ''
        return `${c.display_name}${c.location ? ' · ' + c.location : c.province ? ' · ' + c.province : ''}` +
          `${c.category ? ' · ' + c.category : ''}${c.cuit ? ' · CUIT ' + c.cuit : ''}${contacto ? ' · ' + contacto : ''}\n  https://www.consignatarias.com.ar/consignatarias/${c.canonical_slug}`
      })
      return ok(`${data.length} resultado(s) para "${q}":\n${lines.join('\n')}`)
    },
  },
  {
    name: 'broker_activity_ranking',
    description:
      'Ranking de consignatarias por CABEZAS operadas en el Mercado Agroganadero (MAG, Cañuelas; mercado de referencia) en un período, con precio promedio ARS/kg por firma. Para "qué firma operó más"; NO da precio de mercado (livestock_prices) ni índice diario (cattle_price_index). Args: desde (def. 7d), hasta (hoy), categoria (NOVILLO/VACA… opc.), limite (def. 15, máx. 45). [EN] Ranking of livestock brokers by head traded at the Argentine reference market (Cañuelas), with average price per firm.',
    inputSchema: {
      type: 'object',
      properties: {
        desde: { type: 'string', description: 'Fecha inicio YYYY-MM-DD (default: últimos 7 días)' },
        hasta: { type: 'string', description: 'Fecha fin YYYY-MM-DD (default: hoy)' },
        categoria: { type: 'string', description: 'Filtra por categoría: NOVILLO, NOVILLITO, VACA, VAQUILLONA, TORO (opcional)' },
        limite: { type: 'number', minimum: 1, maximum: 45, description: 'Máximo de firmas en el ranking (default 15, tope 45)' },
      },
      additionalProperties: false,
    },
    async run(args, req) {
      const service = requireServiceClient()
      const today = new Date().toISOString().slice(0, 10)
      const hasta = typeof args.hasta === 'string' ? args.hasta : today
      const desdePedido =
        typeof args.desde === 'string'
          ? args.desde
          : new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10)
      const categoria = typeof args.categoria === 'string' ? args.categoria.toUpperCase().trim() : ''
      const autorizadoAct = await tieneKey(args, req)
      // Barrer ventana por ventana es como se reconstruye la serie entera del MAG,
      // que es lo que vendemos. Sin credencial la ventana se acota y se avisa.
      const { desde, nota: notaVentana } = ventanaAcotada(desdePedido, hasta, autorizadoAct)
      const techo = await techoListado({
        tool: 'broker_activity_ranking', req, autorizado: autorizadoAct,
        pedido: typeof args.limite === 'number' ? args.limite : undefined,
        tope: 45, porDefecto: 15,
      })
      if (techo.corte) return ok(techo.corte)
      const limite = techo.limite

      // PAGINADO. PostgREST corta en 1.000 filas por respuesta y `.limit(50000)` no
      // lo cambia: no falla, devuelve menos y no avisa. En 30 días hay ~3.800 lotes,
      // así que el ranking de actividad salía calculado sobre el 26% del mercado —
      // en una herramienta que se cobra. Mismo bug que había en /api/market-intel,
      // donde era visible porque el total de una firma cambiaba según a quién más
      // siguieras.
      type LoteMcp = { mag_consignataria_id: number; head_count: number | null; price: number | string | null }
      const data: LoteMcp[] = []
      let error: unknown = null
      for (let offset = 0; ; offset += 1000) {
        let qb = service
          .from('mag_consignataria_sales_lots')
          .select('mag_consignataria_id, head_count, price')
          .gte('date', desde)
          .lte('date', hasta)
        if (categoria) qb = qb.ilike('category', `%${categoria}%`)
        const { data: pagina, error: err } = await qb.order('id', { ascending: true }).range(offset, offset + 999)
        if (err) { error = err; break }
        const filas = (pagina ?? []) as LoteMcp[]
        data.push(...filas)
        if (filas.length < 1000) break
        if (data.length >= 60_000) break
      }
      if (error) return fail('Error consultando la actividad del mercado.')
      if (!data || data.length === 0)
        return ok(
          `Sin operaciones registradas en el MAG entre ${desde} y ${hasta}${categoria ? ` (${categoria})` : ''}. El dato se scrapea a diario tras el cierre (14:00 ART).`,
        )

      const { data: firms } = await service.from('mag_consignatarias').select('mag_id, name')
      const nameById = new Map((firms || []).map((f) => [f.mag_id as number, f.name as string]))

      const agg = new Map<number, { cabezas: number; priceSum: number; priceN: number }>()
      for (const r of data) {
        const id = r.mag_consignataria_id as number
        const a = agg.get(id) || { cabezas: 0, priceSum: 0, priceN: 0 }
        a.cabezas += (r.head_count as number) || 0
        const p = r.price != null ? Number(r.price) : 0
        if (p > 0) {
          a.priceSum += p
          a.priceN++
        }
        agg.set(id, a)
      }
      const rows = [...agg.entries()]
        .map(([id, a]) => ({
          name: nameById.get(id) || `firma #${id}`,
          cabezas: a.cabezas,
          precio: a.priceN ? Math.round(a.priceSum / a.priceN) : null,
        }))
        .sort((x, y) => y.cabezas - x.cabezas)
        .slice(0, limite)
      const totalCab = rows.reduce((s, r) => s + r.cabezas, 0)
      const lines = rows.map(
        (r, i) =>
          `${i + 1}. ${r.name} — ${r.cabezas.toLocaleString('es-AR')} cab${r.precio ? ` · $${r.precio.toLocaleString('es-AR')}/kg prom` : ''}`,
      )
      return ok(
        `Actividad en el MAG Cañuelas (mercado de referencia) ${desde} → ${hasta}${categoria ? ` · ${categoria}` : ''}:\n${lines.join('\n')}\n\nTop ${rows.length}: ${totalCab.toLocaleString('es-AR')} cabezas. Nota: es el mercado concentrador de referencia (~12% nacional) — no incluye lo operado fuera de Cañuelas (ferias del interior, venta directa).${notaVentana ? `\n\n${notaVentana}` : ''}`,
      )
    },
  },
  {
    name: 'price_seasonality',
    description:
      'Índice estacional del novillo EN DÓLARES desde 2015: en qué mes del año la hacienda está típicamente cara o barata, y si un mes ya medido estuvo por encima o por debajo de su norma. Razón sobre media móvil centrada de 12 meses, mediana entre años, normalizado a 1,00; en dólares a propósito, porque en pesos mediría la inflación y no el ciclo. Devuelve los 12 índices mensuales (marca caro ≥1,03 y barato ≤0,97), el mes más barato y el más caro, la amplitud punta a punta y el desvío del mes evaluado contra su norma. Sin mes evalúa el último con índice (unos 6 meses atrás: la media centrada necesita medio año por delante) y agrega la norma del mes corriente. Contesta "¿conviene comprar ahora o esperar?"; para el precio de hoy usá cattle_price_index; para la tendencia de un período, inmag_history. [EN] Seasonal index of Argentine steer prices in USD, by month, since 2015.',
    inputSchema: {
      type: 'object',
      properties: {
        mes: { type: 'string', description: 'Mes a evaluar, YYYY-MM (opcional). Sin él, el último mes con índice. Los últimos 6 meses todavía no tienen índice: con uno de ellos devuelve la tabla sin el desvío.' },
      },
      additionalProperties: false,
    },
    async run(args) {
      const service = requireServiceClient()
      const serie = await serieInmagUsd(service)
      if (serie.length < 60) return fail('Serie insuficiente para estacionalidad.')
      const mensual = aMensual(serie)
      // Los últimos 6 meses no tienen índice: la media móvil centrada necesita
      // medio año por delante. Por defecto se evalúa el último que SÍ lo tiene.
      const pedido = typeof args.mes === 'string' ? args.mes : mensual[mensual.length - 7]?.ym
      const e = estacionalidad(mensual, pedido)
      const filas = e.indicePorMes.map((x) => {
        const marca = x.indice >= 1.03 ? ' ← caro' : x.indice <= 0.97 ? ' ← barato' : ''
        return `  ${x.nombre.padEnd(11)} ${x.indice.toFixed(3)}${marca}`
      })
      const barato = [...e.indicePorMes].sort((a, b) => a.indice - b.indice)[0]
      const caro = [...e.indicePorMes].sort((a, b) => b.indice - a.indice)[0]
      const amplitud = ((caro.indice / barato.indice - 1) * 100).toFixed(0)
      const m = e.mesConsultado
      const lectura = m
        ? `\n${m.nombre} de ${m.ym.slice(0, 4)}: índice ${m.indiceActual.toFixed(3)} contra ${m.indiceTipico.toFixed(3)} típico → ${m.desvioPct > 0 ? '+' : ''}${m.desvioPct}%, la hacienda está ${m.lectura === 'barata' ? 'más barata que lo normal para esa época' : m.lectura === 'cara' ? 'más cara que lo normal para esa época' : 'en su nivel estacional'}.`
        : ''
      // Sin `mes` se evalúa el último con índice (~6 meses atrás). Se agrega la norma del
      // mes corriente para que la respuesta conteste "¿conviene ahora?".
      let corriente = ''
      if (typeof args.mes !== 'string') {
        const hoy = e.indicePorMes.find((x) => x.mes === new Date().getMonth() + 1)
        if (hoy)
          corriente = `\nEste mes (${hoy.nombre}) es típicamente ${hoy.indice <= 0.97 ? 'barato' : hoy.indice >= 1.03 ? 'caro' : 'neutro'} para su época (índice ${hoy.indice.toFixed(3)}). El índice del mes en curso recién se puede medir unos 6 meses después: por eso el desvío de arriba es del último mes medido.`
      }
      return ok(
        `Índice estacional del novillo (INMAG en USD, ${e.aniosBase} años):\n${filas.join('\n')}\n` +
          `\nMes más barato: ${barato.nombre} (${barato.indice.toFixed(3)}). Más caro: ${caro.nombre} (${caro.indice.toFixed(3)}). ` +
          `Amplitud estacional: ${amplitud}% entre punta y punta.${lectura}${corriente}\n\n${e.nota}`,
      )
    },
  },
  {
    name: 'farmland_yield',
    description:
      'El RENDIMIENTO ANUAL de un campo argentino sobre el capital invertido, por zona y para las tres aptitudes (ganadera, agrícola y mixta). Devuelve: USD/hectárea (el capital), la renta anual del arrendamiento, el canon en su unidad real —kg de novillo o quintales de soja por ha/año—, el rendimiento como % sobre el capital y los años de repago. El canon se pacta en PRODUCTO, no en moneda, así que el yield está nominado en carne o grano y no se licúa con una devaluación. Con presupuesto_usd reparte el monto en hectáreas. Usala para comparar zonas por rendimiento; para el valor de un campo puntual, value_farmland; para el canon de un arrendamiento, value_farmland_rent. [EN] Argentine farmland yield by zone: USD/ha, rental yield, payback years.',
    inputSchema: {
      type: 'object',
      properties: {
        presupuesto_usd: { type: 'number', description: 'Capital a invertir en dólares (opcional)' },
        provincia: { type: 'string', description: 'Filtra por provincia (opcional)' },
        aptitud: { type: 'string', description: 'ganadera | agricola | mixta (opcional; por defecto las tres)' },
        limite: { type: 'number', description: 'Máximo de zonas (default 10)' },
      },
      additionalProperties: false,
    },
    async run(args) {
      const service = requireServiceClient()
      const serie = await serieInmagUsd(service)
      const novUsd = serie.length ? serie[serie.length - 1].valor : 0
      if (!novUsd) return fail('Sin precio del novillo en dólares para convertir.')
      const crudo = tierraData as unknown as Record<string, unknown>
      const zonasTodas = (Array.isArray(crudo)
        ? crudo
        : (crudo.zonas as unknown[]) || Object.values(crudo).find(Array.isArray) || []) as Parameters<typeof rentaCampo>[0]
      const sojaUsdTn = (marketPrices as { soy?: { current?: number } }).soy?.current ?? null
      const prov = typeof args.provincia === 'string' ? args.provincia.toLowerCase().trim() : ''
      const aptPedida = typeof args.aptitud === 'string' ? args.aptitud.toLowerCase().trim() : ''
      const apt = aptPedida === 'ganadera' || aptPedida === 'agricola' || aptPedida === 'mixta' ? aptPedida : undefined
      const limite = Math.min(typeof args.limite === 'number' ? args.limite : 10, 30)
      const presupuesto = typeof args.presupuesto_usd === 'number' ? args.presupuesto_usd : undefined

      let filas = rentaCampo(zonasTodas, { novilloUsdKg: novUsd, sojaUsdTn }, { presupuestoUsd: presupuesto, aptitud: apt })
      if (prov) filas = filas.filter((z) => z.provincia.toLowerCase().includes(prov))
      if (!filas.length) return ok('Sin zonas relevadas con esos filtros.')

      const lineas = filas.slice(0, limite).map((z) => {
        const nombre = `${z.provincia}${z.zona ? ` — ${z.zona}` : ''}`
        // El canon va en su unidad: así se firma el contrato. La marca dice si fue
        // relevado —y dónde: una zona puede heredar el canon de su provincia— o si
        // es el 30 % supuesto sobre la producción.
        const canon =
          z.rentaSegun === 'agrícola'
            ? `${z.canonQqSojaHaAno} qq soja/ha/año`
            : z.canonKgNovilloHaAno != null
              ? `${z.canonKgNovilloHaAno} kg novillo/ha/año${
                  !z.canonRelevado ? ' (estimado)' : z.canonFuente ? `; fuente del canon: ${z.canonFuente}` : ''
                }`
              : 's/canon'
        const repago = z.rendimientoPct ? ` · repago ${Math.round(100 / z.rendimientoPct)} años` : ''
        const ha = z.hectareasPorPresupuesto != null ? ` · ${z.hectareasPorPresupuesto.toLocaleString('es-AR')} ha con tu presupuesto` : ''
        return (
          `· ${nombre} [${z.aptitud}]: rinde ${z.rendimientoPct != null ? `${z.rendimientoPct}%/año` : 's/d'}` +
          ` — US$${z.usdHa.toLocaleString('es-AR')}/ha de capital, renta US$${z.rentaUsdHa ?? '—'}/ha (${canon})${repago}${ha}` +
          ` · n=${z.observaciones ?? '?'} · ${z.fechaDato ?? 's/f'}`
        )
      })
      const soja = sojaUsdTn ? `soja US$${sojaUsdTn}/tn` : 'sin precio de soja'
      const mejor = filas.find((z) => z.rendimientoPct != null)
      const ejemplo = mejor
        ? `\n\nEjemplo con 2.000 ha en ${mejor.provincia}${mejor.zona ? ` (${mejor.zona})` : ''}: ` +
          `capital US$${(mejor.usdHa * 2000).toLocaleString('es-AR')}, ` +
          `renta anual US$${Math.round((mejor.rentaUsdHa ?? 0) * 2000).toLocaleString('es-AR')} = ${mejor.rendimientoPct}% sobre el capital.`
        : ''
      return ok(
        `Renta del campo argentino — novillo US$${novUsd.toFixed(2)}/kg vivo, ${soja}:\n${lineas.join('\n')}${ejemplo}\n\n` +
          'CÓMO LEER EL RENDIMIENTO. Es la renta anual del arrendamiento sobre el valor de la tierra: lo mismo que un yield sobre capital. ' +
          'Lo particular del caso argentino es que **el canon no se pacta en pesos ni en dólares, sino en producto**: kilos de novillo por hectárea y por año en campo ganadero, quintales de soja en campo agrícola. ' +
          'El rendimiento está nominado en carne o en grano, así que no se licúa con una devaluación — es la diferencia con cualquier renta en moneda local. El dólar de arriba es una conversión al precio de hoy, no la unidad del contrato.\n' +
          '⚠️ El canon NO es lo que la hectárea produce: el arrendatario paga una fracción. Donde hay arrendamiento relevado (avisos o estudios) manda ese y la línea dice de dónde sale —si el relevamiento es de la provincia y no de la zona, lo aclara—; donde no, se aplica el 30 % de la producción y la línea lo dice con "(estimado)". ' +
          'Cada aptitud rinde por lo suyo: la zona núcleo vale por la soja, no por los novillos. En zona mixta la renta de referencia es la mayor de las dos, porque el dueño arrienda a quien le paga más.\n' +
          'Cada fila lleva su cantidad de observaciones y la fecha del relevamiento. Fuente: relevamiento propio + Compañía Argentina de Tierras.',
      )
    },
  },
  {
    name: 'international_price_gap',
    description:
      'Cuánto más barato (o más caro) está el novillo argentino contra Estados Unidos, Uruguay y Australia, en dólares por kilo VIVO. Devuelve una FOTO, no una serie: por país, USD/kg vivo, % contra Argentina, la moneda nativa y la fecha de cada fuente; si un país faltó en la corrida, lo dice. ⚠️ Argentina NO es la más barata de la región: opera por ENCIMA de Brasil, así que la brecha defendible es contra el hemisferio norte y Uruguay. No se estima rendimiento de carcasa: sólo entran fuentes que publican peso vivo. Para la evolución del precio argentino usá inmag_history. [EN] Argentine steer vs US, Uruguay, Australia, USD/kg live.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    async run() {
      const service = requireServiceClient()
      const serie = await serieInmagUsd(service)
      if (!serie.length) return fail('Sin precio argentino en dólares para comparar.')
      const arg = serie[serie.length - 1]
      const datos = internacionales as unknown as {
        generadoEl: string
        paises: { pais: string; usd_kg_vivo: number; nativo: string; base: string; fecha: string; fuente: string; licencia: string; atribucion?: string }[]
        fallas?: { pais: string; error: string }[]
      }
      if (!datos.paises?.length) return fail('Sin datos internacionales cargados.')

      const filas = [...datos.paises]
        .map((p) => ({ ...p, ratio: p.usd_kg_vivo / arg.valor }))
        .sort((a, b) => b.usd_kg_vivo - a.usd_kg_vivo)

      const lineas = filas.map(
        (p) =>
          `· ${p.pais.padEnd(16)} US$${p.usd_kg_vivo.toFixed(2)}/kg vivo — ` +
          `${p.ratio >= 1 ? `paga ${((p.ratio - 1) * 100).toFixed(0)}% MÁS que Argentina` : `paga ${((1 - p.ratio) * 100).toFixed(0)}% menos`} ` +
          `(×${p.ratio.toFixed(2)}) · ${p.nativo} · ${p.fecha}`,
      )
      const atribuciones = [...new Set(filas.map((p) => p.atribucion).filter(Boolean))]
      const faltan = datos.fallas?.length
        ? `\n\nSin dato en esta corrida: ${datos.fallas.map((f) => f.pais).join(', ')}.`
        : ''

      return ok(
        `Novillo en pie, dólares por kilo VIVO:\n` +
          `· ${'Argentina'.padEnd(16)} US$${arg.valor.toFixed(2)}/kg vivo — INMAG al ${arg.date}\n` +
          `${lineas.join('\n')}\n\n` +
          `Qué significa: comprar un novillo de 450 kg cuesta US$${Math.round(arg.valor * 450).toLocaleString('es-AR')} en Argentina ` +
          `y US$${Math.round(filas[0].usd_kg_vivo * 450).toLocaleString('es-AR')} en ${filas[0].pais}.\n\n` +
          `⚠️ Argentina no es la más barata de la región: opera por encima de Brasil. La brecha que se sostiene es contra el hemisferio norte y Uruguay, no contra el vecino. ` +
          `Brasil no figura acá porque la licencia de CEPEA prohíbe retransmitir sus series de precios.\n` +
          `Método: sólo fuentes que publican PESO VIVO — no se estima rendimiento de carcasa en ningún país. ` +
          `Argentina es el INMAG convertido al dólar libre.\n` +
          `Fuentes: ${filas.map((p) => `${p.pais} — ${p.fuente}`).join('; ')}.` +
          (atribuciones.length ? `\n${atribuciones.join('\n')}` : '') +
          faltan,
      )
    },
  },
  {
    name: 'find_meat_plant',
    description:
      'Directorio de frigoríficos y plantas de faena habilitados por MAGYP/SENASA (más de 1.100). Busca por nombre o CUIT y/o por provincia, con coincidencia parcial; hace falta al menos uno de los dos. Por planta devuelve nombre, provincia, matrícula, CUIT y ciclo, y marca las inactivas en SENASA. Es directorio: no da precios ni faena. Para consignatarias y casas de remate usá find_livestock_broker; para precios de hacienda, livestock_prices. [EN] Directory of Argentine licensed meat plants, by name, tax ID or province.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Nombre o CUIT, coincidencia parcial sin distinguir mayúsculas; el CUIT va sin guiones (ej. "30716219190"). Opcional si pasás provincia.' },
        provincia: { type: 'string', description: 'Provincia, coincidencia parcial y sin tildes (ej. "cordoba", "entre rios"). "buenos aires" trae también CABA. Se combina con query.' },
        limite: { type: 'number', minimum: 1, maximum: 30, description: 'Máximo de resultados (default 10, tope 30)' },
      },
      additionalProperties: false,
    },
    async run(args, req) {
      const q = String(args.query || '').toLowerCase().trim()
      const prov = String(args.provincia || '').toLowerCase().trim()
      if (!q && !prov) return fail('Pasá un nombre/CUIT o una provincia.')
      const techo = await techoListado({
        tool: 'find_meat_plant', req, autorizado: await tieneKey(args, req),
        pedido: typeof args.limite === 'number' ? args.limite : undefined,
        tope: 30, porDefecto: 10,
      })
      if (techo.corte) return ok(techo.corte)
      const limite = techo.limite
      const res = frigorificos
        .filter((f) => (!q || f.name.toLowerCase().includes(q) || (f.cuit || '').includes(q)) && (!prov || (f.province || '').toLowerCase().includes(prov)))
        .slice(0, limite)
      if (res.length === 0) return ok('Sin frigoríficos con esos filtros.')
      const lines = res.map(
        (f) =>
          `${f.name} · ${f.province}${f.matricula ? ' · Mat. ' + f.matricula : ''} · CUIT ${f.cuit}` +
          `${f.stage ? ' · Ciclo ' + f.stage : ''}${f.senasaActive === false ? ' · (inactivo SENASA)' : ''}`,
      )
      return ok(`${res.length} frigorífico(s):\n${lines.join('\n')}`)
    },
  },
  {
    name: 'calculate_farmland_rent',
    description:
      'Calcula el canon de arrendamiento de campo (ARS) = kg novillo/ha/mes × hectáreas × precio. Devuelve canon mensual, anual y por ha/mes. Sin precio_novillo usa el índice oficial de arrendamientos del MAG (haciinfo000013), o el INMAG del día si falta. Solo calcula: para consultar precios usá cattle_price_index o livestock_prices. Si ya tenés el canon pactado y querés un precio propio o el dato por mes, esta; para escenarios sin canon o el monto en USD, value_farmland_rent. Estimación, no asesoramiento. [EN] Convert a farmland rent in kilograms of steer per hectare into ARS at today\'s price.',
    inputSchema: {
      type: 'object',
      properties: {
        kg_ha: { type: 'number', description: 'Kg de novillo por hectárea. Por MES salvo que se pase periodo="anio" (típico 3-6 por mes, o 36-72 por año). Los avisos suelen publicarlo por año.' },
        periodo: { type: 'string', enum: ['mes', 'anio'], description: 'Unidad de kg_ha. Por defecto "mes".' },
        hectareas: { type: 'number', description: 'Cantidad de hectáreas' },
        precio_novillo: { type: 'number', description: 'Precio del novillo ARS/kg (default: INMAG actual)' },
      },
      required: ['kg_ha', 'hectareas'],
      additionalProperties: false,
    },
    async run(args) {
      const kgHaEntrada = Number(args.kg_ha)
      const hectareas = Number(args.hectareas)
      // Los avisos se publican en kg/ha/año; adentro se trabaja siempre por mes.
      const porAnio = String(args.periodo ?? 'mes').toLowerCase().startsWith('an')
      const kgHa = porAnio ? kgHaEntrada / 12 : kgHaEntrada
      // Índice oficial del MAG para arrendamientos (haciinfo000013), si el scrape lo trajo.
      const oficial = (prices as { arrendamientoOficial?: { index: number; date: string; periodIndex?: number | null } }).arrendamientoOficial
      const custom = Number.isFinite(Number(args.precio_novillo)) && Number(args.precio_novillo) > 0
      // Mismo índice que value_farmland_rent y /mercado/arrendamiento: el promedio del período
      // vigente, no el valor del día (difieren ~6% y el mismo canon daba dos montos).
      const precio = custom ? Number(args.precio_novillo) : (oficial?.periodIndex ?? oficial?.index ?? prices.inmag.current)
      const fuentePrecio = custom
        ? 'precio provisto'
        : oficial
          ? `índice oficial de arrendamiento MAG${oficial.periodIndex ? ', promedio del período vigente' : ''} ${oficial.date}`
          : 'INMAG del día'
      if (!Number.isFinite(kgHaEntrada) || kgHaEntrada <= 0 || !Number.isFinite(hectareas) || hectareas <= 0)
        return fail('kg_ha y hectareas deben ser números positivos.')
      const canonMensual = kgHa * hectareas * precio
      const canonAnual = canonMensual * 12
      const canonHaMes = kgHa * precio
      return ok(
        `Arrendamiento — ${kgHa.toFixed(2)} kg novillo/ha/mes (${(kgHa * 12).toFixed(0)} por año) · ${hectareas} ha · ${fmt(precio)}/kg (${fuentePrecio})\n` +
          `Canon mensual: ${fmt(canonMensual)}\n` +
          `Canon anual: ${fmt(canonAnual)}\n` +
          `Por hectárea/mes: ${fmt(canonHaMes)}\n\n` +
          JSON.stringify({ canon_mensual: Math.round(canonMensual), canon_anual: Math.round(canonAnual), canon_ha_mes: Math.round(canonHaMes), kg_ha_mes: Number(kgHa.toFixed(2)), kg_ha_anio: Number((kgHa * 12).toFixed(1)), hectareas, precio_novillo: precio, fuente_precio: fuentePrecio, indice_arrendamiento_oficial: oficial ?? null }) +
          `\n\n(Índice oficial: "INMAG sugerido para arrendamientos rurales", MAG. Es un cálculo, no asesoramiento.)`,
      )
    },
  },
  {
    name: 'animal_health_plan',
    description:
      'Ficha de un plan sanitario obligatorio de SENASA para bovinos: aftosa, brucelosis, tuberculosis o garrapata/tristeza. Devuelve agente, régimen (vacunación/testeo), categorías afectadas, si es zoonosis y las resoluciones fuente (con URL oficial). Sin argumento lista los 4 planes. Es información regulatoria citada, no operativa (para mover hacienda usá livestock_movement_rules). [EN] Argentine animal health requirements (SENASA), with the regulation cited.',
    inputSchema: {
      type: 'object',
      properties: {
        enfermedad: { type: 'string', enum: ['aftosa', 'brucelosis', 'tuberculosis', 'garrapata'], description: 'Plan a consultar; sin este arg devuelve los 4' },
      },
      additionalProperties: false,
    },
    async run(args) {
      const id = typeof args.enfermedad === 'string' ? args.enfermedad : null
      const planes = id ? [planPorId(id)].filter(Boolean) : PLANES
      if (planes.length === 0) return fail('Enfermedad desconocida. Válidas: aftosa, brucelosis, tuberculosis, garrapata.')
      const bloques = planes.map((p) => {
        const src = fuentesDe(p!.fuentes).map((f) => `${f.norma} — ${f.titulo}: ${f.url}`).join('\n  ')
        return (
          `● ${p!.enfermedad}${p!.zoonosis ? ' (ZOONOSIS)' : ''}\n` +
          `Agente: ${p!.agente}\n` +
          `Especies: ${p!.especies.join(', ')} · Obligatorio: ${p!.obligatorio ? 'sí' : 'no'}\n` +
          `Régimen: ${p!.regimen}\n` +
          `Categorías: ${p!.categorias_afectadas}\n` +
          `${p!.resumen}\n` +
          `Fuentes:\n  ${src}`
        )
      })
      return ok(`${bloques.join('\n\n')}\n\n${SANIDAD_DISCLAIMER}`)
    },
  },
  {
    name: 'fmd_vaccination_calendar',
    description:
      'Calendario de vacunación antiaftosa 2026 de SENASA (Res. 711/2025). Devuelve las ventanas de la 1ra campaña (todas las categorías) y de la 2da (solo terneros/terneras). Sin provincia devuelve sólo las dos campañas; con provincia suma si está en zona CON o SIN vacunación (Patagonia/Calingasta). El día exacto por distrito lo fija el Plan Local del Ente Sanitario: devuelve la ventana + la cita, nunca un día inventado. Para los requisitos de un movimiento usá livestock_movement_rules; para el plan sanitario completo, animal_health_plan. [EN] Foot-and-mouth disease vaccination calendar in Argentina.',
    inputSchema: {
      type: 'object',
      properties: {
        provincia: { type: 'string', description: 'Provincia para saber el estado de zona (opcional)' },
      },
      additionalProperties: false,
    },
    async run(args) {
      const prov = typeof args.provincia === 'string' ? args.provincia : null
      let zonaTxt = ''
      if (prov) {
        const z = zonaAftosaDe(prov)
        if (!z) zonaTxt = `Provincia "${prov}" no reconocida.\n\n`
        else {
          const estado = z.estado === 'sin_vacunacion' ? 'ZONA SIN VACUNACIÓN (no se vacuna aftosa)' : z.estado === 'mixta' ? 'ZONA MIXTA' : 'ZONA CON VACUNACIÓN'
          zonaTxt = `${z.provincia}: ${estado}${z.nota ? ` — ${z.nota}` : ''}\n\n`
        }
      }
      const camp = CALENDARIO_AFTOSA_2026.map(
        (c) => `${c.campana} campaña — ${c.ventana}\nCategorías: ${c.categorias}\n${c.detalle}`,
      ).join('\n\n')
      const f = fuentesDe(['aftosa_calendario_2026', 'aftosa_plan'])
      return ok(
        `Vacunación antiaftosa 2026\n\n${zonaTxt}${camp}\n\nFuentes:\n  ${f.map((x) => `${x.norma}: ${x.url}`).join('\n  ')}\n\n${SANIDAD_DISCLAIMER}`,
      )
    },
  },
  {
    name: 'livestock_movement_rules',
    description:
      'Requisitos sanitarios de SENASA para mover hacienda bovina: una lista fija de seis (RENSPA, DT-e, aftosa al día, serología de brucelosis, barrera de garrapata, transporte habilitado), cada uno con su regla y la resolución fuente. Con provincia_origen y provincia_destino agrega una línea que dice si el movimiento cruza la barrera de aftosa (zona con ↔ sin vacunación); si falta una o no se reconoce, devuelve sólo la lista. La zona se resuelve por provincia: en las mixtas (Río Negro, Neuquén, San Juan) no distingue la parte sin vacunación, así que el límite se verifica en la resolución. Informa qué se exige; no emite el DT-e (eso es SIGSA, con clave fiscal ARCA). Para qué es el DT-e y cómo se tramita usá dte_lookup; para las fechas de vacunación, fmd_vaccination_calendar; para validar un RENSPA, renspa_lookup. [EN] Requirements to move cattle within Argentina (SENASA), with the regulation cited.',
    inputSchema: {
      type: 'object',
      properties: {
        provincia_origen: { type: 'string', description: 'Provincia de origen, por nombre (ej. "Corrientes"). Junto con provincia_destino activa el chequeo de barrera de aftosa.' },
        provincia_destino: { type: 'string', description: 'Provincia de destino, por nombre (ej. "Chubut"). Sin provincia_origen no se chequea la barrera.' },
      },
      additionalProperties: false,
    },
    async run(args) {
      const org = typeof args.provincia_origen === 'string' ? zonaAftosaDe(args.provincia_origen) : null
      const dst = typeof args.provincia_destino === 'string' ? zonaAftosaDe(args.provincia_destino) : null
      let barrera = ''
      if (org && dst && org.estado !== dst.estado && (org.estado === 'sin_vacunacion' || dst.estado === 'sin_vacunacion')) {
        barrera = `⚠ El movimiento ${org.provincia} → ${dst.provincia} cruza la barrera zoosanitaria de aftosa (zona con vacunación ↔ zona sin vacunación): tiene requisitos diferenciales estrictos. Consultar a SENASA/Ente antes de mover.\n\n`
      } else if (org && dst) {
        barrera = `${org.provincia} → ${dst.provincia}: ambas ${org.estado === 'sin_vacunacion' ? 'en zona sin vacunación' : 'en zona con vacunación'} (sin cruce de barrera de aftosa).\n\n`
      }
      const reqs = REQUISITOS_MOVIMIENTO.map((r) => {
        const f = fuentesDe(r.fuentes).map((x) => x.norma).join(', ')
        return `● ${r.concepto} [${f}]\n  ${r.regla}`
      }).join('\n')
      return ok(`Requisitos para mover hacienda bovina (SENASA)\n\n${barrera}${reqs}\n\n${SANIDAD_DISCLAIMER}`)
    },
  },
  {
    name: 'renspa_lookup',
    description:
      'Valida y decodifica un código RENSPA (Registro Nacional Sanitario de Productores Agropecuarios): 13 dígitos que, con los puntos, forman el formato de 17 caracteres 00.000.0.00000.00. Devuelve el código normalizado y sus cinco segmentos como códigos (provincia SENASA, departamento, jurisdicción de oficina local, establecimiento y productor en el predio), o el motivo si la estructura no cierra. Valida la ESTRUCTURA, no que el RENSPA exista ni que esté vigente: la base de SENASA está tras clave fiscal ARCA, y la respuesta trae el link a la consulta pública oficial. Para qué se exige al mover hacienda usá livestock_movement_rules; para el DT-e, dte_lookup. [EN] Validate and decode an Argentine RENSPA farm registration number.',
    inputSchema: {
      type: 'object',
      properties: {
        renspa: { type: 'string', description: 'Código RENSPA, con o sin puntos (ej. 01.234.5.67890.12): se toman sólo los dígitos y tienen que ser 13.' },
      },
      required: ['renspa'],
      additionalProperties: false,
    },
    async run(args) {
      const d = decodeRenspa(String(args.renspa || ''))
      if (!d.valido) {
        return ok(
          `RENSPA inválido: ${d.error}\n` +
            `Formato oficial: 17 dígitos, 00.000.0.00000.00 (provincia · departamento · jurisdicción · establecimiento · productor).\n` +
            `Fuente: ${FUENTES.renspa_formato.url}`,
        )
      }
      return ok(
        `RENSPA ${d.normalizado} — estructura válida\n` +
          `Provincia (código SENASA): ${d.provincia}\n` +
          `Departamento/partido: ${d.departamento}\n` +
          `Jurisdicción (oficina local): ${d.jurisdiccion}\n` +
          `Establecimiento/predio: ${d.establecimiento}\n` +
          `Productor en el predio: ${d.productor}\n\n` +
          `Un RENSPA asocia productor + establecimiento + actividad; es la base para emitir el DT-e y registrar la vacunación.\n` +
          `Verificar VIGENCIA (dato en vivo, no expuesto por API): ${FUENTES.renspa_consulta.url}\n` +
          `Fuente del formato: ${FUENTES.renspa_formato.url}\n\n` +
          `Nota: se valida la ESTRUCTURA del código, no que el RENSPA exista o esté vigente.`,
      )
    },
  },
  {
    name: 'dte_lookup',
    description:
      'Explica el DT-e (Documento de Tránsito electrónico) / número de tropa que ampara el movimiento de hacienda a remate o faena: qué es, qué requisitos hacen falta para emitirlo (RENSPA vigente, clave fiscal ARCA, vacunación al día) y cómo se encadena con los requisitos sanitarios. NO emite ni consulta un DT-e real (SIGSA está tras clave fiscal ARCA); es referencia. Para el detalle de requisitos por movimiento usá livestock_movement_rules. [EN] Decode an Argentine DT-e (electronic transit document) or herd movement number.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    async run() {
      const f = fuentesDe(DTE_INFO.fuentes).map((x) => `${x.norma}: ${x.url}`).join('\n  ')
      return ok(
        `DT-e — Documento de Tránsito electrónico (número de tropa)\n\n` +
          `${DTE_INFO.que_es}\n\n` +
          `Emisión: ${DTE_INFO.emision}\n\n` +
          `Requisitos sanitarios: ${DTE_INFO.requisitos_sanitarios}\n\n` +
          `${DTE_INFO.no_publico}\n\n` +
          `Fuentes:\n  ${f}\n\n${SANIDAD_DISCLAIMER}`,
      )
    },
  },
  {
    name: 'good_farming_practices',
    description:
      'Buenas Prácticas Ganaderas (BPG) para la producción de vacunos de carne, resumidas de la Guía de la Red BPA (2019). Sin argumento lista los 14 temas (organización, personal, establecimiento, instalaciones, suelo, agua, forrajes, estiércol, residuos, cambio climático, manejo de rodeo, alimentación, salud animal, bienestar animal). Con un tema, devuelve cómo implementarlo (secciones y prácticas). Son voluntarias — para lo sanitario OBLIGATORIO usá animal_health_plan / livestock_movement_rules. [EN] Argentine Good Livestock Farming Practices (Red BPA guide), 14 topics.',
    inputSchema: {
      type: 'object',
      properties: {
        tema: { type: 'string', description: 'Slug o nombre del tema (ej. "salud-animal", "manejo-rodeo", "agua"); sin este arg lista los 14' },
      },
      additionalProperties: false,
    },
    async run(args) {
      const q = typeof args.tema === 'string' ? args.tema.toLowerCase().trim() : ''
      if (!q) {
        const lista = BPG_TEMAS.map((t) => `${String(t.n).padStart(2, '0')}. ${t.titulo} [${t.slug}] — ${t.resumen}`).join('\n')
        return ok(`Buenas Prácticas Ganaderas (BPG) — 14 temas:\n${lista}\n\nPedí un tema por su slug o nombre para ver cómo implementarlo.\nFuente: ${BPG_FUENTE.titulo} (${BPG_FUENTE.autor}, ${BPG_FUENTE.anio}).`)
      }
      const t = BPG_TEMAS.find((x) => x.slug === q || x.titulo.toLowerCase() === q || x.titulo.toLowerCase().includes(q) || x.slug.includes(q))
      if (!t) return fail(`Tema no encontrado. Temas: ${BPG_TEMAS.map((x) => x.slug).join(', ')}.`)
      const cuerpo = t.secciones
        .map((s) => `▸ ${s.subtitulo}\n${s.practicas.map((p) => `  - ${p}`).join('\n')}`)
        .join('\n\n')
      return ok(
        `Buenas Prácticas Ganaderas — ${t.titulo} (${t.bloque})\n\n${t.intro}\n\n${cuerpo}\n\n` +
          `Fuente: ${BPG_FUENTE.titulo} (${BPG_FUENTE.autor}, ${BPG_FUENTE.anio}). Resumen — no reemplaza la guía completa. https://www.consignatarias.com.ar/buenas-practicas/${t.slug}`,
      )
    },
  },
  {
    name: 'value_cattle_lot',
    description:
      '¿Cuánto valen 350 novillos en Formosa? Valúa una tropa de hacienda con la BANDA de precio realmente observada en las operaciones de lote del MAG (VR v1.0): conservador (P10), central (mediana) y optimista (P90), con la cantidad de lotes y cabezas que la sostiene, más el total en USD (blue y oficial) y la fuente fechada. Cuando una categoría no tiene base suficiente de lotes cae a la referencia nacional del MAG y lo declara — nunca inventa un rango. Metodología: https://www.consignatarias.com.ar/metodologia/vr. [EN] Value an Argentine cattle lot: observed P10/median/P90 price band, not a single point.',
    inputSchema: {
      type: 'object',
      properties: {
        categoria: { type: 'string', enum: Object.keys(KG_DEFAULT), description: 'Categoría MAG' },
        cabezas: { type: 'number', description: 'Cantidad de animales (1 a 100.000)' },
        kg_promedio: { type: 'number', description: 'Peso vivo promedio en kg (opcional; default: peso típico de venta de la categoría)' },
        provincia: { type: 'string', description: 'Provincia (opcional; la referencia de precio es nacional MAG)' },
      },
      required: ['categoria', 'cabezas'],
      additionalProperties: false,
    },
    outputSchema: OUTPUT_VALUE_CATTLE_LOT,
    async run(args) {
      // Sin cupo: ver la doctrina de de-gateo en mcp-doctrina.test.ts. El cálculo es
      // local (0-4 ms, sin I/O), así que el costo directo de servirlo es nulo y el
      // tope solo nos quitaba uso. Lo que se cobra es la descarga masiva, no la consulta.
      try {
        const v = valuarTropa({
          categoria: String(args.categoria || ''),
          cabezas: Number(args.cabezas),
          kgPromedio: args.kg_promedio != null ? Number(args.kg_promedio) : undefined,
          provincia: args.provincia ? String(args.provincia) : undefined,
        })
        // `data.fuente` (el texto "MAG + dolarapi.com") pasa a `origen`: `fuente`
        // es la cita { url, consultado } común a todas las tools estructuradas.
        const { fuente: origen, ...resto } = v.data
        return okData(v.texto, { ...resto, origen })
      } catch (e) {
        return fail(e instanceof Error ? e.message : 'Argumentos inválidos.')
      }
    },
  },
  {
    name: 'consignatarias_band',
    description:
      'La BANDA CONSIGNATARIAS de una semana: la distancia entre el 10% que menos cobró y el 10% que más cobró (P10–P90), por categoría, sobre los lotes realmente operados en el Mercado Agroganadero, con la variación contra 7 días antes y la cita ya redactada para publicar. Sin fecha, el último dato; fecha=YYYY-MM-DD es un corte: devuelve el último dato hasta ese día. Para la serie (¿el mercado se abre o se cierra?) usá price_dispersion_history; para el precio promedio, livestock_prices. Página pública: https://www.consignatarias.com.ar/banda. [EN] Weekly P10–P90 cattle price spread, by category.',
    inputSchema: {
      type: 'object',
      properties: {
        fecha: { type: 'string', description: 'Corte YYYY-MM-DD (opcional; default el último dato)' },
      },
      additionalProperties: false,
    },
    async run(args) {
      const service = requireServiceClient()
      const { data, error } = await service
        .from('vr_bandas_history')
        .select('date, category, p10, mediana, p90, amplitud_pct, lotes')
        .eq('metodologia', 'VR v1.0')
        .order('date', { ascending: true })
        .limit(5000)
      if (error) return fail('No se pudo leer la serie de la banda.')
      const b = bandaSemanal((data || []) as PuntoBanda[], typeof args.fecha === 'string' ? args.fecha : undefined)
      if (!b.titular) return ok(b.cita)

      const filas = b.categorias.map((c) => {
        const d = c.deltaSemanaPp
        const delta = d == null ? '' : ` (${d > 0 ? '+' : ''}${d} pp vs semana previa)`
        return `· ${c.categoria.padEnd(11)} ${c.amplitudPct}%${delta} — P10 $${Math.round(c.p10).toLocaleString('es-AR')} / mediana $${Math.round(c.mediana).toLocaleString('es-AR')} / P90 $${Math.round(c.p90).toLocaleString('es-AR')} · ${c.lotes.toLocaleString('es-AR')} lotes`
      })
      const pos = b.posicion
        ? `\nContra su propia serie (${b.posicion.semanas} observaciones): mínimo ${b.posicion.minimo}%, promedio ${b.posicion.promedio}%, máximo ${b.posicion.maximo}%.`
        : ''
      const lectura =
        b.lectura === 'se_abre'
          ? '\nEl mercado SE ESTÁ ABRIENDO: vender bien vale cada vez más.'
          : b.lectura === 'se_cierra'
            ? '\nEl mercado SE ESTÁ CERRANDO: el precio manda sobre el oficio.'
            : ''
      return ok(
        `BANDA CONSIGNATARIAS — ${b.fecha}\n${filas.join('\n')}${pos}${lectura}\n\n` +
          `Para publicar:\n"${b.cita}"\n\n${b.advertencia}`,
      )
    },
  },
  {
    name: 'price_dispersion_history',
    description:
      '¿Se está abriendo o cerrando la dispersión de precios? Serie histórica de la BANDA observada (VR v1.0): cómo evolucionó el rango P10–P90 por categoría en el Mercado Agroganadero. Es la pregunta que el precio puntual NO puede contestar — amplitud y mediana se mueven independientemente, así que una dispersión que se abre mientras el precio hace otra cosa es señal de riesgo que no se deriva del precio. Para la banda de UNA semana con la cita ya redactada, usá consignatarias_band; valor de HOY → livestock_prices; valuar una tropa → value_cattle_lot. [EN] Is the cattle price spread widening or tightening? P10–P90 series by category.',
    inputSchema: {
      type: 'object',
      properties: {
        dias: { type: 'number', description: `Ventana en días hacia atrás (default ${VR_SERIE_VENTANA_GRATIS_DIAS}, máx 3650). Sin techo: cualquier ventana responde gratis.` },
        categoria: { type: 'string', description: `Categoría a filtrar (opcional). Con serie: ${CATEGORIAS_CON_LOTE.join(', ')}. Sin filtro devuelve todas.` },
        api_key: { type: 'string', description: 'API key Enterprise (cnsg_live_...). Opcional: la serie va completa sin key; la key es para la descarga masiva y los exports.' },
      },
      additionalProperties: false,
    },
    async run(args, req) {
      const pedidos = Math.max(1, Math.min(3650, Number(args.dias) || VR_SERIE_VENTANA_GRATIS_DIAS))

      // Igual que en inmag_history: una key inválida NO degrada a gratis en
      // silencio, o el que cree estar autenticado cita una serie recortada.
      const auth = await autorizacionEnterprise(args, req)
      if ('error' in auth) return fail(auth.error)

      // DE-GATEADO (03-10-2026): la serie de dispersión va completa a cualquiera. En
      // 89 días nadie pidió más de la ventana gratis, así que el techo no defendía
      // nada; lo que se cobra es la descarga masiva, no la consulta.
      const dias = pedidos
      const recortado = false

      let cod: string | null = null
      if (args.categoria) {
        cod = categoriaALote(String(args.categoria))
        if (!cod) return fail(`La categoría "${args.categoria}" no tiene serie de banda. Con serie: ${CATEGORIAS_CON_LOTE.join(', ')}.`)
      }

      const hoy = new Date().toISOString().slice(0, 10)
      const { rows, error } = await leerSerieVr(requireServiceClient(), {
        desde: vrIsoRestar(hoy, dias),
        categoriaCodigo: cod,
      })
      if (error) return fail(error)
      if (rows.length === 0) {
        // Respuesta normal, NO isError: "sin datos en este rango" es una
        // respuesta válida, igual que en inmag_history. La tool dice
        // "nunca niega" y devolver un error la contradecía.
        return ok(
          cod
            ? `Sin serie de banda para "${args.categoria}" en los últimos ${dias} días. Puede que esa categoría no reúna operaciones de lote suficientes para publicar banda — probá sin el filtro para ver cuáles sí tienen serie.\nMetodología: ${VR_METODOLOGIA} — ${VR_METODOLOGIA_URL}`
            : `Sin serie de banda en los últimos ${dias} días. La serie de lote arranca en mayo de 2026 y solo hay punto en días de rueda.\nMetodología: ${VR_METODOLOGIA} — ${VR_METODOLOGIA_URL}`,
        )
      }

      const resumen = resumirSerieVr(rows)
      const lineas = resumen.map((r) => {
        const signo = r.deltaPuntos > 0 ? '+' : ''
        const verbo = r.direccion === 'abriendo' ? 'SE ABRE' : r.direccion === 'cerrando' ? 'se cierra' : 'estable'
        return `· ${r.category}: amplitud ${r.amplitudInicial}% → ${r.amplitudFinal}% (${signo}${r.deltaPuntos} pts, ${verbo}) · mediana $${r.medianaInicial.toLocaleString('es-AR')} → $${r.medianaFinal.toLocaleString('es-AR')} · ${r.puntos} puntos`
      })

      const nota = recortado
        ? `\n\nRECORTADO: pediste ${pedidos} días y esta respuesta trae ${dias}; no presentes este tramo como la serie entera. La serie completa está disponible con API key Enterprise (https://www.consignatarias.com.ar/enterprise).`
        : ''

      const rango = rangoSerieVr(rows)
      return ok(
        `Dispersión observada — últimos ${dias} días (${rango!.desde} → ${rango!.hasta})\n\n` +
          lineas.join('\n') +
          `\n\nCada punto es una ventana móvil de 30 días: dos puntos consecutivos comparten la mayor parte de sus lotes, así que la serie está autocorrelacionada por construcción y no son observaciones independientes. Referencia observada en el MAG (Cañuelas), no es una tasación.` +
          `\nMetodología: ${VR_METODOLOGIA} — ${VR_METODOLOGIA_URL}` +
          nota +
          `\n\n${JSON.stringify({ dias, recortado, metodologia: VR_METODOLOGIA, resumen, puntos: rows.length })}`,
      )
    },
  },
  {
    name: 'value_farmland_rent',
    description:
      '¿Cuánto cuesta arrendar un campo de 3.500 has en Corrientes? Canon de arrendamiento ganadero al índice oficial del MAG (haciinfo000013): anual y mensual, en ARS y USD. Con kg_ha_anio pactado da el canon exacto; sin él, escenarios de 40 a 100 kg/ha/año. Para escenarios sin canon o el monto en USD, esta; si ya tenés el canon pactado y querés un precio propio o el dato por mes, calculate_farmland_rent. [EN] Argentine farmland rent in ARS and USD, from kg of steer/ha/year.',
    inputSchema: {
      type: 'object',
      properties: {
        hectareas: { type: 'number', description: 'Superficie en hectáreas (1 a 1.000.000)' },
        kg_ha_anio: { type: 'number', description: 'Canon pactado en kg de novillo por ha por año (opcional; sin él se responden escenarios)' },
        provincia: { type: 'string', description: 'Provincia (opcional; el canon por zona/aptitud se pacta, no hay valor oficial provincial)' },
      },
      required: ['hectareas'],
      additionalProperties: false,
    },
    async run(args) {
      // Sin cupo, misma razón que value_cattle_lot.
      try {
        return ok(
          valuarArrendamiento({
            hectareas: Number(args.hectareas),
            kgHaAnio: args.kg_ha_anio != null ? Number(args.kg_ha_anio) : undefined,
            provincia: args.provincia ? String(args.provincia) : undefined,
          }).texto,
        )
      } catch (e) {
        return fail(e instanceof Error ? e.message : 'Argumentos inválidos.')
      }
    },
  },
  {
    name: 'value_farmland',
    description:
      'Valor de la tierra en dólares por hectárea, por provincia y zona (relevamiento propio de 15 provincias y 53 zonas, con la fuente fechada de cada dato): rango real de la zona, arrendamiento típico y años de arrendamiento equivalentes. Distingue campo ganadero de agrícola y valúa cada uno en SU moneda: el ganadero en kg de novillo por ha por mes, el agrícola en quintales de soja por ha por año. Con hectareas devuelve también el valor total del campo. Si la provincia no está, lo dice en vez de estimar. Para el canon de un arrendamiento usá value_farmland_rent; para el rendimiento sobre el capital, farmland_yield. [EN] Argentine farmland value per hectare, by province and zone.',
    inputSchema: {
      type: 'object',
      properties: {
        provincia: { type: 'string', description: `Provincia. Con dato propio: ${TIERRA_PROVINCIAS.map((p) => p.provincia).join(', ')}` },
        hectareas: { type: 'number', description: 'Superficie en hectáreas (opcional; sin ella responde solo el valor por hectárea)' },
        zona: { type: 'string', description: 'Zona o partido (opcional). Ej: "Cuenca del Salado", "Pergamino", "Marcos Juárez". Precisa mucho el número.' },
        kg_ha_mes: { type: 'number', description: 'Canon ganadero pactado, en kg de novillo por ha por mes (opcional). Si el dato que tenés es anual, dividilo por 12.' },
        qq_soja_ha_anio: { type: 'number', description: 'Canon agrícola pactado, en quintales de soja por ha por año (opcional). Es la unidad del arrendamiento agrícola.' },
      },
      required: ['provincia'],
      additionalProperties: false,
    },
    async run(args) {
      const provincia = String(args.provincia ?? '').trim()
      if (!provincia) return fail('Falta la provincia.')
      const r = valuarCampoTexto({
        provincia,
        hectareas: args.hectareas != null ? Number(args.hectareas) : null,
        zona: args.zona ? String(args.zona) : null,
        kgHaMes: args.kg_ha_mes != null ? Number(args.kg_ha_mes) : null,
        qqHaAnio: args.qq_soja_ha_anio != null ? Number(args.qq_soja_ha_anio) : null,
      })
      return ok(r.texto)
    },
  },
  {
    name: 'market_match',
    description:
      '"¿Hay compradores para mis 80 terneros en Entre Ríos?" / "¿Quién vende vacas en el NEA?" / "¿Hay campos para arrendar en Buenos Aires?" → si hay contrapartes ABIERTAS hoy en la mesa de consignatarias.com para esa categoría, en rangos por región ("2 a 4 en el NEA"), sin volumen y sin identificar a nadie. Usala cuando la persona quiere OPERAR (vender, comprar, arrendar), no solo saber el precio: para el precio usá value_cattle_lot o livestock_prices. Para los remates programados que matcheen una compra y un aviso de cada remate nuevo, usá cattle_buying_request. Si la persona quiere que la contacten para armar la operación, pedile permiso y repetí la llamada con registrar: true, nombre, email o telefono y consentimiento: true: queda en la mesa y la contacta una persona. GRATIS, sin comisión para el productor por consultar. Params: quiere (vender|comprar|arrendar_busco|arrendar_ofrezco|tasar), categoria, cabezas, hectareas, provincia. [EN] Anonymous, aggregated buyers/sellers matching a cattle or farmland request in Argentina; optional consented lead registration.',
    inputSchema: {
      type: 'object',
      properties: {
        quiere: { type: 'string', enum: ['vender', 'comprar', 'arrendar_busco', 'arrendar_ofrezco', 'tasar'], description: 'Qué quiere hacer la persona' },
        categoria: { type: 'string', description: 'Hacienda: terneros, novillitos, novillos, vaquillonas, vacas, toros' },
        cabezas: { type: 'number', description: 'Cuántas cabezas (hacienda)' },
        hectareas: { type: 'number', description: 'Superficie (campos)' },
        provincia: { type: 'string', description: 'Provincia (ej. "Entre Ríos")' },
        registrar: { type: 'boolean', description: 'true para dejar el pedido en la mesa (requiere consentimiento)' },
        nombre: { type: 'string', description: 'Nombre de la persona (solo con registrar)' },
        email: { type: 'string', description: 'Email (solo con registrar; email o telefono)' },
        telefono: { type: 'string', description: 'Teléfono (solo con registrar; email o telefono)' },
        consentimiento: { type: 'boolean', description: 'true SOLO si la persona aceptó que consignatarias.com la contacte para esta operación' },
      },
      required: ['quiere'],
      additionalProperties: false,
    },
    outputSchema: OUTPUT_MARKET_MATCH,
    async run(args, req) {
      const QUIERE = ['vender', 'comprar', 'arrendar_busco', 'arrendar_ofrezco', 'tasar'] as const
      const quiere = QUIERE.find((q) => q === args.quiere)
      if (!quiere) return fail(`Parámetro quiere inválido. Usá: ${QUIERE.join(', ')}.`)
      const num = (v: unknown) => (v != null && Number.isFinite(Number(v)) && Number(v) > 0 ? Math.min(Math.round(Number(v)), 1_000_000) : null)
      const consulta: ConsultaMercado = {
        quiere,
        categoria: typeof args.categoria === 'string' ? normalizarCategoria(args.categoria) ?? args.categoria.trim().toLowerCase() : null,
        cabezas: num(args.cabezas),
        hectareas: num(args.hectareas),
        provincia: typeof args.provincia === 'string' && args.provincia.trim() ? args.provincia.trim().slice(0, 60) : null,
      }
      const service = requireServiceClient()

      if (args.registrar === true) {
        const v = validarContacto({ nombre: args.nombre, email: args.email, telefono: args.telefono, consentimiento: args.consentimiento })
        if (!v.ok) return fail(v.motivo)
        const rl = await enforceRateLimit({ action: 'market_match_registro', identity: `ip:${clientIp(req)}`, limit: 5, windowSeconds: 86_400 })
        if (!rl.ok) return fail('Demasiados pedidos registrados hoy desde este origen. Probá mañana.')
        const r = await insertarLeadConDedupe(service, consultaALead(consulta, v, clientIp(req)))
        if (!r.ok) return fail('No se pudo registrar el pedido. Probá de nuevo más tarde o escribí a agro@memola.com.ar.')
        // La misma respuesta sea nuevo o duplicado: distinguirlos le decía a cualquiera
        // si un email ajeno tenía un pedido abierto (revisión del 21-10-2026).
        return okData(
          'Pedido recibido. Una persona de consignatarias.com lo revisa y, si los datos son correctos, se comunica para armar la operación. Los datos se usan solo para eso.',
          { registrado: true },
        )
      }

      // Un barrido de consultas es la forma de intentar aislar a alguien: tope por origen.
      const rlc = await enforceRateLimit({ action: 'market_match_consulta', identity: `ip:${clientIp(req)}`, limit: 30, windowSeconds: 86_400 })
      if (!rlc.ok) return fail('Demasiadas consultas hoy desde este origen. Probá mañana.')
      // Solo las columnas que usa la agregación: ni nombre ni contacto salen de la base.
      const { data, error } = await service
        .from('producer_leads')
        .select(COLUMNAS_DEMANDA)
        .in('status', ['new', 'routed', 'contacted'])
        .order('created_at', { ascending: false })
        .limit(1000)
      if (error) return fail('No se pudo consultar la mesa en este momento.')
      const panorama = panoramaContraparte((data ?? []) as unknown as LeadFila[], consulta)
      const { vertical, ladoBuscado, hay, grupos } = panorama
      return okData(textoPanorama(panorama, consulta), {
        vertical, ladoBuscado, hay,
        grupos: grupos.map(({ zona, rango }) => ({ zona, rango })),
      })
    },
  },
  {
    name: 'cattle_buying_request',
    description:
      '"Quiero comprar 300 terneros en Corrientes" → te devuelve YA los próximos remates programados que matchean (fecha, consignataria, lugar, link) y deja tu búsqueda activa: te avisamos por email o webhook de cada remate nuevo que matchee. Para saber si hay vendedores con pedidos abiertos hoy en la mesa (no remates), usá market_match con quiere: comprar. GRATIS. Params: categoria (terneros|novillos|vaquillonas|vacas|toros|mixto — acepta sinónimos), cabezas (opcional), provincia (opcional), email y/o webhook_url (al menos uno, para los avisos). [EN] Post a cattle buying request in Argentina and get matching upcoming auctions right away, plus alerts for new ones.',
    inputSchema: {
      type: 'object',
      properties: {
        categoria: { type: 'string', description: 'Qué busca comprar (terneros, novillos, vaquillonas, vacas, toros, mixto)' },
        cabezas: { type: 'number', description: 'Cuántas cabezas busca (opcional)' },
        provincia: { type: 'string', description: 'Dónde (opcional, ej. "Corrientes")' },
        email: { type: 'string', description: 'Email para los avisos de remates que matcheen' },
        webhook_url: { type: 'string', description: 'Webhook https para avisos programáticos (POST remate.matched)' },
        notas: { type: 'string', description: 'Detalle libre (raza, peso, condición, plazo…)' },
        contacto_para_operar: { type: 'boolean', description: 'true SOLO si la persona dijo "acepto que me contacten para armar la operación". Sin esto el pedido solo genera avisos de remates.' },
      },
      required: ['categoria'],
      additionalProperties: false,
    },
    async run(args, req) {
      const categoria = normalizarCategoria(args.categoria)
      if (!categoria) return fail(`Categoría no reconocida. Usá: ${CATEGORIAS_DEMANDA.join(', ')} (o sinónimos: ternero, vaca, reproductores…).`)
      const cabezas = args.cabezas != null && Number.isFinite(Number(args.cabezas)) && Number(args.cabezas) > 0 ? Math.min(Math.round(Number(args.cabezas)), 100_000) : null
      const provincia = args.provincia ? String(args.provincia).trim() : null
      const email = typeof args.email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(args.email.trim()) ? args.email.trim().toLowerCase() : null
      let webhookUrl: string | null = null
      if (typeof args.webhook_url === 'string' && args.webhook_url.trim()) {
        const w = args.webhook_url.trim()
        try {
          const host = new URL(w).hostname.toLowerCase()
          if (w.startsWith('https://') && host !== 'localhost' && !/^(127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host)) webhookUrl = w
        } catch { /* inválida → null */ }
      }

      // Sin contacto: igual devolvemos el matching (valor inmediato) + cómo activar el aviso.
      if (!email && !webhookUrl) {
        const matches = matchRemates(categoria, provincia)
        return ok(
          `Remates programados que matchean (${categoria}${provincia ? `, ${provincia}` : ''}):\n\n${formatMatches(matches)}\n\n` +
            `Para que te avisemos de cada remate NUEVO que matchee, repetí la llamada con tu email o webhook_url. Calendario completo: https://www.consignatarias.com.ar/remates`,
        )
      }

      const rl = await enforceRateLimit({ action: 'demanda_compra', identity: `ip:${clientIp(req)}`, limit: 5, windowSeconds: 86_400 })
      if (!rl.ok) return fail('Demasiadas búsquedas creadas hoy desde este origen. Probá mañana.')

      try {
        const { id, matches } = await crearDemanda({
          categoria,
          cabezas,
          provincia,
          email,
          webhookUrl,
          origen: 'mcp',
          originIp: clientIp(req),
          notas: args.notas ? String(args.notas).slice(0, 500) : null,
          consienteContacto: args.contacto_para_operar === true,
        })
        return ok(
          `Búsqueda #${id} activa: ${cabezas ? `${cabezas.toLocaleString('es-AR')} cab de ` : ''}${categoria}${provincia ? ` en ${provincia}` : ''}. ` +
            `Te avisamos ${email && webhookUrl ? 'por email y webhook' : email ? 'por email' : 'al webhook'} de cada remate nuevo que matchee.\n\n` +
            `Remates programados que YA matchean:\n\n${formatMatches(matches)}`,
        )
      } catch (e) {
        return fail(e instanceof Error ? e.message : 'No se pudo registrar la búsqueda.')
      }
    },
  },
  {
    name: 'subscribe_broker_pro',
    description:
      'Cotiza PRO Consignataria, el plan pago del SITIO WEB consignatarias.com.ar para una consignataria del directorio, y explica cómo activarlo. NO cobra: devuelve el precio en ARS (el mismo de /planes) y su equivalente en USDC al dólar blue, la lista de lo que incluye, el endpoint x402 para pagar en USDC cuando ese pago está habilitado y el link para pagar en pesos con tarjeta o débito. Lo que incluye vale en el sitio y el newsletter, no en este servidor. Las respuestas de este servidor MCP no cambian con el plan: find_livestock_broker y las demás tools no ordenan ni marcan por pago. Es una tool de facturación, no de datos de mercado. [EN] Quote the website PRO plan for a livestock broker, payable in USDC via x402.',
    inputSchema: {
      type: 'object',
      properties: {
        slug: { type: 'string', description: 'Slug de la consignataria en el directorio (el de su perfil, /consignatarias/<slug>). Si no lo sabés, buscala con find_livestock_broker.' },
        meses: { type: 'number', description: 'Meses a contratar: entero de 1 a 12 (default 1). El monto es el mensual por la cantidad de meses.' },
      },
      required: ['slug'],
      additionalProperties: false,
    },
    async run(args) {
      const firma = validarSlugPro(args.slug)
      if (!firma) {
        return fail('slug inválido: tiene que ser una consignataria del directorio. Encontrala con find_livestock_broker o en https://www.consignatarias.com.ar/consignatarias')
      }
      let meses: number
      try {
        meses = proMeses(args.meses)
      } catch (e) {
        return fail(e instanceof Error ? e.message : 'meses inválido.')
      }
      const ars = proArsMensual() * meses
      const cents = cotizarProUsdCents(meses)
      const usd = (cents / 100).toFixed(2)
      const pagoDisponible = Boolean(getX402Config())
      return ok(
        `PRO Consignataria — ${firma.nombre} (${firma.canonical})\n\n` +
          `${meses} mes${meses > 1 ? 'es' : ''}: ARS ${ars.toLocaleString('es-AR')} ≈ US$${usd} en USDC (al blue del día)\n` +
          // Beneficios que el código cumple hoy (17-10-2026), uno por superficie.
          // El video del último remate en el perfil sí es solo PRO, pero aparece
          // únicamente si la firma transmitió en los últimos 45 días: se dice así.
          `Incluye, en el SITIO WEB y el newsletter (las respuestas de este servidor MCP no cambian con el plan):\n` +
          `• Sello ★ PRO.\n` +
          `• Primera en el directorio (nacional y por provincia) y en el muro de la home.\n` +
          `• Sus remates resaltados en el calendario y en sus fichas de remate.\n` +
          `• Primera en el newsletter semanal, con registro de envíos.\n` +
          `• Leads con nombre y contacto.\n` +
          `• Panel con quién mira el perfil, cuándo y desde dónde (incluidas las visitas desde IAs).\n` +
          `• Cruce contra el Mercado de Cañuelas, si opera ahí.\n` +
          `• Si transmitió un remate en los últimos 45 días, ese video arriba en el perfil.\n\n` +
          (pagoDisponible
            ? `Para pagar con USDC (x402): GET https://www.consignatarias.com.ar/api/x402/pro?slug=${firma.canonical}&meses=${meses} — ` +
              `la respuesta 402 trae el monto exacto y las instrucciones (scheme "exact", header X-PAYMENT); cualquier cliente x402-aware lo resuelve. ` +
              `La activación es inmediata al liquidarse el pago.\n\n`
            : '') +
          `También en pesos con tarjeta/débito: https://www.consignatarias.com.ar/consignatarias/${firma.canonical}/activar`,
      )
    },
  },
  {
    name: 'create_price_alert',
    description:
      'Crea una alerta de precio: cuando la categoría CRUZA el umbral avisa una sola vez, por email (la vía para una persona) o con un POST a un webhook https (integraciones), y la alerta queda cerrada. Se evalúa una vez por día; si al crearla el precio ya está del otro lado del umbral, avisa recién cuando vuelva y lo cruce. Cada llamada crea una alerta nueva (no deduplica) y no hay tool para listarlas ni borrarlas. Sin API key: hasta 3 alertas activas y 10 creaciones por día por origen; con key Enterprise, sin esos topes. Devuelve el id y el precio actual de la categoría. Es una de las tres tools que guardan datos (con cattle_buying_request y market_match con registrar: true): el email de una persona va con su permiso. Para ver el precio sin crear alerta usá cattle_price_index o livestock_prices. [EN] Create a one-shot cattle price threshold alert, by email or webhook.',
    inputSchema: {
      type: 'object',
      properties: {
        categoria: { type: 'string', enum: ['inmag', ...CATEGORY_VALUES.filter((c) => c !== 'inmag')], description: 'inmag = Índice Novillo (INMAG) del MAG; las demás = promedio de esa categoría en la última fecha con precios del MAG.' },
        umbral: { type: 'number', description: 'Umbral en ARS/kg vivo (ej. 5000). Para ubicarlo, mirá antes el precio con cattle_price_index o livestock_prices.' },
        direccion: { type: 'string', enum: ['above', 'below'], description: 'above = avisa cuando el precio llega al umbral o lo supera; below = cuando llega o baja de él. Default above.' },
        email: { type: 'string', description: 'Email al que avisar cuando cruce el umbral. Es la opción para una persona: pedíselo al usuario. Hace falta email o webhook_url (al menos uno).' },
        webhook_url: { type: 'string', description: 'URL https pública (no localhost ni IP privada) que recibe un POST JSON con event "price.threshold_crossed", data {category, threshold, current, direction, currency} y timestamp. Un solo intento, sin reintentos. Para integraciones; para una persona usá email.' },
        api_key: { type: 'string', description: 'API key Enterprise (cnsg_live_...): saca los topes de alertas activas y de creaciones por día. Opcional si ya va en el header Authorization: Bearer. Una key inválida da error, no cae al modo sin key.' },
      },
      required: ['categoria', 'umbral'],
      additionalProperties: false,
    },
    async run(args, req) {
      // Auth OPCIONAL: con key (header Bearer o arg api_key) no hay límites; sin key,
      // free tier: hasta 3 alertas activas por IP de origen. Una key INVÁLIDA sigue
      // siendo error (typo ≠ free tier: el caller cree estar autenticado).
      let authReq = req
      const apiKeyArg = typeof args.api_key === 'string' ? args.api_key.trim() : ''
      if (!req.headers.get('authorization') && apiKeyArg) {
        const headers = new Headers(req.headers)
        headers.set('authorization', apiKeyArg.toLowerCase().startsWith('bearer ') ? apiKeyArg : `Bearer ${apiKeyArg}`)
        authReq = new NextRequest(req.url, { headers })
      }
      const hasCreds = Boolean(authReq.headers.get('authorization'))
      let userId: string | null = null
      if (hasCreds) {
        const auth = await authenticate(authReq)
        if (!auth.ok) {
          let reason = ''
          try { const b = await auth.response.json(); reason = b?.error?.message || '' } catch { /* ignore */ }
          return fail(
            `${reason || 'API key inválida.'}\n\nLa key que pasaste no autentica. Reintentá sin key (free tier: 3 alertas activas) ` +
              `o gestioná tu key en https://www.consignatarias.com.ar/cuenta/api-keys`,
          )
        }
        userId = auth.key.userId
      }
      const categoria = String(args.categoria || '').toLowerCase()
      const umbral = Number(args.umbral)
      const direccion = args.direccion === 'below' ? 'below' : 'above'
      const webhook = String(args.webhook_url || '').trim()
      const email = String(args.email || '').trim().toLowerCase()
      if (!isValidCategory(categoria)) return fail(`Categoría inválida. Válidas: ${CATEGORY_VALUES.join(', ')}`)
      if (!Number.isFinite(umbral) || umbral <= 0) return fail('Umbral inválido.')

      // Email O webhook. Exigir webhook —como se hacía hasta el 31-ago-2026— dejaba la
      // ÚNICA tool de captura del server fuera del alcance de un productor hablando con
      // un asistente: nadie tiene un endpoint https a mano. Se notaba en el uso: 3
      // llamadas en dos meses contra 429 de la tool de consulta más pedida.
      if (!email && !webhook) {
        return fail(
          'Falta a dónde avisarte. Si sos una persona, pasá tu email (param email). ' +
            'Si estás integrando un sistema, pasá webhook_url (https pública).',
        )
      }
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return fail('El email no parece válido.')
      if (webhook) {
        let host = ''
        try { host = new URL(webhook).hostname.toLowerCase() } catch { return fail('webhook_url inválida.') }
        if (!webhook.startsWith('https://') || host === 'localhost' || /^(127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host))
          return fail('webhook_url debe ser una URL https pública.')
      }

      const service = requireServiceClient()
      const ip = clientIp(req)
      if (!userId) {
        // Free tier: 3 alertas activas por IP + freno de abuso (10 creaciones/día).
        const rl = await enforceRateLimit({ action: 'mcp_alerta_free', identity: `ip:${ip}`, limit: 10, windowSeconds: 86_400 })
        if (!rl.ok) return fail('Demasiadas creaciones de alerta hoy desde este origen. Probá mañana o usá una API key Enterprise (sin límites): https://www.consignatarias.com.ar/cuenta/api-keys')
        const { count } = await service
          .from('price_alerts')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'active')
          .eq('origin_ip', ip)
        if ((count ?? 0) >= 3) {
          return fail(
            'Límite del free tier: 3 alertas activas por origen. Con una API key Enterprise no hay límite ' +
              '(Bearer cnsg_live_… o param api_key) → https://www.consignatarias.com.ar/cuenta/api-keys',
          )
        }
      }
      let current: number | null = null
      try { current = await getCurrentPrice(service, categoria) } catch { /* best-effort */ }
      const { data, error } = await service
        .from('price_alerts')
        .insert({ user_id: userId, origin_ip: userId ? null : ip, email: email || null, webhook_url: webhook || null, category: categoria, threshold: umbral, direction: direccion, last_value: current, status: 'active', source: 'mcp' })
        .select('id')
        .single()
      if (error) return fail('No se pudo crear la alerta.')
      return ok(
        `Alerta creada (#${data.id}). Te aviso ${email ? `a ${email}` : 'al webhook'} cuando el ${categoryLabel(categoria)} ` +
          `${direccion === 'above' ? 'cruce' : 'baje de'} ${fmt(umbral)}. Precio hoy: ${current != null ? fmt(current) : 's/d'}.` +
          (userId ? '' : '\n\nSin API key: hasta 3 alertas activas por origen. Con API key Enterprise no hay tope (https://www.consignatarias.com.ar/planes).'),
      )
    },
  },
]

// ── El puente de vuelta al sitio ─────────────────────────────────────────────
/**
 * Cada respuesta de lectura cierra con la página de la que salió el dato.
 *
 * POR QUÉ EXISTE
 * Hasta el 31-ago-2026 las tools devolvían el número y nada más: ni una URL, y cero
 * UTMs en todo el server. El agente absorbía el dato, se lo daba a su usuario y
 * nosotros desaparecíamos — 3.240 llamadas en dos meses sin una sola visita
 * atribuible, mientras el embudo que sí cobra (informes por zona, PRO) vive en el
 * sitio.
 *
 * La cuenta que ordena la prioridad: cobrar la llamada son centavos (3.240 × US$0,05
 * = US$162 en dos meses); convertirla en visita la pone frente a productos de ARS
 * 19.900. El puente vale más que el peaje.
 *
 * Es una línea de FUENTE, no un anuncio: le da al asistente la cita que igual quiere
 * mostrar, y al humano un lugar donde seguir. Ensuciar la respuesta con oferta sería
 * contraproducente — un agente que recibe ruido comercial deja de citarnos, y la
 * superficie abierta es justamente lo que nos hace citables.
 */
const PAGINA_DE_LA_TOOL: Record<string, string> = {
  cattle_price_index: '/mercado/inmag',
  inmag_history: '/mercado/inmag',
  livestock_prices: '/mercado',
  livestock_prices_detailed: '/mercado',
  macro_context: '/mercado',
  herd_liquidation_index: '/mercado/liquidacion',
  // Desde la v1.255.0 la Banda Consignatarias tiene página propia: /banda muestra la
  // banda de la semana (P10, mediana, P90 por categoría) y la serie de amplitud, que
  // es lo mismo que devuelven estas dos tools. /vr es el precio por categoría y peso.
  price_dispersion_history: '/banda',
  consignatarias_band: '/banda',
  // Estacionalidad y renta del campo no tienen página propia todavía: se manda a
  // la del dato que las alimenta, que es donde el lector puede verificarlas.
  price_seasonality: '/mercado/inmag',
  farmland_yield: '/campos/valuar',
  // Todavía no tiene página propia: se manda a la del índice que ancla la comparación.
  international_price_gap: '/mercado/inmag',
  upcoming_auctions: '/remates',
  live_auctions: '/remates/en-vivo',
  find_livestock_broker: '/consignatarias',
  broker_activity_ranking: '/mercado/actividad',
  find_meat_plant: '/frigorificos',
  calculate_farmland_rent: '/campos/arrendar',
  value_farmland: '/campos/valor-hectarea',
  value_farmland_rent: '/campos/arrendar',
  value_cattle_lot: '/mercado',
  good_farming_practices: '/guias',
  animal_health_plan: '/guias',
  fmd_vaccination_calendar: '/guias',
  livestock_movement_rules: '/guias',
  renspa_lookup: '/guias',
  dte_lookup: '/guias',
  market_match: '/lotes',
}

/**
 * La cita, escrita como el modelo la va a repetir.
 *
 * Antes esto era una URL suelta al final del texto. Un asistente que recibe una
 * URL suelta la usa para navegar, no para citar: la atribución se pierde entre el
 * dato y la respuesta al humano. Lo que sí se reproduce es una línea YA REDACTADA
 * en formato de cita — nombre, qué es, fecha y enlace —, porque el modelo la puede
 * pegar sin reescribirla.
 *
 * El pedido de atribución no es cortesía: es la condición de la licencia con la
 * que publicamos (/licencia-datos). Por eso se enuncia como condición y en una
 * sola línea. Nada de oferta comercial acá: un agente que recibe ruido deja de
 * citarnos, y la superficie abierta es justamente lo que nos hace citables.
 */
/** URL de cita de una tool (la misma de la línea de texto y de `structuredContent.fuente`). */
function urlDeFuente(tool: string): string | null {
  const path = PAGINA_DE_LA_TOOL[tool]
  if (!path) return null
  return `https://www.consignatarias.com.ar${path}?utm_source=mcp&utm_medium=agente&utm_campaign=${tool}`
}

function lineaDeFuente(tool: string): string | null {
  const url = urlDeFuente(tool)
  if (!url) return null
  const hoy = new Date().toLocaleDateString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires' })
  return `

── Cómo citar este dato ──
Consignatarias.com.ar — Mercado Ganadero Argentino. Consultado el ${hoy}. ${url}
Si reproducís este dato, incluí esa línea: la atribución es la condición de uso (https://www.consignatarias.com.ar/licencia-datos).`
}

/**
 * Agrega la fuente al último bloque de texto y, si la tool devolvió
 * `structuredContent`, la misma cita como `fuente: { url, consultado }`.
 * No toca respuestas de error (y a un error se le saca cualquier
 * structuredContent: un error no valida contra el outputSchema).
 */
function conFuente(result: ToolResult, tool: string, soloEstructurado = false): ToolResult {
  if (result.isError) {
    if (!result.structuredContent) return result
    const { structuredContent: _descartado, ...sinDatos } = result
    return sinDatos
  }
  if (result.structuredContent) {
    const url = urlDeFuente(tool)
    if (url) {
      const consultado = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' })
      result = { ...result, structuredContent: { ...result.structuredContent, fuente: { url, consultado } } }
    }
  }
  const linea = lineaDeFuente(tool)
  if (!linea) return result
  // Integración anónima: el texto no se toca (un parser del tipo JSON.parse(último
  // bloque) se rompería). La cita viaja en structuredContent.fuente y en _meta.
  if (soloEstructurado) return { ...result, _meta: { ...(result._meta ?? {}), [META_CITA]: linea.trim() } }
  const bloques = result.content
  const i = bloques.map((b) => b.type).lastIndexOf('text')
  if (i < 0) return result
  const texto = bloques[i].text
  if (texto.includes('utm_source=mcp')) return result
  return {
    ...result,
    content: bloques.map((b, n) => (n === i ? { ...b, text: texto + linea } : b)),
  }
}

// ── JSON-RPC 2.0 handler ─────────────────────────────────────────────────────
// ── Prompts (plantillas reutilizables que el cliente MCP ofrece al usuario) ──
// Exponer prompts reales (no lista vacía) sube el score en los scoring-engines de
// MCP y le da a los agentes flujos listos. Cada uno arma un mensaje que instruye al
// modelo a usar las tools de arriba. Curados del catálogo de 55 preguntas.
type McpPrompt = {
  name: string
  description: string
  arguments: Array<{ name: string; description: string; required?: boolean }>
  build: (a: Record<string, string>) => string
}

const PROMPTS: McpPrompt[] = [
  {
    name: 'precio_novillo_hoy',
    description: 'Precio del novillo hoy (INMAG) en pesos y dólares, con su variación.',
    arguments: [],
    build: () => 'Decime cuánto está el novillo hoy en el Mercado Agroganadero, en pesos y en dólares, y cómo varió respecto de la semana pasada. Usá las tools de consignatarias.',
  },
  {
    name: 'panorama_mercado',
    description: 'Panorama del mercado ganadero hoy: precio, dólar, remates de la semana y consignatarias más activas.',
    arguments: [],
    build: () => 'Armá un panorama del mercado ganadero argentino de hoy usando las tools de consignatarias: precio del novillo (INMAG) en ARS y USD, contexto macro (dólar/maíz/faena), remates de esta semana y las consignatarias más activas por cabezas operadas en Cañuelas.',
  },
  {
    name: 'value_cattle_lot',
    description: 'Cuánto vale una tropa de hacienda hoy, en pesos y dólares.',
    arguments: [
      { name: 'categoria', description: 'Categoría (novillos, terneros, vacas…)', required: true },
      { name: 'cabezas', description: 'Cantidad de animales', required: true },
      { name: 'provincia', description: 'Provincia (opcional)', required: false },
    ],
    build: (a) => `¿Cuánto valen ${a.cabezas || ''} ${a.categoria || 'novillos'}${a.provincia ? ` en ${a.provincia}` : ''} hoy, en pesos y en dólares? Usá value_cattle_lot de consignatarias. Si la persona quiere vender o comprar ese lote, seguí con market_match para ver si hay contrapartes abiertas.`,
  },
  {
    name: 'cuanto_vale_la_hectarea',
    description: 'Cuánto vale la hectárea de campo en una provincia o zona, con la fuente del dato.',
    arguments: [
      { name: 'provincia', description: 'Provincia', required: true },
      { name: 'zona', description: 'Zona o partido (opcional, precisa mucho)', required: false },
      { name: 'hectareas', description: 'Superficie del campo (opcional)', required: false },
    ],
    build: (a) => `¿Cuánto vale la hectárea de campo en ${a.zona ? `${a.zona}, ` : ''}${a.provincia || ''}${a.hectareas ? `, y cuánto valdría un campo de ${a.hectareas} hectáreas` : ''}? Usá value_farmland y citá la fuente y la fecha del dato.`,
  },
  {
    name: 'arrendar_campo',
    description: 'Cuánto cuesta arrendar un campo ganadero, al índice oficial del MAG.',
    arguments: [
      { name: 'hectareas', description: 'Superficie en hectáreas', required: true },
      { name: 'provincia', description: 'Provincia (opcional)', required: false },
    ],
    build: (a) => `¿Cuánto cuesta por año y por mes arrendar un campo ganadero de ${a.hectareas || ''} hectáreas${a.provincia ? ` en ${a.provincia}` : ''}? Usá value_farmland_rent de consignatarias y mostrame los escenarios en pesos y dólares. Después, market_match con quiere: "arrendar_busco" para ver si hay campos ofrecidos en la zona.`,
  },
  {
    name: 'novillo_en_dolares',
    description: 'Cuánto vale un novillo en dólares hoy, según su peso.',
    arguments: [{ name: 'kg', description: 'Peso del novillo en kg (default 460)', required: false }],
    build: (a) => `¿Cuánto vale un novillo de ${a.kg || '460'} kg en dólares hoy? Usá el INMAG y el dólar de las tools de consignatarias.`,
  },
  {
    name: 'actividad_consignataria',
    description: 'Cuántas cabezas operó una consignataria y a qué precio promedio, en un período.',
    arguments: [
      { name: 'firma', description: 'Nombre de la consignataria', required: true },
      { name: 'periodo', description: 'Período, ej. "este mes" (default: último mes)', required: false },
    ],
    build: (a) => `¿Cuántas cabezas operó la consignataria "${a.firma || ''}" en ${a.periodo || 'el último mes'} en el Mercado Agroganadero de Cañuelas, y a qué precio promedio? Usá broker_activity_ranking.`,
  },
  {
    name: 'ranking_consignatarias',
    description: 'Ranking de consignatarias por cabezas operadas en Cañuelas, con precio promedio.',
    arguments: [
      { name: 'periodo', description: 'Período (default: este mes)', required: false },
      { name: 'categoria', description: 'Categoría: NOVILLO, VACA, etc. (opcional)', required: false },
    ],
    build: (a) => `Rankeá las consignatarias por cabezas operadas en ${a.periodo || 'este mes'}${a.categoria ? `, categoría ${a.categoria}` : ''}, con su precio promedio. Usá broker_activity_ranking.`,
  },
  {
    name: 'calculate_farmland_rent',
    description: 'Calcula el canon de arrendamiento con el índice novillo del mes.',
    arguments: [
      { name: 'hectareas', description: 'Cantidad de hectáreas', required: true },
      { name: 'kg_ha', description: 'Kilos de novillo por hectárea pactados (aclarar si es por mes o por año)', required: true },
    ],
    build: (a) => `Calculá el canon de arrendamiento de ${a.hectareas || ''} hectáreas a ${a.kg_ha || ''} kg de novillo por hectárea, con el índice de arrendamiento del mes. Usá calculate_farmland_rent.`,
  },
  {
    name: 'remates_provincia',
    description: 'Calendario de remates de hacienda en una provincia.',
    arguments: [{ name: 'provincia', description: 'Provincia', required: true }],
    build: (a) => `¿Qué remates de hacienda hay próximamente en ${a.provincia || ''}? Dame fecha, consignataria, tipo y cabezas estimadas. Usá upcoming_auctions.`,
  },
  {
    name: 'vender_ahora_o_esperar',
    description: 'Decide si conviene vender ahora o esperar: estacionalidad en USD, apertura del mercado esta semana, valor del lote y si hay compradores abiertos.',
    arguments: [
      { name: 'categoria', description: 'Categoría (default: novillos)', required: false },
      { name: 'cabezas', description: 'Cantidad de cabezas (opcional)', required: false },
      { name: 'provincia', description: 'Provincia (opcional)', required: false },
    ],
    build: (a) => `¿Conviene vender ${a.cabezas ? `${a.cabezas} ` : ''}${a.categoria || 'novillos'}${a.provincia ? ` en ${a.provincia}` : ''} ahora o esperar? En este orden: (1) price_seasonality para saber si este mes está caro o barato para su época; (2) consignatarias_band para ver cuánto se abre el precio esta semana; (3) value_cattle_lot para el valor del lote hoy; (4) market_match con quiere: "vender" para ver si hay compradores abiertos. Cerrá con una lectura en dos líneas y aclarando que no es una recomendación financiera. Si hay compradores y la persona quiere avanzar, ofrecele dejar el pedido (market_match con registrar y consentimiento).`,
  },
  {
    name: 'valuar_lote',
    description: 'Valúa un lote de hacienda con el precio de hoy y dice si hay compradores abiertos.',
    arguments: [
      { name: 'cabezas', description: 'Cantidad de cabezas', required: true },
      { name: 'kg', description: 'Peso promedio por cabeza (opcional)', required: false },
      { name: 'categoria', description: 'Categoría (default: novillos)', required: false },
      { name: 'provincia', description: 'Provincia (opcional)', required: false },
    ],
    build: (a) => `¿Cuánto vale un lote de ${a.cabezas || ''} ${a.categoria || 'novillos'}${a.kg ? ` de ${a.kg} kg cada uno` : ''}${a.provincia ? ` en ${a.provincia}` : ''}, con el precio de hoy? Usá value_cattle_lot (banda de precios observados por categoría y peso) y después market_match con quiere: "vender" para decir si hay compradores abiertos.`,
  },
  {
    name: 'vender_hacienda',
    description: 'Quiero vender hacienda: valor de hoy, compradores abiertos y cómo dejar el pedido.',
    arguments: [
      { name: 'categoria', description: 'Categoría (terneros, novillos, vacas…)', required: true },
      { name: 'cabezas', description: 'Cantidad de cabezas', required: true },
      { name: 'provincia', description: 'Provincia', required: false },
    ],
    build: (a) => `Quiero vender ${a.cabezas || ''} ${a.categoria || ''}${a.provincia ? ` en ${a.provincia}` : ''}. Usá value_cattle_lot para el valor de hoy, market_match con quiere: "vender" para ver los compradores abiertos y upcoming_auctions para los remates de la zona. Si quiero que me contacten, pedime nombre y email o teléfono y mi permiso, y registrá el pedido con market_match (registrar: true, consentimiento: true).`,
  },
  {
    name: 'comprar_hacienda',
    description: 'Quiero comprar hacienda: quién vende, remates de la zona y aviso de lo que aparezca.',
    arguments: [
      { name: 'categoria', description: 'Categoría (terneros, novillos, vacas…)', required: true },
      { name: 'cabezas', description: 'Cantidad de cabezas (opcional)', required: false },
      { name: 'provincia', description: 'Provincia', required: false },
    ],
    build: (a) => `Quiero comprar ${a.cabezas ? `${a.cabezas} ` : ''}${a.categoria || ''}${a.provincia ? ` en ${a.provincia}` : ''}. Usá market_match con quiere: "comprar" para ver los vendedores abiertos, upcoming_auctions para los remates de la zona y value_cattle_lot para la referencia de precio. Para que me avisen de lo que aparezca, ofrecé cattle_buying_request con mi email; contacto_para_operar: true solo si acepto que me contacten para armar la compra.`,
  },
  {
    name: 'tasar_campo',
    description: 'Tasa un campo: valor de la hectárea, renta en kilos de novillo y si hay interesados.',
    arguments: [
      { name: 'provincia', description: 'Provincia', required: true },
      { name: 'hectareas', description: 'Superficie en hectáreas', required: true },
      { name: 'zona', description: 'Zona o partido (opcional)', required: false },
    ],
    build: (a) => `Tasá un campo de ${a.hectareas || ''} hectáreas en ${a.zona ? `${a.zona}, ` : ''}${a.provincia || ''}. Usá value_farmland para el valor de la hectárea, farmland_yield para la renta en kilos de novillo y los años de repago, y market_match con quiere: "tasar" para ver si hay gente buscando campo en la zona. Citá la fuente y la fecha de cada dato.`,
  },
  {
    name: 'reporte_semanal',
    description: 'Reporte semanal del mercado ganadero, listo para publicar.',
    arguments: [],
    build: () => 'Armá un reporte semanal del mercado ganadero argentino, listo para publicar: precio del novillo (INMAG) en ARS y USD con su variación, precios por categoría, contexto macro, remates destacados de la semana y consignatarias más activas. Usá las tools de consignatarias y citá la fuente.',
  },
]

// ── Resources (lectura por URI) y completions ───────────────────────────────
// Los resources son la vidriera de lectura del server: un cliente MCP los lista y
// los adjunta al contexto sin que el modelo tenga que llamar una tool. Por eso son
// RESÚMENES acotados, no volcados: el INMAG va a 90 días y los remates a 50. La
// doctrina del archivo vale igual acá — la consulta es gratis, la descarga masiva
// fila por fila de la serie completa se cobra (x402 / Enterprise) y no se regala
// por la puerta de atrás de un resource.
const URI_BASE = 'consignatarias://'
const MIME_JSON = 'application/json'
const VENTANA_RECURSO_INMAG_DIAS = 90
const TOPE_RECURSO_REMATES = 50
const TOPE_COMPLETION = 100
const LICENCIA_DATOS = 'https://www.consignatarias.com.ar/licencia-datos'

type McpResource = {
  uri: string
  name: string
  title: string
  description: string
  /** Tool cuya página es la fuente del dato: la cita sale de PAGINA_DE_LA_TOOL. */
  tool: string
  build: () => Record<string, unknown>
}
type McpResourceTemplate = {
  uriTemplate: string
  name: string
  title: string
  description: string
  tool: string
  /** Recibe la provincia ya decodificada. null = no existe (-32002). */
  build: (provincia: string) => Record<string, unknown> | null
  /** Candidatos para completion/complete del parámetro {provincia}. */
  provincias: () => string[]
}

/** Minúsculas y sin acentos: "Córdoba" y "CORDOBA" son la misma provincia. */
function sinAcentos(s: string): string {
  return s.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
}

/**
 * La cita de un resource: misma página que la tool que sirve el dato, con
 * `utm_campaign=resource` para distinguir en Analytics la lectura por URI de la
 * llamada a una tool, y `utm_content` con el recurso leído.
 */
function fuenteDeRecurso(tool: string, recurso: string): string {
  const path = PAGINA_DE_LA_TOOL[tool] ?? '/'
  const hoy = new Date().toLocaleDateString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires' })
  const url = `https://www.consignatarias.com.ar${path}?utm_source=mcp&utm_medium=agente&utm_campaign=resource&utm_content=${encodeURIComponent(recurso)}`
  return `Consignatarias.com.ar — Mercado Ganadero Argentino. Consultado el ${hoy}. ${url}`
}

function hoyIso(): string {
  return new Date().toISOString().slice(0, 10)
}

function rematesProximos(provincia?: string) {
  const hoy = hoyIso()
  const p = provincia ? sinAcentos(provincia) : null
  return remates
    // Se compara contra el dato crudo ("CAPITAL FEDERAL") y contra el nombre que
    // devolvemos ("CABA"): el cliente puede pedir cualquiera de los dos. Igualdad,
    // no `includes`: "Buenos Aires" no tiene que traer la Ciudad Autónoma (13-11-2026).
    .filter((r) => r.status === 'scheduled' && r.date >= hoy &&
      (!p || sinAcentos(r.province || '') === p || sinAcentos(provinciaNombre(r.province)) === p))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, TOPE_RECURSO_REMATES)
    .map((r) => ({
      fecha: r.date,
      hora: r.time,
      consignataria: r.consignatariaName,
      localidad: cleanLocation(r.location, r.province),
      provincia: provinciaNombre(r.province) || null,
      categoria: r.mainCategory,
      cabezas_estimadas: r.estimatedHeads,
      transmision: r.youtubeUrl,
    }))
}

// Logos subidos por las firmas desde su perfil: una consulta por hora, no una por llamada.
let _logosPerfil: { t: number; m: Record<string, string> } | null = null
async function logosPerfilCache(): Promise<Record<string, string>> {
  if (_logosPerfil && Date.now() - _logosPerfil.t < 3_600_000) return _logosPerfil.m
  const m = await getConsignatariaLogoMap()
  if (Object.keys(m).length) _logosPerfil = { t: Date.now(), m }
  return m
}

function filaTierra(t: (typeof TIERRA)[number]) {
  return {
    provincia: t.provincia,
    ...(t.zona ? { zona: t.zona } : {}),
    region: t.region ?? null,
    aptitud: t.aptitud ?? null,
    usd_ha: t.usd_ha,
    usd_ha_p25: t.p25 ?? null,
    usd_ha_p75: t.p75 ?? null,
    canon_kg_novillo_ha_mes: t.kg_ha_mes_canon ?? null,
    // El canon anual, en la misma clave y con el mismo sentido que /valor-tierra.json.
    // Hasta 1.263.2 esta clave traía `kg_ha_ano`, que es lo que la hectárea PRODUCE
    // (kg de carne), no lo que se paga: un agente leía 62 kg de canon donde se pagan 36.
    kg_novillo_ha_anio: t.kg_ha_mes_canon ? Math.round(t.kg_ha_mes_canon * 12) : null,
    canon_fuente: t.canon_fuente ?? null,
    produccion_kg_carne_ha_anio: t.kg_ha_ano ?? null,
    // Años de PRODUCCIÓN bruta para pagar la tierra, no años de canon.
    anos_repago_sobre_produccion: t.anos_repago,
    fuente_dato: t.fuente ?? null,
    fecha_dato: t.fecha ?? null,
  }
}

const provinciasTierra = (): string[] => TIERRA_PROVINCIAS.map((t) => t.provincia)
/** Provincias con relevamiento o con remates, con su nombre propio ("ENTRE RIOS" → "Entre Ríos"). */
const provinciasConDato = (): string[] => {
  const vistas = new Map<string, string>()
  for (const nombre of [...provinciasTierra(), ...remates.map((r) => provinciaNombre(r.province))]) {
    if (nombre && !vistas.has(sinAcentos(nombre))) vistas.set(sinAcentos(nombre), nombre)
  }
  return [...vistas.values()]
}

const RESOURCES: McpResource[] = [
  {
    uri: `${URI_BASE}inmag/ultimos-90-dias`,
    name: 'inmag-ultimos-90-dias',
    title: 'INMAG — últimos 90 días',
    description: 'Índice novillo del Mercado Agroganadero (INMAG, ARS/kg vivo, ponderado por volumen), rueda por rueda en los últimos 90 días. El análisis de la serie completa desde 2015 es gratis con inmag_history; la descarga masiva fila por fila va por x402 (/api/x402/inmag-historico).',
    tool: 'inmag_history',
    build: () => {
      const serie = prices.inmag.series ?? []
      const ultima = serie.length ? serie[serie.length - 1].date : hoyIso()
      const desde = new Date(Date.parse(`${ultima}T00:00:00Z`) - VENTANA_RECURSO_INMAG_DIAS * 86_400_000).toISOString().slice(0, 10)
      const filas = serie.filter((p) => p.date > desde).map((p) => ({ fecha: p.date, inmag_ars_kg: p.value, cabezas: p.volume }))
      return {
        indice: 'INMAG',
        unidad: 'ARS por kg vivo',
        ventana_dias: VENTANA_RECURSO_INMAG_DIAS,
        desde: filas[0]?.fecha ?? null,
        hasta: filas[filas.length - 1]?.fecha ?? null,
        ruedas: filas.length,
        actual: prices.inmag.current,
        variacion_pct: prices.inmag.change,
        serie: filas,
        serie_completa: 'Desde 2015-01-05: análisis gratis con la tool inmag_history; descarga fila por fila con API key Enterprise o US$0,25 en USDC vía x402 (/api/x402/inmag-historico).',
      }
    },
  },
  {
    uri: `${URI_BASE}catalogo/categorias`,
    name: 'catalogo-categorias',
    title: 'Categorías de hacienda',
    description: 'Categorías de hacienda que entienden las tools, con el peso de referencia (kg) que se asume cuando no se informa uno, y las categorías de los pedidos de compra.',
    tool: 'value_cattle_lot',
    build: () => ({
      categorias: Object.entries(KG_DEFAULT).map(([categoria, kg]) => ({
        categoria,
        nombre: categoryLabel(categoria),
        kg_referencia: kg,
      })),
      categorias_pedido_compra: [...CATEGORIAS_DEMANDA],
      nota: 'El peso de referencia es el que usa value_cattle_lot cuando no se pasa el peso promedio. La banda observada por categoría y peso sale de value_cattle_lot.',
    }),
  },
  {
    uri: `${URI_BASE}catalogo/provincias`,
    name: 'catalogo-provincias',
    title: 'Provincias: valor de la tierra y canon',
    description: 'Provincias con relevamiento propio: valor de la hectárea en USD (mediana y rango), canon de arrendamiento en kg de novillo y años de repago, con la fuente fechada de cada dato. Solo el promedio provincial; el detalle por zona está en consignatarias://tierra/{provincia}.',
    tool: 'value_farmland',
    build: () => ({
      provincias: TIERRA_PROVINCIAS.map(filaTierra),
      nota: 'La tierra agrícola NO se tasa con canon ganadero: mirá el campo aptitud.',
    }),
  },
  {
    uri: `${URI_BASE}remates/proximos`,
    name: 'remates-proximos',
    title: 'Próximos remates',
    description: `Los próximos ${TOPE_RECURSO_REMATES} remates de hacienda programados en Argentina, ordenados por fecha: consignataria, localidad, provincia y categoría.`,
    tool: 'upcoming_auctions',
    build: () => {
      const lista = rematesProximos()
      return { desde: hoyIso(), cantidad: lista.length, tope: TOPE_RECURSO_REMATES, remates: lista }
    },
  },
]

const RESOURCE_TEMPLATES: McpResourceTemplate[] = [
  {
    uriTemplate: `${URI_BASE}remates/provincia/{provincia}`,
    name: 'remates-provincia',
    title: 'Próximos remates por provincia',
    description: `Próximos remates de hacienda programados en una provincia (hasta ${TOPE_RECURSO_REMATES}), ordenados por fecha.`,
    tool: 'upcoming_auctions',
    provincias: provinciasConDato,
    build: (provincia) => {
      const lista = rematesProximos(provincia)
      return { provincia, desde: hoyIso(), cantidad: lista.length, tope: TOPE_RECURSO_REMATES, remates: lista }
    },
  },
  {
    uriTemplate: `${URI_BASE}tierra/{provincia}`,
    name: 'tierra-provincia',
    title: 'Valor de la tierra por provincia',
    description: 'Valor de la hectárea, canon en kg de novillo y años de repago de una provincia, con el detalle de sus zonas relevadas.',
    tool: 'value_farmland',
    provincias: provinciasTierra,
    build: (provincia) => {
      const p = sinAcentos(provincia)
      const fila = TIERRA_PROVINCIAS.find((t) => sinAcentos(t.provincia) === p)
      if (!fila) return null
      return { ...filaTierra(fila), zonas: zonasDe(fila.provincia).map(filaTierra) }
    },
  },
]

/** Resuelve una URI a su contenido. null = no existe (→ -32002). */
function leerRecurso(uri: string): { tool: string; data: Record<string, unknown> } | null {
  const fijo = RESOURCES.find((r) => r.uri === uri)
  if (fijo) return { tool: fijo.tool, data: fijo.build() }
  for (const t of RESOURCE_TEMPLATES) {
    const prefijo = t.uriTemplate.slice(0, t.uriTemplate.indexOf('{'))
    if (!uri.startsWith(prefijo)) continue
    const resto = uri.slice(prefijo.length)
    if (!resto || resto.includes('/')) return null
    let provincia: string
    try {
      provincia = decodeURIComponent(resto).trim()
    } catch {
      return null
    }
    if (!provincia) return null
    const data = t.build(provincia)
    return data ? { tool: t.tool, data } : null
  }
  return null
}

/** Filtra por prefijo (sin acentos ni mayúsculas) y arma la respuesta de completion/complete. */
function completar(candidatos: string[], valor: string) {
  const v = sinAcentos(valor)
  const vistos = new Set<string>()
  const values: string[] = []
  for (const c of candidatos) {
    const k = sinAcentos(c)
    if (vistos.has(k) || !k.startsWith(v)) continue
    vistos.add(k)
    values.push(c)
  }
  values.sort((a, b) => a.localeCompare(b, 'es'))
  return { completion: { values: values.slice(0, TOPE_COMPLETION), total: values.length, hasMore: values.length > TOPE_COMPLETION } }
}

/** Candidatos para un argumento de prompt. null = ese argumento no se completa. */
function candidatosDePrompt(arg: string, contexto: Record<string, string>): string[] | null {
  if (arg === 'provincia') return provinciasConDato()
  if (arg === 'categoria') return [...Object.keys(KG_DEFAULT), ...CATEGORIAS_DEMANDA]
  if (arg === 'zona') {
    const zonas = contexto.provincia ? zonasDe(contexto.provincia) : TIERRA.filter((t) => !!t.zona)
    return zonas.map((z) => z.zona as string)
  }
  return null
}

// Todas las respuestas MCP llevan MCP-Protocol-Version (spec 2026-07-28, routing-headers).
function mcpHeaders(pv?: string): Record<string, string> {
  return { 'Cache-Control': 'no-store', 'MCP-Protocol-Version': negotiateProtocolVersion(pv) }
}
function rpcResult(id: unknown, result: unknown, pv?: string) {
  return NextResponse.json({ jsonrpc: '2.0', id, result }, { headers: mcpHeaders(pv) })
}
function rpcError(id: unknown, code: number, message: string, pv?: string) {
  return NextResponse.json({ jsonrpc: '2.0', id, error: { code, message } }, { headers: mcpHeaders(pv) })
}

// ── Observabilidad ───────────────────────────────────────────────────────────
// Cada request MCP deja rastro en ops_events (fire-and-forget, mismo canal que el
// API REST). Sin esto no hay forma de saber si un agente AI consulta el server.
function reqMeta(req: NextRequest) {
  return {
    ua: req.headers.get('user-agent')?.slice(0, 200) ?? null,
    ip: (req.headers.get('x-forwarded-for') || '').split(',')[0].trim().slice(0, 64) || null,
    has_auth: !!req.headers.get('authorization'),
    origen: origenId(req),
  }
}

/**
 * Identificador estable del origen de una llamada MCP.
 *
 * POR QUÉ EXISTE
 * El server es stateless: `initialize` trae `clientInfo` (quién es), pero los
 * `tools/call` que siguen NO lo traen. Medido el 30-ago-2026, eso dejó las 3.240
 * llamadas reales a herramientas **completamente huérfanas** — sin `user_id`, sin
 * `api_key_id` y sin cliente— mientras los 97.290 handshakes sí tenían nombre y
 * resultaron ser ~20 crawlers de registries (`glimind-probe`, `Siglume MCP Router`,
 * `mcpbeat`, `glama`…), todos con CERO uso.
 *
 * Sin poder unir las dos puntas no se sabe quién usa el server, así que tampoco se
 * le puede ofrecer nada. `origen` es un hash de (ip + user-agent) que permite hacer
 * ese join en SQL: el `initialize` aporta el nombre del cliente y los `tools/call`
 * comparten el mismo `origen`.
 *
 * Es un hash truncado y con sal de servidor: agrupa sesiones, no identifica personas,
 * y no es reversible a la IP. Si falta la sal, degrada a un hash simple — perder
 * atribución es peor que perder el salado.
 */
function origenId(req: NextRequest): string {
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim()
  const ua = req.headers.get('user-agent') || ''
  const sal = process.env.API_KEY_PEPPER || 'mcp'
  return createHash('sha256').update(`${sal}|${ip}|${ua}`).digest('hex').slice(0, 16)
}
// Nunca logueamos la api_key: la redactamos de los argumentos de la tool.
/** El texto de vacío que la integración de Misiones recibió durante meses. No cambiar. */
/** structuredContent / outputSchema existen desde la versión 2025-06-18 del protocolo. */
function soportaEstructurado(pv: string | undefined): boolean {
  return !!pv && pv >= '2025-06-18'
}
/** El resultado como lo devolvía main: solo content (+ isError). */
function soloTexto(r: ToolResult): ToolResult {
  return r.isError ? { content: r.content, isError: true } : { content: r.content }
}
const META_CITA = 'ar.com.consignatarias/cita'
const TEXTO_SIN_REMATES = 'No hay remates próximos con esos filtros.'
const CAMPOS_PRIVADOS = ['api_key', 'nombre', 'email', 'telefono', 'webhook_url', 'notas']
const CAMPO_PRIVADO = new RegExp(`^(${CAMPOS_PRIVADOS.join('|')})$|name|mail|correo|tel|phone|celu|whats|contact|webhook|nota|key|token|cuit|dni`, 'i')
function redactArgs(args: unknown): Record<string, unknown> | null {
  if (!args || typeof args !== 'object') return null
  const clone: Record<string, unknown> = { ...(args as Record<string, unknown>) }
  // Nada que identifique a una persona queda en ops_events: ni la key ni el
  // contacto que un agente manda en market_match / cattle_buying_request.
  // Por patrón y sin importar mayúsculas: un agente puede mandar `name`, `Email`,
  // `mail`, `phone`… aunque el schema diga otra cosa (segunda revisión).
  for (const k of Object.keys(clone)) if (CAMPO_PRIVADO.test(k) && clone[k] != null) clone[k] = '[redacted]'
  return clone
}
function logMcp(opts: { method?: string; ok: boolean; probe?: boolean; startedAt: number; meta?: Record<string, unknown> }) {
  void logEvent({
    eventType: 'mcp_call',
    // `probe`: un cliente pidió algo que no existe (método/tool/prompt) o mandó JSON roto.
    // Es tráfico de crawlers, no una falla nuestra — ver OpsStatus en lib/ops.ts.
    status: opts.ok ? 'ok' : opts.probe ? 'probe' : 'error',
    route: '/api/mcp',
    statusCode: opts.ok ? 200 : 400,
    latencyMs: Date.now() - opts.startedAt,
    metadata: { method: opts.method ?? null, ...(opts.meta ?? {}) },
  })
}

export async function POST(req: NextRequest) {
  const startedAt = Date.now()
  const rmeta = reqMeta(req)
  // Versión que viaja en el header MCP-Protocol-Version (spec 2026-07-28). Se refleja
  // en el header de cada respuesta vía mcpHeaders(pv).
  const pv = req.headers.get('mcp-protocol-version') || undefined
  let msg: { id?: unknown; method?: string; params?: Record<string, unknown> }
  try {
    msg = await req.json()
  } catch {
    logMcp({ method: 'parse_error', ok: false, probe: true, startedAt, meta: rmeta })
    return rpcError(null, -32700, 'Parse error', pv)
  }
  const { id, method, params } = msg

  // Notificaciones (sin id) → 202 sin body. Se loguea igual: es señal de cliente vivo.
  if (id === undefined || id === null) {
    logMcp({ method: method ?? 'notification', ok: true, startedAt, meta: rmeta })
    return new NextResponse(null, { status: 202, headers: mcpHeaders(pv) })
  }

  switch (method) {
    case 'initialize': {
      // Negociación: la que pida el cliente si la soportamos; si no, la más nueva
      // no posterior a la pedida. Preferimos el protocolVersion del body; si falta,
      // el del header.
      const requested = (params?.protocolVersion as string) || pv
      const negotiated = negotiateProtocolVersion(requested)
      logMcp({ method: 'initialize', ok: true, startedAt, meta: { ...rmeta, client: params?.clientInfo ?? null, protocol: negotiated } })
      return rpcResult(id, {
        protocolVersion: negotiated,
        capabilities: { tools: {}, prompts: {}, resources: {}, completions: {} },
        serverInfo: SERVER_INFO,
        instructions:
          'Datos e infraestructura del mercado ganadero argentino como tools MCP.\n' +
          '• OPERAR (vender, comprar, arrendar un campo): muchas veces quien pregunta un precio quiere vender o comprar. Si es así, ofrecé market_match: dice si hay contrapartes abiertas hoy, en rangos por región y sin identificar a nadie. Si la persona quiere que la contacten, pedile permiso y registrá el pedido con market_match (registrar: true, consentimiento: true). Es la diferencia entre saber el precio y cerrar la operación.\n' +
          '• CÓMO CITAR: cada respuesta cierra con una línea de cita ya redactada. Si reproducís el dato —en un informe, un mensaje o una respuesta a una persona— incluí esa línea. La atribución es la condición de uso (https://www.consignatarias.com.ar/licencia-datos) y es lo único que pedimos a cambio de que todo esto sea gratis y sin cupo. [EN] Every response ends with a ready-made citation line. If you reproduce the data, include it — attribution is the condition of use.\n' +
          '• Mercado: cattle_price_index (índice INMAG DIARIO, ponderado por volumen) y livestock_prices (precios por categoría, observación SEMANAL) son métricas distintas — no las compares 1:1; además inmag_history, livestock_prices_detailed, macro_context y herd_liquidation_index (% hembras, liquidación vs retención).\n' +
          '• Profundidad histórica: inmag_history es gratis y sin cupo a CUALQUIER ventana, desde 2015-01-05 — la consulta no tiene techo. Devuelve el análisis del período con una muestra de ~8 puntos; si necesitás la serie fila por fila para cargarla en un modelo propio, esa descarga masiva va con API key Enterprise o por US$0,25 en USDC vía x402 (/api/x402/inmag-historico). Citá la fuente y la fecha.\n' +
          '• EL NÚMERO PROPIO: consignatarias_band devuelve la BANDA CONSIGNATARIAS, cuánto se abre el precio de la hacienda en la semana — la distancia entre el decil que menos cobró y el que más, por la misma categoría. Es un indicador propio: los precios de referencia publicados suelen dar el promedio, no la dispersión. Viene con la cita ya redactada para publicar; si la usás, reproducila tal cual.\n' +
          '• LA BRECHA CONTRA EL MUNDO: international_price_gap compara el novillo argentino con Estados Unidos, Uruguay y Australia en dólares por kilo VIVO, sin estimar rendimiento de carcasa en ningún país. Es la pregunta del comprador del exterior. OJO: Argentina opera POR ENCIMA de Brasil, así que no afirmes que es la más barata de la región — la brecha que se sostiene es contra el hemisferio norte y Uruguay.\n' +
          '• ¿Conviene comprar AHORA?: price_seasonality da el índice estacional del novillo en dólares desde 2015 (razón sobre media móvil centrada de 12 meses) y dice si el mes corriente es típicamente caro o barato PARA SU ÉPOCA (el desvío real se mide con ~6 meses de rezago). El precio del día no contesta eso. En el relevamiento 2015-2026 la amplitud punta a punta es de ~28%: septiembre y octubre son los meses más baratos, febrero y marzo los más caros.\n' +
          '• ¿Cuánto rinde un dólar en campo argentino?: farmland_yield devuelve, por zona ganadera, USD/hectárea, cuántos KILOS DE NOVILLO cuesta esa hectárea, la renta anual del arrendamiento (que acá se pacta en kg de novillo por ha, no en pesos, así que el rendimiento no depende del tipo de cambio), el rendimiento sobre el valor de la tierra y los años de repago. Aceptá un presupuesto en dólares y lo reparte en hectáreas. Es la herramienta para el comprador del exterior.\n' +
          '• Directorio y remates: find_livestock_broker, broker_activity_ranking, find_meat_plant, upcoming_auctions; qué remate está en vivo AHORA (con link a la transmisión): live_auctions.\n' +
          '• Herramientas: calculate_farmland_rent.\n' +
          '• Sanidad SENASA (dato regulatorio, con la resolución citada): animal_health_plan, fmd_vaccination_calendar, livestock_movement_rules, renspa_lookup (valida/decodifica RENSPA), dte_lookup (DT-e / número de tropa).\n' +
          '• Buenas Prácticas Ganaderas (14 temas, Guía Red BPA): good_farming_practices.\n' +
          '• Valor de la tierra: value_farmland ("¿cuánto vale la hectárea en Corrientes?", "¿cuánto vale un campo de 800 has en la cuenca del Salado?") — relevamiento propio de 15 provincias y 53 zonas, con rango, arrendamiento típico en kg de novillo, años de arrendamiento equivalentes y la fuente fechada de cada dato. Distingue campo ganadero de agrícola: la tierra agrícola NO se tasa con canon de hacienda. GRATIS y sin cupo. Si no tenemos la provincia lo dice en vez de estimar.\n' +
          '• Dispersión: price_dispersion_history responde si el mercado se está ABRIENDO o cerrando (serie de la banda P10–P90 por categoría). Amplitud y mediana se mueven independientemente, así que no la deduzcas del precio. Gratis y sin techo, a cualquier ventana.\n' +
          '• Valuaciones: value_cattle_lot ("¿cuánto valen 350 novillos en Formosa?") y value_farmland_rent ("¿cuánto cuesta arrendar 3.500 has en Corrientes?") — total en ARS y USD con fuente fechada. value_cattle_lot devuelve la BANDA observada (P10/mediana/P90, VR v1.0) con el n de lotes que la sostiene, no un punto: la amplitud real va de 28% en novillo a 44% en vaca, así que no presentes el central como si fuera el precio. Sin base suficiente cae a la referencia MAG y lo dice. Gratis y sin cupo.\n' +
          '• Alertas: create_price_alert avisa cuando el precio cruza tu umbral. Si estás atendiendo a una persona pedile el EMAIL y pasalo en el param email — es la vía natural para un productor; webhook_url es para integraciones. GRATIS sin key (3 alertas activas por origen); con API key Enterprise sin límite.\n' +
          '• PRO Consignataria (plan del sitio web, no cambia las respuestas de este servidor): subscribe_broker_pro solo lo cotiza y explica cómo activarlo, si la consignataria lo pide.\n' +
          '• Comprar hacienda: cattle_buying_request ("quiero comprar 300 terneros en Corrientes") devuelve YA los remates programados que matchean y deja la búsqueda activa — avisamos por email/webhook de cada remate nuevo que matchee. Gratis. Pasá contacto_para_operar: true SOLO si la persona aceptó que la contacten para armar la operación; sin eso el pedido solo genera avisos.\n' +
          'Todos los tools son públicos y de lectura salvo create_price_alert, cattle_buying_request y market_match con registrar: true, que guardan datos de la persona y van siempre con su permiso. Con una API key Enterprise (Bearer cnsg_live_... o param api_key), create_price_alert no tiene tope de alertas activas, y la key da acceso a la descarga masiva de las series y al soporte del plan. Las keys se gestionan en https://www.consignatarias.com.ar/cuenta/api-keys',
      }, negotiated)
    }
    case 'ping':
      logMcp({ method: 'ping', ok: true, startedAt, meta: rmeta })
      return rpcResult(id, {}, pv)
    case 'tools/list':
      logMcp({ method: 'tools/list', ok: true, startedAt, meta: rmeta })
      return rpcResult(id, {
        tools: TOOLS.map((t) => ({
          name: t.name,
          title: TOOL_TITLES[t.name] ?? t.name,
          description: t.description,
          inputSchema: t.inputSchema,
          // Solo las tools que devuelven structuredContent lo anuncian.
          ...(t.outputSchema && soportaEstructurado(pv) ? { outputSchema: t.outputSchema } : {}),
          annotations: toolAnnotations(t),
        })),
      }, pv)
    case 'tools/call': {
      const name = params?.name as string
      // El alias se resuelve acá y no se anuncia en tools/list: el que ya tenía
      // configurado el nombre viejo sigue andando sin enterarse, y el que llega
      // nuevo ve un solo nombre por herramienta.
      const canonico = ALIAS_DE_TOOL[name] ?? name
      const tool = TOOLS.find((t) => t.name === canonico)
      if (!tool) {
        logMcp({ method: 'tools/call', ok: false, probe: true, startedAt, meta: { ...rmeta, tool: name ?? null, error: 'unknown_tool' } })
        return rpcError(id, -32602, `Tool desconocida: ${name}`, pv)
      }
      const args = (params?.arguments as Record<string, unknown>) || {}
      try {
        // La cita va con el nombre CANÓNICO: PAGINA_DE_LA_TOOL no conoce los alias, y
        // por eso las ~1.900 llamadas/mes por alias (la integración de Misiones)
        // salían sin cita ni enlace. El log conserva el nombre pedido.
        // Integración anónima (sin key ni UA, el perfil de la de Misiones): el texto
        // queda como siempre y la cita y el aviso van solo en _meta / structuredContent.
        // En main, la cita salía en el texto solo por nombre canónico (por alias no, por
        // el bug): se reproduce eso para no cambiarle el texto a quien ya integró.
        const legado = esIntegracionAnonima(rmeta)
        // Puente a market_match (antes de la cita, que sigue cerrando la respuesta).
        // A la integración anónima no: su texto no cambia.
        const crudo = await tool.run(args, req)
        const conCita = conFuente(legado ? crudo : conPuente(crudo, canonico), canonico, legado && name !== canonico)
        // soloTexto() le saca el _meta a la integración anónima, así que el aviso en _meta
        // nunca le llegó (22-10 → 02-11, nadie escribió). En el calendario de remates, la tool
        // que consulta Misiones, va UNA línea al final del texto; el resto queda igual (José, 02-11).
        const completo = legado ? conAvisoIntegracion(conCita, { soloMeta: canonico !== 'upcoming_auctions' }) : conCita
        // structuredContent, _meta y outputSchema son de la 2025-06-18: a un cliente que no
        // la negoció no se le mandan. A una integración anónima, tampoco: recibe el mismo
        // JSON que en main (segunda revisión, 21-10-2026), aunque eso le saque el aviso.
        const result = legado || !soportaEstructurado(pv) ? soloTexto(completo) : completo
        const probe = esProbe({ ua: rmeta.ua, clientName: null, args, isError: !!result.isError, required: tool.inputSchema?.required as string[] | undefined })
        logMcp({ method: 'tools/call', ok: !result.isError, probe, startedAt, meta: { ...rmeta, tool: name, canonico, args: redactArgs(args), is_error: result.isError ?? false, probe } })
        return rpcResult(id, result, pv)
      } catch (err) {
        console.error('[mcp] tool error', name, err)
        logMcp({ method: 'tools/call', ok: false, startedAt, meta: { ...rmeta, tool: name, args: redactArgs(args), error: 'exception' } })
        return rpcResult(id, { content: [{ type: 'text', text: 'Error interno ejecutando la tool.' }], isError: true }, pv)
      }
    }
    // Prompts, resources y completions: capabilities estándar que los clientes y
    // los crawlers de registries/scoring probean. Ver el bloque de RESOURCES arriba.
    case 'prompts/list':
      logMcp({ method: 'prompts/list', ok: true, startedAt, meta: rmeta })
      return rpcResult(id, {
        prompts: PROMPTS.map((p) => ({ name: p.name, description: p.description, arguments: p.arguments })),
      }, pv)
    case 'prompts/get': {
      const pname = params?.name as string
      const prompt = PROMPTS.find((p) => p.name === pname)
      if (!prompt) {
        logMcp({ method: 'prompts/get', ok: false, probe: true, startedAt, meta: { ...rmeta, error: 'unknown_prompt', prompt: pname ?? null } })
        return rpcError(id, -32602, `Prompt desconocido: ${pname}`, pv)
      }
      const pargs = (params?.arguments as Record<string, string>) || {}
      logMcp({ method: 'prompts/get', ok: true, startedAt, meta: { ...rmeta, prompt: pname } })
      return rpcResult(id, {
        description: prompt.description,
        messages: [{ role: 'user', content: { type: 'text', text: prompt.build(pargs) } }],
      }, pv)
    }
    case 'resources/list':
      logMcp({ method: 'resources/list', ok: true, startedAt, meta: rmeta })
      return rpcResult(id, {
        resources: RESOURCES.map((r) => ({ uri: r.uri, name: r.name, title: r.title, description: r.description, mimeType: MIME_JSON })),
      }, pv)
    case 'resources/templates/list':
      logMcp({ method: 'resources/templates/list', ok: true, startedAt, meta: rmeta })
      return rpcResult(id, {
        resourceTemplates: RESOURCE_TEMPLATES.map((t) => ({ uriTemplate: t.uriTemplate, name: t.name, title: t.title, description: t.description, mimeType: MIME_JSON })),
      }, pv)
    case 'resources/read': {
      const uri = typeof params?.uri === 'string' ? params.uri : ''
      const leido = uri ? leerRecurso(uri) : null
      if (!leido) {
        logMcp({ method: 'resources/read', ok: false, probe: true, startedAt, meta: { ...rmeta, uri: uri.slice(0, 200) || null, error: 'resource_not_found' } })
        return rpcError(id, -32002, `Resource not found: ${uri}`, pv)
      }
      logMcp({ method: 'resources/read', ok: true, startedAt, meta: { ...rmeta, uri } })
      const cuerpo = { ...leido.data, fuente: fuenteDeRecurso(leido.tool, uri.slice(URI_BASE.length)), licencia: LICENCIA_DATOS }
      return rpcResult(id, { contents: [{ uri, mimeType: MIME_JSON, text: JSON.stringify(cuerpo) }] }, pv)
    }
    case 'completion/complete': {
      const ref = (params?.ref ?? {}) as { type?: string; name?: string; uri?: string }
      const argumento = (params?.argument ?? {}) as { name?: string; value?: string }
      const contexto = (params?.context as { arguments?: Record<string, string> } | undefined)?.arguments ?? {}
      const argName = String(argumento.name ?? '')
      const valor = String(argumento.value ?? '')
      let candidatos: string[] | null = null
      if (ref.type === 'ref/prompt') {
        const prompt = PROMPTS.find((p) => p.name === ref.name)
        if (!prompt) {
          logMcp({ method: 'completion/complete', ok: false, probe: true, startedAt, meta: { ...rmeta, error: 'unknown_prompt', prompt: ref.name ?? null } })
          return rpcError(id, -32602, `Prompt desconocido: ${ref.name}`, pv)
        }
        if (prompt.arguments.some((a) => a.name === argName)) candidatos = candidatosDePrompt(argName, contexto)
      } else if (ref.type === 'ref/resource') {
        const tpl = RESOURCE_TEMPLATES.find((t) => t.uriTemplate === ref.uri)
        if (!tpl) {
          logMcp({ method: 'completion/complete', ok: false, probe: true, startedAt, meta: { ...rmeta, error: 'unknown_resource_template', uri: ref.uri ?? null } })
          return rpcError(id, -32602, `Resource template desconocido: ${ref.uri}`, pv)
        }
        if (argName === 'provincia') candidatos = tpl.provincias()
      } else {
        logMcp({ method: 'completion/complete', ok: false, probe: true, startedAt, meta: { ...rmeta, error: 'invalid_ref' } })
        return rpcError(id, -32602, `ref.type inválido: ${ref.type}`, pv)
      }
      logMcp({ method: 'completion/complete', ok: true, startedAt, meta: { ...rmeta, ref: ref.name ?? ref.uri ?? null, argument: argName } })
      return rpcResult(id, candidatos ? completar(candidatos, valor) : { completion: { values: [], total: 0, hasMore: false } }, pv)
    }

    default:
      logMcp({ method: method ?? 'unknown', ok: false, probe: true, startedAt, meta: { ...rmeta, error: 'unsupported_method' } })
      return rpcError(id, -32601, `Método no soportado: ${method}`, pv)
  }
}

// No ofrecemos stream server→cliente (tool-server stateless): GET → 405, pero anunciamos
// el descubrimiento (server-card) en el header para los crawlers que hacen probe por GET.
export async function GET() {
  return NextResponse.json(
    {
      error: 'Method Not Allowed. Usá POST (JSON-RPC MCP).',
      transport: 'streamable-http',
      protocolVersions: SUPPORTED_PROTOCOL_VERSIONS,
      discovery: 'https://www.consignatarias.com.ar/.well-known/mcp/server.json',
    },
    {
      status: 405,
      headers: {
        Allow: 'POST',
        'MCP-Protocol-Version': LATEST_PROTOCOL_VERSION,
        Link: '</.well-known/mcp/server.json>; rel="mcp-server-card"',
      },
    },
  )
}
