import { Metadata } from 'next'
import Link from 'next/link'
import MercadoClient from './MercadoClient'
import VrBandas from '@/components/VrBandas'
import { SectionBreadcrumbSchema, FAQPageSchema, SpeakableSchema } from '@/components/seo/JsonLd'
import { FaqList } from '@/components/seo/FaqList'
import { LongTermChart } from '@/components/market/LongTermChart'
import LoginGate from '@/components/LoginGate'
import { SeasonalPattern } from '@/components/market/SeasonalPattern'
import { CategoryComparison } from '@/components/market/CategoryComparison'
import { YearOverYearBlock } from '@/components/market/YearOverYearBlock'
import { SeasonalityHeatmap } from '@/components/market/SeasonalityHeatmap'
import { ElCorredorCTA } from '@/components/ElCorredorCTA'
import { ChicagoReference } from '@/components/market/ChicagoReference'
import marketPrices from '@/lib/data/market-prices.json'
import { terneroDato, terneroCalificador, terneroFuenteFrase } from '@/lib/ternero'
import { INMAG_DATE } from '@/lib/inmag'
import { OfrecerInforme } from '@/components/productos/OfrecerInforme'
import PuenteHacienda from '@/components/PuenteHacienda'

export const revalidate = 86400 // daily rebuild via Vercel

// Build-time interpolated current prices for SERP snippet
const inmagPrice = Math.round(marketPrices.inmag.current)
const novillo = Math.round(marketPrices.categories.novillos.current)
const T = terneroDato()
const ternero = T.precio
const vaquillona = Math.round(marketPrices.categories.vaquillonas.current)
const vaca = Math.round(marketPrices.categories.vacas.current)
const inmagChange = marketPrices.inmag.change
const inmagChangeStr = `${inmagChange >= 0 ? '+' : ''}${inmagChange}%`
const lastUpdate = marketPrices.lastUpdate
const fmt = (n: number) => n.toLocaleString('es-AR')

// FAQ items — questions copy the exact strings users type into Google
const MERCADO_FAQ = [
  {
    question: '¿Cuánto está el kilo vivo de novillo hoy?',
    answer: `Hoy el kilo vivo de novillo cotiza a $${fmt(novillo)} en el Mercado Agroganadero (INMAG ${inmagChangeStr} semanal). Vaquillona $${fmt(vaquillona)}, vaca $${fmt(vaca)}. Actualizado el ${lastUpdate}.`,
  },
  {
    question: '¿Cuál es el precio del kilo vivo de novillo en Argentina?',
    answer: `El precio del kilo vivo de novillo en Argentina es de $${fmt(novillo)} según el INMAG del ${INMAG_DATE}, con variación semanal de ${inmagChangeStr}. Es la referencia diaria del Mercado Agroganadero de Buenos Aires.`,
  },
  {
    question: '¿Cuánto sale un ternero vivo en Argentina 2026?',
    answer: T.observado
      ? `El Mercado Agroganadero no opera terneros. El último dato, ${terneroFuenteFrase(T)}, es $${fmt(ternero)} por kilo vivo: un ternero de 180 kg rondaría los $${fmt(ternero * 180)}. El precio de cada lote lo marcan los remates de invernada.`
      : `No hay un precio observado del ternero en el Mercado Agroganadero, porque ahí no se operan terneros. Nuestra estimación es $${fmt(ternero)} por kilo vivo (${T.metodo}, ${lastUpdate}): un ternero de 180 kg rondaría los $${fmt(ternero * 180)}. El precio real lo marcan los remates de invernada.`,
  },
  {
    question: '¿Qué es el índice INMAG?',
    answer: 'El Índice Novillo del Mercado Agroganadero (INMAG) es el precio promedio del novillo en el Mercado Agroganadero de Buenos Aires, expresado en pesos por kilo vivo. Es la referencia principal para compradores y vendedores de hacienda en Argentina.',
  },
  {
    question: '¿Cada cuánto se actualiza el precio del ganado?',
    answer: 'Los precios se actualizan automáticamente cada día hábil. El INMAG se publica diariamente por el Mercado Agroganadero y los precios por categoría reflejan las operaciones del día anterior.',
  },
  {
    question: '¿Cuál es la diferencia entre precio de novillo y novillito?',
    answer: 'El novillo es un macho castrado de más de 300kg, mientras que el novillito pesa entre 250-300kg. Generalmente el novillito tiene un precio por kilo ligeramente superior debido a su carne más tierna y mayor demanda para cortes premium.',
  },
]

export const metadata: Metadata = {
  // Hub del mercado. "Precio del novillo hoy" lo responde /precios/novillos (la
  // canónica por categoría) y "INMAG hoy" /mercado/inmag: este title es de hub para
  // no competir con ninguna de las dos.
  title: {
    absolute: `Mercado ganadero hoy: INMAG $${fmt(inmagPrice)}/kg, categorías y dólar`,
  },
  description: `Mercado Agroganadero (${INMAG_DATE}): novillo $${fmt(novillo)}/kg, vaquillona $${fmt(vaquillona)} y vaca $${fmt(vaca)} kilo vivo. INMAG $${fmt(inmagPrice)} (${inmagChangeStr}), maíz y dólar.`,
  keywords: [
    'precio kilo vivo novillo',
    'cuanto esta el kilo vivo de novillo',
    'precio del kilo vivo de novillo',
    'kilo de novillo',
    'kilo vivo de novillo',
    'kg novillo',
    'precio ganado argentina',
    'INMAG precio',
    'precio novillo',
    'precio ternero',
    'precio vaquillona',
    'hacienda en pie',
    'mercado ganadero',
    'cotizacion hacienda',
  ],
  openGraph: {
    title: `Mercado ganadero hoy: INMAG $${fmt(inmagPrice)}/kg, categorías y dólar`,
    description: `Novillo $${fmt(novillo)}/kg · Vaquillona $${fmt(vaquillona)} · Vaca $${fmt(vaca)} kilo vivo. INMAG $${fmt(inmagPrice)} (${inmagChangeStr}, ${INMAG_DATE}), maíz y dólar.`,
    url: 'https://www.consignatarias.com.ar/mercado',
    type: 'website',
    images: [{ url: '/og-mercado.png', width: 1200, height: 630 }],
  },
  alternates: {
    canonical: 'https://www.consignatarias.com.ar/mercado',
  },
}

export default function MercadoPage() {
  return (
    <>
      <SectionBreadcrumbSchema section="mercado" sectionName="Mercado" />
      <FAQPageSchema items={MERCADO_FAQ} />
      {/* Speakable solo al h1: la página no tiene bloque .speakable-content. */}
      <SpeakableSchema
        url="https://www.consignatarias.com.ar/mercado"
        headline="Precios del mercado ganadero argentino hoy: novillo, categorías y dólar"
        cssSelectors={['h1']}
      />
      <section className="px-4 pt-4 pb-2 text-zinc-400 text-sm leading-relaxed max-w-3xl">
        <h1 className="text-zinc-100 text-xl font-medium mb-2">Precios del mercado ganadero hoy: INMAG, categorías y dólar</h1>
        <p className="mb-2">
          El Índice Novillo del Mercado Agroganadero (INMAG) es el precio promedio del novillo en el
          Mercado Agroganadero de Buenos Aires, expresado en pesos por kilo vivo. Es la referencia
          principal del mercado de hacienda argentino y se publica diariamente por el Mercado
          Agroganadero (mercadoagroganadero.com.ar).
        </p>
        <p className="mb-2">
          Los precios por categoría (novillos, novillitos, vaquillonas, vacas, toros) son{' '}
          <strong>precios observados</strong> del Mercado Agroganadero. El ternero no: el Mercado
          Agroganadero no lo opera; el valor que mostramos es {terneroFuenteFrase(T)}.
          Para ver a cuánto se vendió de verdad cada categoría, por peso, mirá el{' '}
          <Link href="/vr" className="text-accent hover:underline">precio por categoría y peso</Link>.
          El maíz FOB (USD/tn) se obtiene del Ministerio de Agricultura (MAGYP) y las
          cotizaciones del dólar blue y oficial de dolarapi.com. Como referencia
          internacional sumamos los futuros de hacienda de Chicago (CME) — novillo
          gordo (Live Cattle) e invernada (Feeder Cattle) — convertidos a USD/kg vivo.
        </p>
        <p>
          Todos los datos se actualizan automáticamente cada día hábil.
        </p>
        {/* Cada búsqueda a su página. GSC 19-09 → 16-10-2026: este hub recibía "inmag" (198 impr,
            pos 9,7), "precio ternero hoy" (156, pos 9,2), "kg de novillo hoy" (97) y "precio del
            novillo hoy" (75) con CERO clics — búsquedas que tienen su página propia. Enlaces
            server-side con el anchor exacto y el número del día (sale de market-prices.json, el
            mismo dato de la description), para que Google mande cada una a donde se responde. */}
        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-data" aria-label="Precio del día por categoría">
          <li>
            <Link href="/precios/novillos" className="text-accent hover:underline">Precio del novillo hoy</Link>{' '}
            <span className="text-zinc-500 tabular-nums">${fmt(novillo)}/kg</span>
          </li>
          <li>
            <Link href="/precios/vacas" className="text-accent hover:underline">Precio de la vaca hoy</Link>{' '}
            <span className="text-zinc-500 tabular-nums">${fmt(vaca)}/kg</span>
          </li>
          <li>
            <Link href="/precios/vaquillonas" className="text-accent hover:underline">Precio de la vaquillona hoy</Link>{' '}
            <span className="text-zinc-500 tabular-nums">${fmt(vaquillona)}/kg</span>
          </li>
          <li>
            <Link href="/precios/terneros" className="text-accent hover:underline">Precio del ternero hoy</Link>{' '}
            <span className="text-zinc-500">{terneroCalificador(T)}</span>
          </li>
          <li>
            <Link href="/mercado/inmag" className="text-accent hover:underline">INMAG hoy</Link>
          </li>
          <li>
            <Link href="/mercado/arrendamiento" className="text-accent hover:underline">Índice novillo arrendamiento</Link>
          </li>
        </ul>
      </section>
      <MercadoClient />

      {/* VR — la banda observada. Va antes de la referencia internacional: es dato propio. */}
      <VrBandas />

      {/* Referencia internacional — futuros de hacienda de Chicago (CME) en USD/kg */}
      <div className="px-4 pt-3 pb-1 max-w-6xl mx-auto">
        <ChicagoReference />
        <div className="mt-2 text-right">
          <Link
            href="/mercado/internacional"
            className="text-xxs font-terminal uppercase tracking-wider text-accent hover:text-accent-bright transition-colors"
          >
            Ver referencia internacional + comparación con el novillo local →
          </Link>
        </div>
      </div>

      {/* Exportación: a dónde va la carne, cupos y plantas habilitadas */}
      <div className="px-4 pt-2 pb-1 max-w-6xl mx-auto">
        <Link
          href="/mercado/comercio-exterior"
          className="block border border-terminal-border bg-terminal-panel/60 px-panel py-3 hover:border-accent transition-colors"
        >
          <span className="text-xxs font-terminal uppercase tracking-wider text-zinc-500">
            Comercio exterior →
          </span>
          <p className="text-zinc-300 text-data mt-1">
            A qué países va la carne argentina, cómo viene el cupo de China y qué plantas habilitadas tenés cerca.
          </p>
        </Link>
      </div>

      {/* La mesa: demanda y oferta abiertas, agregadas y anónimas. Dato que solo tenemos nosotros. */}
      <div className="px-4 pt-2 pb-1 max-w-6xl mx-auto">
        <Link
          href="/mercado/demanda"
          className="block border border-terminal-border bg-terminal-panel/60 px-panel py-3 hover:border-accent transition-colors"
        >
          <span className="text-xxs font-terminal uppercase tracking-wider text-zinc-500">
            Demanda de hacienda y campos hoy →
          </span>
          <p className="text-zinc-300 text-data mt-1">
            Cuántos compran, cuántos venden y cuántos buscan campo en la mesa, por categoría y región. Agregado y anónimo.
          </p>
        </Link>
      </div>

      {/* Precios hub teaser — internal link target for /precios SEO */}
      <div className="px-4 pt-2 pb-1 max-w-6xl mx-auto">
        <Link
          href="/precios"
          className="block border border-terminal-border bg-terminal-panel/60 px-panel py-3 hover:border-accent transition-colors"
        >
          <span className="text-xxs font-terminal uppercase tracking-wider text-zinc-500">
            Ver precios por categoría →
          </span>
          <p className="text-zinc-300 text-data mt-1">
            Novillo, novillito, vaquillona, vaca y toro — kilo vivo desde el MAG, actualizado a diario — y ternero.
          </p>
        </Link>
      </div>

      {/* Puente a vender / comprar / lotes (ver PuenteHacienda). */}
      <div className="px-4 max-w-6xl mx-auto">
        <PuenteHacienda />
      </div>

      {/* El Corredor — lead magnet with inline email capture (high-traffic hub) */}
      <div className="px-4 pt-3 pb-2 max-w-6xl mx-auto">
        <ElCorredorCTA variant="card" context="mercado" />
      </div>

      {/* El parte semanal, inmediatamente después de El Corredor: es el escalón siguiente
          de la misma escalera —mensual gratis, semanal pago— y el copy lo dice en vez de
          disimularlo. Estuvo al final de la página, debajo de tres gráficos y de un
          LoginGate: nadie llegaba. La posición manda más que el copy. */}
      <div className="px-4 pt-2 pb-2 max-w-6xl mx-auto">
        <OfrecerInforme
          producto="parte-semanal-mercado"
          desde="/mercado"
          titulo="¿Necesitás la semana, no el mes?"
          loQueAgrega={[
            'El Corredor es el cierre mensual y es gratis. Esto es lo mismo, cada lunes.',
            'Qué se movió y por qué, sin que tengas que entrar a mirar.',
            'Las categorías que se apartaron de su promedio — donde suele estar la oportunidad.',
          ]}
          gratisAca="El precio del día, la serie, los gráficos y El Corredor mensual son gratis y van a seguir siéndolo."
        />
      </div>

      {/* Year-over-year + USD landing teaser */}
      <div className="px-4 pt-2 pb-4 max-w-6xl mx-auto">
        <YearOverYearBlock />
        <div className="mt-3 text-center">
          <Link
            href="/mercado/novillo-historico#inmag-dolares"
            className="inline-block px-4 py-2 text-xxs font-terminal uppercase tracking-wider border transition-colors"
            style={{
              borderColor: 'rgba(56, 189, 248, 0.4)',
              color: '#38bdf8',
            }}
          >
            Ver INMAG en dólares blue (10 años) →
          </Link>
        </div>
      </div>

      {/* Herramientas gratis: estacionalidad + calculadora CTA */}
      <div className="px-4 py-4 max-w-6xl mx-auto space-y-4">
        <SeasonalityHeatmap />
        <div
          className="terminal-panel"
          style={{
            borderColor: 'rgba(56, 189, 248, 0.3)',
            background: 'linear-gradient(180deg, rgba(56,189,248,0.04), transparent)',
          }}
        >
          <div className="terminal-panel-header" style={{ color: '#38bdf8' }}>
            Calculadora ¿Vendo ahora?
          </div>
          <div className="px-panel py-5 flex flex-col md:flex-row md:items-center gap-4">
            <p className="text-zinc-300 text-data flex-1">
              Ingresá tu categoría y peso vivo. Te devolvemos valor por cabeza
              en ARS + USD, percentil últimos 30 y 365 días, y lectura
              estadística del momento de venta.
            </p>
            <Link
              href="/mercado/vender-ahora"
              className="terminal-btn whitespace-nowrap"
              style={{ borderColor: 'rgba(56, 189, 248, 0.6)', color: '#38bdf8' }}
            >
              Abrir calculadora →
            </Link>
          </div>
        </div>
      </div>

      {/* Long-term historical data */}
      <div className="px-4 py-4 max-w-6xl mx-auto space-y-6">
        <LoginGate feature="La serie histórica del novillo" minHeight={320}>
        <LongTermChart />
        </LoginGate>
        <CategoryComparison />
        <SeasonalPattern />
        {/* Las mismas preguntas del FAQPageSchema, visibles. */}
        <FaqList items={MERCADO_FAQ} />
      </div>
    </>
  )
}
