/**
 * livestock_prices marca las categorías que NO son observadas. Una categoría es observada si
 * viene del SIO del MAG o si el scraper la marca `observado: true` (el ternero mensual de
 * MAGyP, desde v1.263.x). Si no, es INMAG × ratio y se declara ESTIMADO.
 * La integración anónima de Misiones recibe el texto y el JSON de siempre.
 *
 * El dato del día decide si el ternero sale observado o estimado: por eso los tests sobre
 * market-prices.json verifican COHERENCIA con la regla del route, y la rama ESTIMADO se prueba
 * aparte con un dato fijo (si no, queda sin cubrir el día que todas las categorías son observadas).
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'
import marketPrices from '@/lib/data/market-prices.json'

vi.mock('@/lib/supabase', () => ({ requireServiceClient: () => ({}), createServiceClient: () => ({}) }))
vi.mock('@/lib/ops', () => ({ logEvent: vi.fn() }))
vi.mock('@/lib/rate-limit-db', () => ({ enforceRateLimit: async () => ({ ok: true }), clientIp: () => '1.2.3.4' }))

type Resultado = { content: { type: string; text: string }[]; structuredContent?: { prices: Record<string, { estimado?: boolean; metodo?: string | null; head?: number | null }> } }
type Cat = { source?: string; observado?: boolean }

async function llamar(name: string, args: Record<string, unknown>, headers: Record<string, string>) {
  const { POST } = await import('./route')
  const req = new NextRequest('https://x/api/mcp', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }),
  })
  return (await (await POST(req)).json()).result as Resultado
}

const MAG_OBSERVADO = 'mercadoagroganadero.com.ar (observed)'
const CLIENTE = { 'user-agent': 'test-client/1.0', 'mcp-protocol-version': '2025-06-18' }
// Misma regla que route.ts (esObservado): lo marca el scraper o viene del MAG.
const esObservada = (c: Cat) => c.observado === true || c.source === MAG_OBSERVADO
const cats = (marketPrices as { categories: Record<string, Cat> }).categories
const derivadas = Object.keys(cats).filter((k) => !esObservada(cats[k]))
const observadas = Object.keys(cats).filter((k) => esObservada(cats[k]))
const deOtraFuente = observadas.filter((k) => cats[k].source !== MAG_OBSERVADO)

describe('livestock_prices con el dato del día: coherencia con la regla observado/estimado', () => {
  beforeEach(() => vi.resetModules())

  it('hay categorías observadas y el ternero (que el MAG no opera) nunca figura como dato del MAG', () => {
    expect(observadas.length).toBeGreaterThan(0)
    expect(cats.terneros?.source).not.toBe(MAG_OBSERVADO)
  })

  it('derivada → ESTIMADO en el texto y estimado:true; observada → sin aviso; otra fuente → la nombra', async () => {
    const r = await llamar('livestock_prices', {}, CLIENTE)
    const texto = r.content[0].text
    for (const k of derivadas) {
      expect(texto).toMatch(new RegExp(`^${k}: .*· ESTIMADO: INMAG × [0-9,]+ \\(el MAG no opera ${k}`, 'm'))
      expect(r.structuredContent?.prices[k].estimado).toBe(true)
      expect(r.structuredContent?.prices[k].head).toBeNull()
    }
    for (const k of observadas) {
      expect(texto).not.toMatch(new RegExp(`^${k}: .*ESTIMADO`, 'm'))
      expect(r.structuredContent?.prices[k].estimado).toBe(false)
      expect(r.structuredContent?.prices[k].metodo).toBeNull()
    }
    for (const k of deOtraFuente) expect(texto).toMatch(new RegExp(`^${k}: .*· fuente: `, 'm'))
  })

  it('la referencia temporal es la última rueda observada del MAG, no el campo fósil sioWeek', async () => {
    const r = await llamar('livestock_prices', {}, CLIENTE)
    const fecha = Object.values(cats as Record<string, Cat & { observedDate?: string }>).find(
      (c) => c.source === MAG_OBSERVADO && c.observedDate,
    )?.observedDate
    expect(fecha).toBeTruthy()
    expect(r.content[0].text).toContain(`(última rueda: ${fecha})`)
    expect(r.content[0].text).not.toContain('Sem 9')
  })

  it('filtrando una categoría del MAG no aparece el aviso', async () => {
    const delMag = observadas.find((k) => cats[k].source === MAG_OBSERVADO)!
    const r = await llamar('livestock_prices', { categoria: delMag }, CLIENTE)
    expect(r.content[0].text).not.toContain('ESTIMADO')
  })

  it('la integración anónima (sin UA ni key, por alias) recibe la misma marca en el texto', async () => {
    const r = await llamar('get_precios_hacienda', {}, {})
    const texto = r.content.map((c) => c.text).join('\n')
    for (const k of derivadas) expect(texto).toMatch(new RegExp(`^${k}: .*· ESTIMADO: INMAG × `, 'm'))
    for (const k of observadas) expect(texto).not.toMatch(new RegExp(`^${k}: .*ESTIMADO`, 'm'))
    expect(r.structuredContent).toBeUndefined() // sigue sin structuredContent (no negoció 2025-06-18)
  })
})

describe('livestock_prices con un ternero derivado (dato fijo): la rama ESTIMADO', () => {
  beforeEach(() => {
    vi.resetModules()
    const base = marketPrices as { categories: Record<string, Record<string, unknown>> }
    vi.doMock('@/lib/data/market-prices.json', () => ({
      default: {
        ...base,
        categories: {
          ...base.categories,
          terneros: { ...base.categories.terneros, source: 'MAG (derived from INMAG)', observado: undefined, observedDate: undefined },
        },
      },
    }))
  })

  it('el ternero sale ESTIMADO con el ratio, sin cabezas, también para la integración anónima', async () => {
    const r = await llamar('livestock_prices', {}, CLIENTE)
    expect(r.content[0].text).toMatch(/^terneros: .*· ESTIMADO: INMAG × [0-9,]+ \(el MAG no opera terneros/m)
    expect(r.structuredContent?.prices.terneros.estimado).toBe(true)
    expect(r.structuredContent?.prices.terneros.head).toBeNull()
    const anon = await llamar('get_precios_hacienda', {}, {})
    expect(anon.content.map((c) => c.text).join('\n')).toMatch(/^terneros: .*· ESTIMADO: INMAG × /m)
  })
})
