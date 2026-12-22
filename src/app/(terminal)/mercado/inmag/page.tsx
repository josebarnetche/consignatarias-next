import { jsonLd } from '@/lib/seo/json-ld'
import { ImagenTema } from '@/components/ui/ImagenTema'
import { PromoGuiaBanner } from '@/components/PromoGuiaBanner'
import { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import marketData from '@/lib/data/market-prices.json'
import { FAQPageSchema, SpeakableSchema } from '@/components/seo/JsonLd'
import Breadcrumb from '@/components/ui/Breadcrumb'
import Compartir from '@/components/Compartir'
import { CitaBlock } from '@/components/seo/CitaBlock'
import { InteractivePriceChart } from '@/components/charts/InteractivePriceChart'
import ProUpgradePrompt from '@/components/ProUpgradePrompt'
import VentaLeadCapture from '@/components/leads/VentaLeadCapture'
import { ElCorredorCTA } from '@/components/ElCorredorCTA'
import CierreMensualSubscribe from '@/components/CierreMensualSubscribe'
import SellZoneAlertSignup from '@/components/SellZoneAlertSignup'
import SellZoneBadge from '@/components/SellZoneBadge'
import { InmagDecadaCompleta } from '@/components/market/InmagDecadaCompleta'
import { MarketHero, type MarketHeroStat } from '@/components/market'
import { Delta, DataTable, PriceCell, type DataColumn } from '@/components/ui'
import { signedTone, SEMANTIC_HEX } from '@/lib/ui/tokens'
import SinceLastVisit from '@/components/landing/SinceLastVisit'
import FreshnessStamp from '@/components/landing/FreshnessStamp'
import { fechaDatoCorta } from '@/lib/fecha-dato'
import rematesData from '@/lib/data/remates.json'
import { MemolaBridge } from '@/components/MemolaBridge'

const inmag = marketData.inmag
const series = inmag.series as Array<{ date: string; value: number; volume?: number }>

// Snapshot server para "Desde tu última visita" (mismo patrón que /overview).
const TODAY = new Date().toISOString().slice(0, 10)
const inmagSnapshotDate = series[series.length - 1]?.date ?? marketData.lastUpdate
// Fecha del último dato de la serie (no marketData.lastUpdate, que es la fecha UTC
// de la corrida del scraper y puede ser posterior al dato).
const inmagDatoFecha = fechaDatoCorta(inmagSnapshotDate, true) ?? inmagSnapshotDate
// '4/12' para metadata y FAQ (corto); la variación, una sola vez y en formato es-AR: «+1,7 %».
const inmagDatoDia = fechaDatoCorta(inmagSnapshotDate) ?? inmagSnapshotDate
// En el H1 el «%» va con espacio duro para que no quede solo en otra línea en el celular.
const INMAG_VAR = `${inmag.change >= 0 ? '+' : ''}${inmag.change.toFixed(1).replace('.', ',')} %`
const rematesUpcomingSnapshot = rematesData
  .filter((r) => r.date >= TODAY && r.status === 'scheduled')
  .map((r) => ({ date: r.date }))

export const metadata: Metadata = {
  // Self-answering title for the insignia query "inmag (hoy)": exact match + live price
  // + variation arrow up front. Shorter than the old descriptor-heavy title that truncated
  // at ~95 chars. The "Índice Novillo Mercado Agroganadero" descriptor moves to the
  // description (still cited) so the title is a clean answer. v1.40 CTR pass.
  // Oct-2026: los clics de "inmag" cayeron 96 % entre junio y septiembre. Parte de la
  // causa probable era interna: /overview se titulaba "…Hoy: INMAG $X" y el logo de todo
  // el terminal le pasaba autoridad (ya corregido). Acá: title absoluto y con el nombre
  // completo del índice, que es como lo busca el que no conoce la sigla.
  title: {
    absolute: `INMAG hoy: $${inmag.current.toLocaleString('es-AR')}/kg vivo (${INMAG_VAR}) · Índice Novillo`,
  },
  // Dic-2026 (corrida 420): la consulta corta «inmag» se reparte entre /mercado/inmag, /mercado e
  // /indices (pos. 7-9, 0 clics en 28 d). La description contesta las dos intenciones —qué es y
  // cuánto vale, con la fecha del dato— y la variación va en formato es-AR, igual que el title.
  description: `INMAG hoy: $${inmag.current.toLocaleString('es-AR')}/kg vivo (${INMAG_VAR}), dato del ${inmagDatoDia}. Qué es el Índice Novillo del Mercado Agroganadero, cómo se calcula y la serie desde 2015.`,
  keywords: [
    'INMAG', 'inmag precio', 'inmag hoy', 'inmag actual',
    'índice novillo', 'indice novillo', 'indice mercado agroganadero',
    'mercado agroganadero', 'cotización novillo', 'cotizacion novillo',
    'precio novillo argentina', 'precio kilo vivo novillo',
    'inmag mercado agroganadero', 'inmag canuelas', 'inmag cañuelas',
  ],
  openGraph: {
    title: `INMAG Hoy: $${inmag.current.toLocaleString('es-AR')}/kg vivo · Índice Novillo Argentina`,
    description: `Índice Novillo del Mercado Agroganadero (INMAG): $${inmag.current.toLocaleString('es-AR')}/kg vivo, ${INMAG_VAR} contra la rueda anterior (dato del ${inmagDatoDia}). Referencia diaria del mercado de hacienda argentino.`,
    url: 'https://www.consignatarias.com.ar/mercado/inmag',
    type: 'website',
  },
  alternates: { canonical: 'https://www.consignatarias.com.ar/mercado/inmag' },
}

// FAQ items targeting the "people also ask" variants that surround the INMAG
// query. Each Q is exactly how a productor / asesor would type it on Google.
const INMAG_FAQS = [
  {
    question: '¿Qué es el INMAG?',
    answer: 'El INMAG (Índice Novillo Mercado Agroganadero) es el indicador diario que refleja el precio promedio ponderado del novillo en el Mercado Agroganadero de Cañuelas (ex Liniers). Se publica cada día hábil al cierre de operaciones y se usa como referencia de precio para compras, ventas y contratos de arrendamiento rural en toda la cadena ganadera argentina.',
  },
  {
    question: '¿Cuánto vale el INMAG hoy?',
    answer: `Al último cierre, el INMAG es de $${inmag.current.toLocaleString('es-AR')} por kilo vivo, con una variación de ${INMAG_VAR} respecto de la rueda anterior (dato del ${inmagDatoDia}). El valor actualiza diariamente con el cierre del Mercado Agroganadero.`,
  },
  {
    question: '¿Cómo se calcula el INMAG?',
    answer: 'El INMAG es un promedio ponderado por volumen del precio del novillo tipo exportación operado en el Mercado Agroganadero. Pondera todos los lotes negociados en el día por cantidad de cabezas y por kilos vivos vendidos. El cálculo lo publica directamente el Mercado Agroganadero al cierre de cada jornada de remates.',
  },
  {
    question: '¿Dónde sale el INMAG?',
    answer: 'El INMAG lo publica el Mercado Agroganadero de Cañuelas (mercadoagroganadero.com.ar) al cierre de cada día hábil. En esta página replicamos el valor del día, el histórico desde 2015, y la metodología, todo actualizado automáticamente cada tarde.',
  },
  {
    question: '¿Cuándo se actualiza el INMAG?',
    answer: 'Cada día hábil entre las 17 y las 19 horas (ART), después del cierre de operaciones del Mercado Agroganadero. Los fines de semana y feriados no hay valor nuevo: el INMAG opera con calendario hábil del mercado.',
  },
  {
    question: '¿Para qué sirve el INMAG?',
    answer: 'Productores, consignatarios, frigoríficos y traders usan el INMAG para fijar precios de compra-venta de hacienda, para revisar contratos de arrendamiento rural (que suelen indexarse al INMAG en kilos de novillo), y como anchor del valor de los rodeos. Es la referencia más usada del mercado bovino argentino.',
  },
  {
    question: '¿Qué diferencia hay entre INMAG y Cañuelas / Liniers?',
    answer: 'El Mercado Agroganadero (MAG) opera desde 2018 en Cañuelas, y reemplazó al histórico Mercado de Liniers que operó hasta 2018 en CABA. El INMAG es el mismo indicador metodológico — primero de Liniers, hoy de Cañuelas. Cuando alguien dice "precio Liniers" en el campo, suele referirse al INMAG actual.',
  },
]

// (Sin QAPage: es para foros con respuestas de usuarios, y acá iba armado a mano con
// upvoteCount/answerCount fijos. "¿Qué es el INMAG?" y "¿Cuánto vale hoy?" ya están
// en INMAG_FAQS — FAQPage + lista visible.)

// JSON-LD Schema
function InmagSchema() {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Dataset',
    '@id': 'https://www.consignatarias.com.ar/mercado/inmag#inmag-dataset',
    name: 'INMAG — Índice Novillo del Mercado Agroganadero',
    alternateName: 'INMAG',
    description: 'Índice de precios del novillo en el Mercado Agroganadero de Cañuelas, Argentina.',
    url: 'https://www.consignatarias.com.ar/mercado/inmag',
    keywords: ['INMAG', 'índice novillo', 'precio ganado', 'mercado ganadero'],
    // Serie ajena: la crea el MAG (se cita, no se licencia — ver /licencia-datos).
    creator: { '@type': 'Organization', name: 'Mercado Agroganadero de Cañuelas', url: 'https://www.mercadoagroganadero.com.ar' },
    sourceOrganization: { '@type': 'Organization', name: 'Mercado Agroganadero de Cañuelas', url: 'https://www.mercadoagroganadero.com.ar' },
    isBasedOn: 'https://www.mercadoagroganadero.com.ar',
    publisher: { '@id': 'https://www.consignatarias.com.ar/#org' },
    temporalCoverage: `${series[0]?.date}/${series[series.length - 1]?.date}`,
    // Freshness + structured current value → AI/Google cite it as a live reference price.
    dateModified: series[series.length - 1]?.date,
    measurementTechnique: 'https://www.consignatarias.com.ar/metodologia',
    variableMeasured: {
      '@type': 'PropertyValue',
      name: 'INMAG — precio del novillo',
      value: inmag.current,
      unitText: 'ARS/kg vivo',
    },
    distribution: [
      {
        '@type': 'DataDownload',
        encodingFormat: 'application/json',
        contentUrl: 'https://www.consignatarias.com.ar/api/market/history',
      },
      {
        '@type': 'DataDownload',
        name: 'Snapshot diario público',
        encodingFormat: 'application/json',
        contentUrl: 'https://www.consignatarias.com.ar/precios.json',
      },
    ],
    isAccessibleForFree: true,
    spatialCoverage: { '@type': 'Place', name: 'Argentina' },
    // La cita, ya redactada. Es lo que faltaba: el Dataset describía la serie pero
    // no le daba al que la usa la línea para atribuirla, y entonces cada uno la
    // escribe como quiere — o no la escribe, que es lo que viene pasando con el
    // INMAG en los medios.
    citation: `INMAG (Índice Novillo del Mercado Agroganadero), serie diaria vía consignatarias.com.ar, ${series[series.length - 1]?.date}. https://www.consignatarias.com.ar/mercado/inmag`,
    creditText: 'Mercado Agroganadero de Cañuelas, vía consignatarias.com.ar',
    // El índice es del MAG y no es nuestro para licenciarlo; lo nuestro es el
    // empalme desde 2015 y la normalización a dólares. Las condiciones de ese
    // trabajo propio viven en /licencia-datos.
    usageInfo: 'https://www.consignatarias.com.ar/licencia-datos',
  }
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(schema) }} />
}

// DefinedTerm — entity-level "¿qué es el INMAG?" definition. More precise than
// Dataset for the head term "inmag" / "que es el inmag" and feeds the featured
// snippet (position 0) even when the organic listing sits at pos ~7.
function InmagDefinedTermSchema() {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'DefinedTerm',
    '@id': 'https://www.consignatarias.com.ar/glosario#inmag',
    name: 'INMAG',
    alternateName: 'Índice Novillo Mercado Agroganadero',
    description:
      'El INMAG (Índice Novillo Mercado Agroganadero) es el precio promedio ponderado por volumen del novillo en el Mercado Agroganadero de Cañuelas (ex Liniers), expresado en pesos por kilo vivo y publicado al cierre de cada día hábil. Es la referencia de precio más usada del mercado ganadero argentino.',
    inDefinedTermSet: 'https://www.consignatarias.com.ar/glosario#set',
    url: 'https://www.consignatarias.com.ar/mercado/inmag',
  }
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(schema) }} />
}

function fmt(n: number): string {
  return n.toLocaleString('es-AR', { maximumFractionDigits: 0 })
}

function formatDate(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleDateString('es-AR', { day: '2-digit', month: 'short', year: 'numeric' })
}

export default function InmagPage() {
  const recentSeries = series.slice(-30)
  const minVal = Math.min(...recentSeries.map(s => s.value))
  const maxVal = Math.max(...recentSeries.map(s => s.value))
  const avgVal = recentSeries.reduce((a, b) => a + b.value, 0) / recentSeries.length
  
  // Calculate 30d change
  const change30d = ((recentSeries[recentSeries.length - 1]?.value - recentSeries[0]?.value) / recentSeries[0]?.value * 100)

  // Histórico (últimos 30 días hábiles, más reciente primero) con variación día a día.
  const historyRows: Array<{ date: string; value: number; volume?: number; change: number | null }> =
    recentSeries
      .slice()
      .reverse()
      .slice(0, 30)
      .map((point, i, arr) => {
        const prev = arr[i + 1]?.value
        return {
          date: point.date,
          value: point.value,
          volume: point.volume,
          change: prev ? ((point.value - prev) / prev) * 100 : null,
        }
      })

  const heroStats: MarketHeroStat[] = [
    { label: 'Mínimo 30d', value: `$${fmt(minVal)}`, sub: 'Por kg vivo' },
    { label: 'Máximo 30d', value: `$${fmt(maxVal)}`, sub: 'Por kg vivo' },
    { label: 'Promedio 30d', value: `$${fmt(avgVal)}`, sub: 'Por kg vivo' },
    {
      label: 'Variación 30d',
      value: `${change30d >= 0 ? '+' : ''}${change30d.toFixed(1)}%`,
      sub: 'vs. hace 30 días',
      tone: signedTone(change30d),
    },
  ]

  const historyColumns: DataColumn<(typeof historyRows)[number]>[] = [
    {
      key: 'date',
      header: 'Fecha',
      cell: (r) => <span className="text-zinc-300">{formatDate(r.date)}</span>,
    },
    {
      key: 'value',
      header: 'Precio',
      numeric: true,
      cell: (r) => <PriceCell value={r.value} prefix="$" suffix="/kg" />,
    },
    {
      key: 'change',
      header: 'Variación',
      numeric: true,
      cell: (r) => <Delta change={r.change} format={(abs) => abs.toFixed(2)} />,
    },
    {
      key: 'volume',
      header: 'Volumen',
      numeric: true,
      hideBelowSm: true,
      cell: (r) =>
        r.volume ? (
          <span className="text-zinc-500 tabular-nums">{fmt(r.volume)} cab.</span>
        ) : (
          <span className="text-zinc-600">-</span>
        ),
    },
  ]

  return (
    <>
      <InmagSchema />
      <InmagDefinedTermSchema />
      <FAQPageSchema items={INMAG_FAQS} />
      <SpeakableSchema
        url="https://www.consignatarias.com.ar/mercado/inmag"
        headline="INMAG hoy — Índice Novillo del Mercado Agroganadero"
      />

      <SinceLastVisit
        snapshot={{
          inmagDate: inmagSnapshotDate,
          inmagValue: inmag.current,
          inmagChange: inmag.change,
          rematesUpcoming: rematesUpcomingSnapshot,
          lastUpdate: marketData.lastUpdate,
        }}
      />

      <div className="min-h-screen">
        {/* Hero Section — número-hero compartido con /mercado/arrendamiento (MarketHero),
            envuelto con el render de marca del INMAG en vivo (universo v2.0) */}
        <section className="relative overflow-hidden">
          <ImagenTema
            src="/marca/features/feat-inmag-vivo.jpg"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full object-cover object-[70%_center] opacity-40"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-zinc-950 via-zinc-950/80 to-zinc-950/25" aria-hidden="true" />
          <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-b from-transparent to-zinc-950" aria-hidden="true" />
          <div className="relative">
        <MarketHero
          accent="emerald"
          priceLabel="Precio Actual"
          priceValue={inmag.current}
          priceChange={inmag.change}
          prevValue={fmt(inmag.prev)}
          stats={heroStats}
        >
          <div>
            {/* Breadcrumb (unified — visual + JSON-LD desde un solo array) */}
            <Breadcrumb
              className="mb-8"
              items={[
                { name: 'Mercado', href: '/mercado' },
                { name: 'INMAG' },
              ]}
            />
            <div className="flex items-center gap-3 mb-3">
              <span className="px-2.5 py-1 bg-emerald-500/10 text-emerald-400 text-xs font-medium rounded-full border border-emerald-500/20">
                EN VIVO
              </span>
              <FreshnessStamp updatedAt={inmagSnapshotDate} dateLabel="Dato del" />
            </div>
            {/* Answer-first H1: opens with the exact term + the live value, so the
                insignia query "inmag" / "inmag hoy" is answered in the heading itself. */}
            <h1 className="text-4xl lg:text-5xl font-bold text-ink tracking-tight mb-3">
              <span className="block text-accent">
                INMAG hoy: ${fmt(inmag.current)}/kg vivo ({INMAG_VAR.replace(' %', '\u00A0%')})
              </span>
              Índice Novillo del Mercado Agroganadero
            </h1>
            {/* Definitional-navigational lede — first prose on the page, a self-contained
                snippet that fuses "qué es el inmag" (definición) con "inmag hoy" (valor). */}
            <p className="speakable-content text-zinc-400 max-w-xl text-lg">
              <strong className="text-zinc-200">INMAG</strong> es el Índice Novillo del Mercado
              Agroganadero de Cañuelas; hoy vale <strong className="text-zinc-200">${fmt(inmag.current)}</strong> por
              kilo vivo, con dato del {inmagDatoFecha}. Es el precio promedio ponderado del novillo
              (ex Liniers), publicado al cierre de cada día hábil, y la referencia de precio más usada del
              mercado ganadero argentino, con histórico desde 2015 y metodología abierta.
            </p>
            <MemolaBridge placement="inmag" variant="inline" className="mt-3 mb-3 max-w-xl" />
            <CitaBlock
              citation={`INMAG (Índice Novillo del Mercado Agroganadero), vía consignatarias.com.ar, ${inmagSnapshotDate} — $${inmag.current.toLocaleString('es-AR', { maximumFractionDigits: 2 })}/kg vivo`}
              sourceUrl="https://www.consignatarias.com.ar/mercado/inmag"
            />
            {/* El precio del día es lo que más se reenvía por WhatsApp: el botón
                arma el mensaje con el número y la fuente adentro, para que no
                circule el dato pelado como pasa con el INMAG en los medios. */}
            <Compartir
              titulo={`INMAG hoy: $${fmt(inmag.current)}/kg vivo`}
              path="/mercado/inmag"
              resumen={`Índice Novillo del Mercado Agroganadero, dato del ${inmagDatoFecha}.`}
              className="mb-6"
            />
          </div>
        </MarketHero>
          </div>
        </section>

        {/* Promo interna de la guía paga: debajo del número-hero, nunca encima.
            La persona vino por el dato — primero se lo damos. */}
        <div className="px-4 pt-4">
          <PromoGuiaBanner origen="inmag" />
        </div>


        {/* Alerta de ZONA DE VENTA — FASE 1, con motor real (cron sell-zone-alerts).
            Intención de "inmag hoy": quieren saber cuándo conviene vender. Esta es la
            página de mayor intención (dwell ~545s); le damos la captura sticky con
            promesa cumplible (un mail cuando el novillo entra en zona de venta). */}
        <section className="max-w-6xl mx-auto px-4 pt-4 pb-2">
          <SellZoneBadge categoriaLabel="novillo" className="inline-block" />
        </section>
        <section className="max-w-6xl mx-auto px-4 pt-2 pb-2">
          <SellZoneAlertSignup
            categoria="novillos"
            categoriaLabel="novillo"
            page="/mercado/inmag"
          />
        </section>

        {/* Cierre mensual — captura producer-facing */}
        <section className="max-w-6xl mx-auto px-4 pt-2 pb-6">
          <CierreMensualSubscribe
            accent="emerald"
            subtitle="El 1° de cada mes te llega el promedio del INMAG del mes que cerró — el cierre que usás de referencia. Gratis, un email por mes."
          />
        </section>

        {/* Chart Section */}
        <section className="max-w-6xl mx-auto px-4 py-12">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-ink">Evolución del Precio</h2>
            <Link 
              href="/api-docs" 
              className="text-sm text-zinc-500 hover:text-accent-bright transition-colors flex items-center gap-1"
            >
              <span>API</span>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
            </Link>
          </div>
          
          <Suspense fallback={<div className="h-[380px] bg-zinc-900/30 rounded-2xl animate-pulse" />}>
            <InteractivePriceChart
              data={recentSeries}
              height={380}
              accentColor={SEMANTIC_HEX.accent}
              showVolume={true}
            />
          </Suspense>
        </section>

        {/* Servicio comisionista de VENTA — el visitante acaba de ver el precio del
            novillo → momento pico para "vendé tu hacienda". La data va a producer_leads
            y nos avisa a nosotros (no se rutea a consignatarias). Captura categoría,
            cabezas y precio deseado (el spread vs. INMAG es el negocio). */}
        <section className="max-w-3xl mx-auto px-4 pb-12">
          <VentaLeadCapture source="inmag" />
        </section>

        {/* Variantes y comparativas del INMAG — internal-link panel
            Crucial: diversifies anchor text feeding the related pages so
            "INMAG en dólares", "INMAG arrendamiento" and "INMAG vs maíz"
            queries discover the right sibling.                              */}
        <section className="max-w-6xl mx-auto px-4 pb-12">
          <h2 className="text-xl font-semibold text-ink mb-4">Variantes del INMAG</h2>
          <div className="grid sm:grid-cols-3 gap-3">
            <Link
              href="/mercado/novillo-historico#inmag-dolares"
              className="block bg-zinc-900/40 border border-zinc-800 rounded-xl p-5 hover:border-sky-500/30 transition-colors group"
            >
              <div className="text-xs text-zinc-500 uppercase tracking-wider mb-1">INMAG en dólares</div>
              <div className="text-base font-medium text-ink group-hover:text-accent-bright transition-colors mb-1">
                INMAG / USD blue
              </div>
              <p className="text-sm text-zinc-500 leading-relaxed">
                El novillo deflactado por dólar paralelo. 10+ años de serie. Sirve para
                comparar poder de compra real del kilo vivo a través del tiempo.
              </p>
            </Link>
            <Link
              href="/mercado/arrendamiento"
              className="block bg-zinc-900/40 border border-zinc-800 rounded-xl p-5 hover:border-sky-500/30 transition-colors group"
            >
              <div className="text-xs text-zinc-500 uppercase tracking-wider mb-1">INMAG para arrendamiento</div>
              <div className="text-base font-medium text-ink group-hover:text-accent-bright transition-colors mb-1">
                Índice novillo arrendamiento
              </div>
              <p className="text-sm text-zinc-500 leading-relaxed">
                Cotización mensual del INMAG aplicada a contratos de arrendamiento rural,
                que típicamente se pactan en kilos de novillo.
              </p>
            </Link>
            <Link
              href="/mercado/spread"
              className="block bg-zinc-900/40 border border-zinc-800 rounded-xl p-5 hover:border-sky-500/30 transition-colors group"
            >
              <div className="text-xs text-zinc-500 uppercase tracking-wider mb-1">INMAG vs maíz FOB</div>
              <div className="text-base font-medium text-ink group-hover:text-accent-bright transition-colors mb-1">
                Spread maíz–novillo
              </div>
              <p className="text-sm text-zinc-500 leading-relaxed">
                Relación entre el precio del kilo vivo del novillo y el grano de maíz. Una
                de las palancas centrales de la decisión de retención vs venta.
              </p>
            </Link>
          </div>
        </section>

        {/* El Corredor — lead magnet del cierre mensual */}
        <section className="max-w-6xl mx-auto px-4 pb-12">
          <ElCorredorCTA variant="card" context="inmag" />
        </section>

        {/* PRO CTA */}
        <section className="max-w-6xl mx-auto px-4 pb-12">
          <ProUpgradePrompt
            benefit="Estás mirando el INMAG de hoy. Con PRO sabés cuánto te queda NETO a este precio y si está caro o barato vs. los últimos 365 días."
            context="inmag"
            variant="card"
          />
        </section>

        {/* Mi Ganado — surface the retention feature to price-lookers (P3) */}
        <section className="max-w-6xl mx-auto px-4 pb-12">
          <Link
            href="/mi-ganado"
            className="block bg-gradient-to-r from-sky-500/10 to-zinc-900/30 border border-sky-500/20 rounded-2xl p-6 hover:border-sky-500/40 transition-all group"
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-xs text-accent uppercase tracking-wider mb-1">Tu hacienda al INMAG</div>
                <h3 className="text-lg font-semibold text-ink mb-1 group-hover:text-accent-bright transition-colors">¿Cuánto vale tu rodeo hoy?</h3>
                <p className="text-sm text-zinc-400 max-w-xl">
                  Cargá tu hacienda una vez en <strong className="text-zinc-200">Mi Ganado</strong> y mirá su
                  valor actualizado a este mismo INMAG cada día — en pesos y en dólares. Gratis con tu cuenta.
                </p>
              </div>
              <svg className="w-5 h-5 text-accent shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
            </div>
          </Link>
        </section>

        {/* El novillo año por año — internal links to the historical year pages */}
        <section className="max-w-6xl mx-auto px-4 pb-12">
          <h2 className="text-xl font-semibold text-ink mb-4">El novillo año por año</h2>
          <p className="text-sm text-zinc-500 mb-4">
            ¿Cuánto valía el novillo cada año? Promedio del INMAG en pesos y en dólares, desde 2015.
          </p>
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: 2026 - 2015 + 1 }, (_, i) => 2015 + i).map((y) => (
              <Link
                key={y}
                href={`/mercado/inmag/${y}`}
                className="text-sm font-mono px-3 py-1.5 rounded-lg border border-zinc-800 text-zinc-400 hover:text-accent-bright hover:border-sky-500/30 transition-colors"
              >
                {y}
              </Link>
            ))}
          </div>
        </section>

        {/* La década completa — histórico + estacionalidad (INMAG en dólares, mes×año) + CSV.
            Gancho gratis (heatmap reciente + mejor/peor mes histórico + lectura
            del mes en curso) visible para todos; la década completa, el ranking
            mes a mes y la descarga CSV viven gated en <ProReveal>. */}
        <section id="decada-completa" className="max-w-6xl mx-auto px-4 pb-12">
          <h2 className="text-xl font-semibold text-ink mb-2">La década completa</h2>
          <p className="text-sm text-zinc-500 mb-6 max-w-2xl">
            ¿Qué mes históricamente conviene vender el novillo? El INMAG desde 2015,
            medido en dólares para sacar la inflación — más la serie completa en CSV.
          </p>
          <Suspense fallback={<div className="h-[420px] bg-zinc-900/30 rounded-2xl animate-pulse" />}>
            {/* Sin <LoginGate> desde el 22-12-2026: el MCP (price_seasonality) y el
                video «La vuelta del año» mandan acá, y quien llegaba sin cuenta veía
                el cartel de ingreso en lugar del mejor y el peor mes. El ranking y la
                descarga siguen con su propio gate adentro. */}
            <InmagDecadaCompleta />
          </Suspense>
        </section>

        {/* Historical Data Table */}
        <section className="max-w-6xl mx-auto px-4 pb-12">
          <h2 className="text-xl font-semibold text-ink mb-6">Histórico de Precios</h2>

          <div className="bg-zinc-900/30 border border-zinc-800/50 rounded-2xl overflow-hidden">
            <DataTable
              columns={historyColumns}
              rows={historyRows}
              rowKey={(r) => r.date}
            />

            {/* Table footer */}
            <div className="px-6 py-4 border-t border-zinc-800/50 bg-zinc-900/50 flex items-center justify-between gap-3">
              <span className="text-xs text-zinc-600">Mostrando últimos 30 días hábiles</span>
              <Link
                href="#decada-completa"
                className="text-xs text-accent hover:text-accent-bright transition-colors flex items-center gap-1"
              >
                Histórico completo 2015→ y estacionalidad
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
                </svg>
              </Link>
            </div>
          </div>
        </section>

        {/* FAQ — visible content that mirrors the FAQPageSchema in head.
            Each Q&A is a featured-snippet candidate. Headings use <h3>
            with the literal question text so Google can match query→answer. */}
        <section className="max-w-6xl mx-auto px-4 pb-12">
          <h2 className="text-xl font-semibold text-ink mb-6">Preguntas frecuentes sobre el INMAG</h2>
          <div className="space-y-4">
            {INMAG_FAQS.map(faq => (
              <details
                key={faq.question}
                className="group bg-zinc-900/30 border border-zinc-800/50 rounded-2xl p-5 hover:border-zinc-700/50 transition-colors"
              >
                <summary className="cursor-pointer list-none flex items-start justify-between gap-3">
                  <h3 className="text-base font-medium text-ink">{faq.question}</h3>
                  <span className="text-zinc-500 text-xl leading-none mt-0.5 group-open:rotate-45 transition-transform">+</span>
                </summary>
                <p className="text-sm text-zinc-400 leading-relaxed mt-3">{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>

        {/* Info Section */}
        <section className="max-w-6xl mx-auto px-4 pb-16">
          <div className="grid md:grid-cols-2 gap-8">
            {/* What is INMAG */}
            <div className="bg-zinc-900/30 border border-zinc-800/50 rounded-2xl p-6">
              <h3 className="text-lg font-semibold text-ink mb-4 flex items-center gap-2">
                <span className="w-8 h-8 bg-sky-500/10 rounded-lg flex items-center justify-center">
                  <svg className="w-4 h-4 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </span>
                Sobre el INMAG
              </h3>
              <div className="space-y-3 text-sm text-zinc-400 leading-relaxed">
                <p>
                  El <strong className="text-zinc-200">INMAG (Índice Novillo Mercado Agroganadero)</strong> es la
                  referencia de precio del mercado bovino argentino. Lo publica el Mercado Agroganadero de Cañuelas
                  (que reemplazó al histórico Liniers en 2018) al cierre de cada día hábil.
                </p>
                <p>
                  Representa el precio promedio ponderado por volumen del novillo tipo exportación, expresado en
                  pesos por kilogramo vivo. Lo usan productores, consignatarios, frigoríficos y operadores para
                  fijar precios de compra-venta de hacienda y para indexar contratos de arrendamiento rural.
                </p>
                <p>
                  En esta página replicamos el valor diario, el histórico desde 2015 y la metodología, actualizados
                  automáticamente cada tarde después del cierre del mercado.
                </p>
              </div>
            </div>

            {/* Resources */}
            <div className="space-y-4">
              {/* API Access */}
              <Link 
                href="/api-docs"
                className="block bg-zinc-900/30 border border-zinc-800/50 rounded-2xl p-6 hover:border-sky-500/30 transition-all group"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-ink mb-2 group-hover:text-accent-bright transition-colors">
                      API de Precios
                    </h3>
                    <p className="text-sm text-zinc-500">
                      Accede a datos históricos de INMAG mediante nuestra API REST.
                    </p>
                    <code className="inline-block mt-3 px-3 py-1.5 bg-zinc-800/50 rounded-lg text-xs font-mono text-zinc-400">
                      GET /api/market/history?days=90
                    </code>
                  </div>
                  <svg className="w-5 h-5 text-zinc-600 group-hover:text-accent-bright transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                  </svg>
                </div>
              </Link>

              {/* Methodology */}
              <Link 
                href="/metodologia"
                className="block bg-zinc-900/30 border border-zinc-800/50 rounded-2xl p-6 hover:border-sky-500/30 transition-all group"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-ink mb-2 group-hover:text-accent-bright transition-colors">
                      Metodología
                    </h3>
                    <p className="text-sm text-zinc-500">
                      Fuentes de datos, cálculo, ponderaciones y cobertura geográfica del índice.
                    </p>
                  </div>
                  <svg className="w-5 h-5 text-zinc-600 group-hover:text-accent-bright transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                  </svg>
                </div>
              </Link>

              {/* All Market Prices */}
              <Link 
                href="/mercado"
                className="block bg-sky-500/10 border border-sky-500/20 rounded-2xl p-6 hover:bg-sky-500/15 transition-all group"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-accent mb-2">
                      Ver todos los precios
                    </h3>
                    <p className="text-sm text-accent/70">
                      Todas las categorías, maíz, dólar y más indicadores del mercado.
                    </p>
                  </div>
                  <svg className="w-5 h-5 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                  </svg>
                </div>
              </Link>
            </div>
          </div>

          {/* Source attribution */}
          <p className="text-xs text-zinc-600 mt-8 text-center">
            Fuente: Mercado Agroganadero de Buenos Aires (mercadoagroganadero.com.ar).
            Datos actualizados automáticamente cada día hábil.
          </p>
          <p className="text-xs text-zinc-600 mt-2 text-center">
            El INMAG surge del Mercado Agroganadero de Cañuelas — la misma fuente del{' '}
            <Link href="/mercado/arrendamiento/canuelas" className="text-accent/80 hover:text-accent-bright underline underline-offset-2">
              índice de arrendamiento rural en Cañuelas →
            </Link>
          </p>
          <p className="text-xs text-zinc-600 mt-2 text-center">
            ¿Bancos, frigoríficos, exchanges o fintech? Acceso institucional al feed completo INMAG (2015→) con USD y metodología —{' '}
            <Link href="/enterprise#acceso-institucional" className="text-accent/80 hover:text-accent-bright underline underline-offset-2">acceso institucional →</Link>
          </p>
        </section>
      </div>
    </>
  )
}
