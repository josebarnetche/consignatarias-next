// Lotes vendidos de deCampoaCampo (29-12-2026): un lote activo que no aparece en la
// vidriera se vuelve a abrir y, si la ficha dice SoldOut, deja de mostrarse.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { disponibilidad, scrapeLotesDcac } from './dcac-lotes.mjs'

const ficha = (sku, availability) =>
  `<html><script type="application/ld+json">${JSON.stringify({
    '@type': 'Product', name: `70 Novillitos 340kg invernada`, sku, offers: { '@type': 'Offer', availability },
  })}</script></html>`

const hace = (dias) => new Date(Date.now() - dias * 86_400_000).toISOString().slice(0, 10)
const base = 'https://www.decampoacampo.com/__dcac/'

describe('disponibilidad', () => {
  it('lee SoldOut e InStock del JSON-LD', () => {
    expect(disponibilidad({ offers: { availability: 'https://schema.org/SoldOut' } })).toBe('vendido')
    expect(disponibilidad({ offers: [{ availability: 'https://schema.org/InStock' }] })).toBe('en_venta')
    expect(disponibilidad({})).toBe(null)
    expect(disponibilidad(null)).toBe(null)
  })
})

describe('scrapeLotesDcac con lotes que ya no aparecen', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('el vendido sale de activos y el que sigue en venta queda', async () => {
    const paginas = {
      [`${base}70-vendido-1`]: ficha('1', 'https://schema.org/SoldOut'),
      [`${base}70-envivo-2`]: ficha('2', 'https://schema.org/InStock'),
    }
    vi.stubGlobal('fetch', vi.fn(async (url) => {
      const html = paginas[url] ?? '<html>sin lotes</html>'
      return { ok: true, text: async () => html }
    }))
    const previo = [
      { sku: '1', url: `${base}70-vendido-1`, ultima_vez: hace(5), activo: true },
      { sku: '2', url: `${base}70-envivo-2`, ultima_vez: hace(30), activo: true },
      { sku: '3', url: `${base}70-caido-3`, ultima_vez: hace(30), activo: true },
    ]
    const r = await scrapeLotesDcac(previo, { pausaMs: 0 })
    const por = Object.fromEntries(r.map((l) => [l.sku, l]))
    expect(por['1'].activo).toBe(false)
    expect(por['1'].vendido_visto).toBeTruthy()
    expect(por['2'].activo).toBe(true) // confirmado en venta, aunque no lo vimos en 30 días
    expect(por['3'].activo).toBe(false) // sin dato y viejo: regla de 21 días, como antes
  })
})
