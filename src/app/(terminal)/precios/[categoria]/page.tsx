import { ImagenTema } from '@/components/ui/ImagenTema'
import { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import marketPrices from '@/lib/data/market-prices.json'
import { INMAG_DATE } from '@/lib/inmag'
import { getBandaPorSlug } from '@/lib/vr'
import { getQualitySegments } from '@/lib/data/quality-segments'
import {
  SectionBreadcrumbSchema,
  FAQPageSchema,
  SpeakableSchema,
  DatasetSchema,
} from '@/components/seo/JsonLd'
import { DESCARGA_PRECIOS, FUENTE_MAG, FUENTE_MAGYP, LICENCIA_PROPIA } from '@/lib/seo/schemas'
import { AnswerBlock } from '@/components/seo/AnswerBlock'
import { DataStamp } from '@/components/seo/DataStamp'
import { CitaBlock } from '@/components/seo/CitaBlock'
import PriceWhatsAppShare from '@/components/share/PriceWhatsAppShare'
import { getDetailedRowsForCategory, CATEGORY_PREFIX } from '@/components/market/PriceRangeTable'
import { PriceCTA } from '@/components/PriceCTA'
import HaciendaLeadCorto from '@/components/leads/HaciendaLeadCorto'
import { categoriaParaFormulario, sourceDePagina } from '@/lib/leads/contexto-pagina'
import SellZoneBadge from '@/components/SellZoneBadge'
import SellZoneAlertSignup from '@/components/SellZoneAlertSignup'
import { OfrecerInforme } from '@/components/productos/OfrecerInforme'
import PuenteHacienda from '@/components/PuenteHacienda'
import { BandaVrCategoria, PRECIO_A_VR } from '@/components/precios/BandaVrCategoria'
import { RematesDeInvernada } from '@/components/precios/TerneroEstimado'
import { terneroDato, terneroNota, terneroCalificador, terneroFuenteFrase, mesLargo } from '@/lib/ternero'

/* ============================================================
   /precios/[categoria] — captures high-intent "precio del kilo
   vivo de novillo" type queries that rank #1 on Google but had
   0 CTR because the snippet didn't answer the question.
   ============================================================ */

type CategorySlug =
  | 'novillos'
  | 'novillitos'
  | 'vaquillonas'
  | 'vacas'
  | 'toros'
  | 'terneros'

const CATEGORIES: Record<
  CategorySlug,
  {
    singular: string
    title: string
    promedioKg: number
    /** Spanish article + adjective so generated copy stays grammatical
        ("un novillo vivo" vs "una vaca viva"). */
    articulo: 'un' | 'una'
    vivoAdj: 'vivo' | 'viva'
    descripcion: string
    extraFaq: { question: string; answer: string }[]
  }
> = {
  novillos: {
    singular: 'novillo',
    title: 'Novillo',
    promedioKg: 430,
    articulo: 'un',
    vivoAdj: 'vivo',
    descripcion: 'Macho castrado de más de 300 kg, destino faena de exportación o consumo interno.',
    extraFaq: [
      {
        question: '¿Cuánto pesa un novillo terminado?',
        answer: 'Un novillo terminado para faena pesa entre 400 y 480 kg vivo. El peso promedio de remate ronda los 430 kg.',
      },
    ],
  },
  novillitos: {
    singular: 'novillito',
    title: 'Novillito',
    promedioKg: 280,
    articulo: 'un',
    vivoAdj: 'vivo',
    descripcion: 'Macho castrado de 250–300 kg, alta demanda para cortes premium.',
    extraFaq: [],
  },
  vaquillonas: {
    singular: 'vaquillona',
    title: 'Vaquillona',
    promedioKg: 320,
    articulo: 'una',
    vivoAdj: 'viva',
    descripcion: 'Hembra joven antes de su primera parición, 280–350 kg.',
    extraFaq: [],
  },
  vacas: {
    singular: 'vaca',
    title: 'Vaca',
    promedioKg: 380,
    articulo: 'una',
    vivoAdj: 'viva',
    descripcion: 'Hembra adulta de descarte, destino faena conserva.',
    extraFaq: [],
  },
  toros: {
    singular: 'toro',
    title: 'Toro',
    promedioKg: 600,
    articulo: 'un',
    vivoAdj: 'vivo',
    descripcion: 'Macho entero adulto, faena manufactura.',
    extraFaq: [],
  },
  terneros: {
    singular: 'ternero',
    title: 'Ternero',
    promedioKg: 180,
    articulo: 'un',
    vivoAdj: 'vivo',
    descripcion: 'Cría macho de invernada, 160–220 kg, destino feedlot o pastoreo.',
    extraFaq: [],
  },
}

/* Exact conversational phrasings people actually search per category (Search
   Console). Each maps to a direct, number-first, honest answer built at runtime
   with the live INMAG price. Recovers answer-eligibility for queries like
   "cuánto sale una vaca viva en argentina 2026" / "kilo de novillo en pie". */
const CONVERSATIONAL_QUESTIONS: Record<CategorySlug, string[]> = {
  novillos: ['¿Cuánto está el kilo de novillo en pie?', '¿A cuánto está el novillo gordo hoy?'],
  novillitos: ['¿Cuánto está el kilo de novillito en pie?'],
  vaquillonas: ['¿Cuánto sale una vaquillona en Argentina 2026?'],
  vacas: ['¿Cuánto sale una vaca viva en Argentina 2026?', '¿Cuánto cuesta una vaca adulta en Argentina?'],
  toros: ['¿Cuánto sale un toro en pie en Argentina?'],
  terneros: ['¿Cuánto sale un ternero vivo en Argentina 2026?', '¿A cuánto está el kilo de ternero hoy?'],
}

const ALL_CATEGORIES = Object.keys(CATEGORIES) as CategorySlug[]

export function generateStaticParams() {
  return ALL_CATEGORIES.map((categoria) => ({ categoria }))
}

const GLIFOS: Record<CategorySlug, string> = {
  novillos: 'glifo-novillo', novillitos: 'glifo-novillito', vaquillonas: 'glifo-vaquillona',
  vacas: 'glifo-vaca', toros: 'glifo-toro', terneros: 'glifo-ternero',
}

const fmt = (n: number) => n.toLocaleString('es-AR')

function isValidCategoria(s: string): s is CategorySlug {
  return ALL_CATEGORIES.includes(s as CategorySlug)
}

function getCategoryData(slug: CategorySlug) {
  const cat = CATEGORIES[slug]
  const data = (
    marketPrices.categories as Record<
      string,
      { current: number; prev: number; change: number }
    >
  )[slug]
  return { ...cat, ...data }
}

/** 1150020 → '$1,15 millones'. */
function millones(n: number): string {
  return `$${(n / 1_000_000).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} millones`
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ categoria: string }>
}): Promise<Metadata> {
  const { categoria } = await params
  if (!isValidCategoria(categoria)) return { title: 'Categoría no encontrada' }

  const c = getCategoryData(categoria)
  const price = Math.round(c.current)
  const changeStr = `${c.change >= 0 ? '+' : ''}${c.change}%`
  const lastUpdate = marketPrices.lastUpdate

  // GSC 09-2026: "precio ternero 180 kg hoy" (515 impr, pos 7,8, CTR 0,2 %). GSC 12-2026: 3.038
  // impresiones y 16 clics en 4 semanas. El title del ternero lleva el peso que se busca, el precio
  // por kilo y el mes del dato de MAGyP (sale de T.mes, nunca escrito a mano); el precio por cabeza,
  // en la descripción.
  // Esta es LA página de "precio del X hoy" (las de /mercado/[cat] y /precio-del-*-en-pie apuntan acá).
  // El ternero no se promete como dato del Mercado Agroganadero: qué es (observado de MAGyP o
  // estimación) lo dice src/lib/ternero.ts.
  const T = terneroDato()
  const banda = PRECIO_A_VR[categoria] ? getBandaPorSlug(PRECIO_A_VR[categoria]!) : null
  const title = categoria === 'terneros'
    ? T.observado
      ? `Precio del ternero 160-180 kg: $${fmt(price)}/kg · ${mesLargo(T.mes)}`
      : 'Precio del ternero de 160-180 kg hoy · estimación'
    : categoria === 'vacas'
      ? // Dic-2026 (corrida 438): «cuánto vale/sale una vaca» (por cabeza) ya lo gana /cuanto-vale-una-vaca;
        // acá el title va a precio por kilo hoy + rango de lotes, para no canibalizar.
        banda
        ? `Precio de la vaca hoy: $${fmt(price)}/kg vivo, lotes de $${fmt(banda.p10)} a $${fmt(banda.p90)}`
        : `Precio de la vaca hoy: $${fmt(price)} el kilo vivo y lo que se pagó`
      : categoria === 'vaquillonas'
        ? // Corrida 439: concordancia. La plantilla genérica arma «Precio del vaquillona».
          `Precio de la ${c.singular} hoy: $${fmt(price)}/kg vivo · ${c.promedioKg} kg ≈ $${fmt(price * c.promedioKg)}`
        : `Precio del ${c.singular} hoy: $${fmt(price)}/kg vivo · ${c.promedioKg} kg ≈ $${fmt(price * c.promedioKg)}`
  const description = categoria === 'terneros'
    ? T.observado
      ? `Un ternero de ${c.promedioKg} kg ronda los ${millones(price * c.promedioKg)} a $${fmt(price)}/kg vivo, según el último promedio de MAGyP (${mesLargo(T.mes)}). Mirá los próximos remates.`
      : `Estimamos $${fmt(price)}/kg vivo para el ternero de 160-180 kg (${T.metodo}). Consultá los próximos remates de invernada.`
    : banda
      ? `Hoy $${fmt(price)} por kilo vivo de ${c.singular}. Los lotes se vendieron de $${fmt(banda.p10)} a $${fmt(banda.p90)}; uno de ${c.promedioKg} kg ronda $${fmt(price * c.promedioKg)}.`
      : `Hoy $${fmt(price)} por kilo vivo de ${c.singular} (${changeStr} semanal). Uno de ${c.promedioKg} kg ronda los $${fmt(price * c.promedioKg)}. Actualizado ${lastUpdate}.`

  return {
    title: categoria === 'terneros' ? { absolute: title } : title,
    description,
    keywords: [
      `precio kilo vivo ${c.singular}`,
      `precio ${c.singular}`,
      `kilo de ${c.singular}`,
      `kilo vivo de ${c.singular}`,
      `cuanto esta el kilo vivo de ${c.singular}`,
      `cuanto sale un ${c.singular} vivo`,
      `kg ${c.singular}`,
      'hacienda en pie',
      'mercado ganadero argentina',
    ],
    openGraph: {
      images: [{ url: '/og-mercado.png', width: 1200, height: 630 }],
      title,
      description,
      url: `https://www.consignatarias.com.ar/precios/${categoria}`,
      type: 'website',
    },
    alternates: {
      canonical: `https://www.consignatarias.com.ar/precios/${categoria}`,
    },
  }
}

export default async function PreciosCategoriaPage({
  params,
}: {
  params: Promise<{ categoria: string }>
}) {
  const { categoria } = await params
  if (!isValidCategoria(categoria)) notFound()

  const c = getCategoryData(categoria)
  const price = Math.round(c.current)
  const prev = Math.round(c.prev)
  const changeStr = `${c.change >= 0 ? '+' : ''}${c.change}%`
  const changeClass = c.change >= 0 ? 'val-positive' : 'val-negative'
  // esTernero = "esta es la página del ternero" (remates de invernada, sin INMAG ni WhatsApp);
  // si el número es observado o estimado lo dice T (src/lib/ternero.ts).
  const esTernero = categoria === 'terneros'
  const T = terneroDato()
  const lastUpdate = marketPrices.lastUpdate
  const promedioPeso = price * c.promedioKg
  // T3/P5 (corrida 393): el primer dato de MAGyP no tiene mes previo contra qué comparar y
  // scripts/ternero-magyp.mjs (entradaTernero) rellena prev = current → «+0 %» falso.
  // Con el mismo valor en los dos meses se muestra «sin dato» en vez de inventar la variación.
  const terneroSinPrevio = esTernero && T.observado && prev === price

  // Observed MAG sub-category figures (P1 shared filter) — distinct from the modeled INMAG headline.
  const observed = getDetailedRowsForCategory(categoria)
  const headline = observed.length ? observed.reduce((a, b) => (b.cabezas > a.cabezas ? b : a)) : null
  const magDetailDate = (marketPrices.detailedCategories as { date?: string })?.date ?? lastUpdate
  const subcatPrefix = CATEGORY_PREFIX[categoria]?.[0] ?? ''
  const cleanName = (cat: string) => (subcatPrefix ? cat.replace(new RegExp('^' + subcatPrefix, 'i'), '').trim() : cat)

  // Server-built citation string (CitaBlock copies it; observed/national = "precio de referencia", no estimate tag).
  const citation = esTernero
    ? T.observado
      ? `MAGyP (Entre Surcos y Corrales), promedio de ${mesLargo(T.mes)}, vía consignatarias.com.ar — $${fmt(price)}/kg vivo de ternero de 160-180 kg. El Mercado Agroganadero no opera terneros.`
      : `Estimación de consignatarias.com.ar sobre el INMAG (${T.metodo}), ${INMAG_DATE} — $${fmt(price)}/kg vivo de ternero. El Mercado Agroganadero no opera terneros: no es un precio observado.`
    : `INMAG (Mercado Agroganadero Argentino), vía consignatarias.com.ar, ${INMAG_DATE} — $${fmt(price)}/kg vivo de ${c.singular} (precio de referencia)`

  // Sibling categories for navigation
  const others = ALL_CATEGORIES.filter((x) => x !== categoria).map((slug) => ({
    slug,
    label: slug === 'terneros' ? `Ternero ${terneroCalificador(T)}` : CATEGORIES[slug].title,
    price: Math.round(
      (marketPrices.categories as Record<string, { current: number }>)[slug].current,
    ),
  }))

  // Direct, number-first answer for each conversational phrasing, built with the
  // live price. Honest: leads with the INMAG reference, then the per-head figure.
  const convoAnswer = (q: string): string => {
    if (esTernero && T.observado) {
      // P3 (corrida 393): cada respuesta empieza con el número; «no opera terneros» queda una sola
      // vez, en «¿De dónde sale el precio del ternero?».
      return `$${fmt(price)} por kilo vivo, ${terneroFuenteFrase(T)} (último dato mensual): un ternero de ${c.promedioKg} kg rondaría los $${fmt(promedioPeso)}. El precio de cada lote lo marcan los remates de invernada.`
    }
    if (esTernero) {
      return `No hay un precio observado del ternero en el Mercado Agroganadero, porque ahí no se operan terneros. Nuestra estimación es $${fmt(price)} por kilo vivo (${T.metodo}, ${INMAG_DATE}): un ternero de ${c.promedioKg} kg rondaría los $${fmt(promedioPeso)}. El precio real lo marcan los remates de invernada.`
    }
    const head = `El kilo vivo de ${c.singular} está a $${fmt(price)} (INMAG, ${INMAG_DATE}; ${changeStr} semanal). ${c.articulo[0].toUpperCase()}${c.articulo.slice(1)} ${c.singular} ${c.vivoAdj} de ${c.promedioKg} kg ronda los $${fmt(promedioPeso)} a precio de referencia.`
    if (q.includes('en pie')) {
      return `El kilo de ${c.singular} en pie (peso vivo) cotiza a $${fmt(price)} según el INMAG del ${INMAG_DATE} (${changeStr} semanal). Es la referencia del Mercado Agroganadero; el precio realizado varía según peso, terminación y plaza.`
    }
    if (q.includes('adulta')) {
      return `Una vaca adulta de descarte se referencia en $${fmt(price)}/kg vivo (INMAG, ${INMAG_DATE}). Una vaca de ${c.promedioKg} kg ronda los $${fmt(promedioPeso)}. El valor final depende de estado, terminación y plaza de venta.`
    }
    return head
  }

  const faqItems = esTernero ? [
    T.observado
      ? {
          question: '¿Cuánto está el kilo vivo de ternero?',
          answer: `$${fmt(price)} por kilo vivo, ${terneroFuenteFrase(T)} (último dato mensual). Un ternero de ${c.promedioKg} kg rondaría los $${fmt(promedioPeso)}; el precio de cada lote se forma en los remates de invernada.`,
        }
      : {
          question: '¿Cuánto está el kilo vivo de ternero hoy?',
          answer: `Estimamos $${fmt(price)} por kilo vivo (${T.metodo}, ${INMAG_DATE}). Es una estimación, no un precio observado: el Mercado Agroganadero no opera terneros. El precio real se forma en los remates de invernada.`,
        },
    T.observado
      ? {
          question: '¿De dónde sale el precio del ternero?',
          answer: 'El Mercado Agroganadero de Cañuelas, de donde salen los precios observados del resto de las categorías, no vende terneros: el ternero es hacienda de invernada y se vende en remates y ferias de campo. Por eso tomamos el promedio mensual que releva MAGyP (Entre Surcos y Corrales) y mostramos los próximos remates de invernada.',
        }
      : {
          question: '¿Por qué el precio del ternero es una estimación?',
          answer: 'Porque el Mercado Agroganadero de Cañuelas, que es de donde salen los precios observados del resto de las categorías, no vende terneros. El ternero es hacienda de invernada y se vende en remates y ferias de campo. Por eso lo rotulamos como estimación y mostramos los próximos remates de invernada.',
        },
    ...CONVERSATIONAL_QUESTIONS[categoria].map((question) => ({ question, answer: convoAnswer(question) })),
    ...c.extraFaq,
  ] : [
    {
      question: `¿Cuánto está el kilo vivo de ${c.singular} hoy?`,
      answer: `El kilo vivo de ${c.singular} cotiza a $${fmt(price)} hoy según el INMAG del ${INMAG_DATE}, con variación semanal de ${changeStr}. Referencia del Mercado Agroganadero de Buenos Aires.`,
    },
    {
      question: `¿Cuál es el precio del kilo vivo de ${c.singular} en Argentina?`,
      answer: `$${fmt(price)} por kilo vivo de ${c.singular}, actualizado el ${lastUpdate}. Es la referencia diaria del Mercado Agroganadero.`,
    },
    ...CONVERSATIONAL_QUESTIONS[categoria].map((question) => ({ question, answer: convoAnswer(question) })),
    ...(headline
      ? [{
          question: `¿Cuánto vale el ${c.singular} ${cleanName(headline.category).toLowerCase()}?`,
          answer: `El ${c.singular} ${cleanName(headline.category).toLowerCase()} promedió $${fmt(Math.round(headline.avgPrice))}/kg (rango $${fmt(headline.minPrice)}–$${fmt(headline.maxPrice)}, ${fmt(headline.cabezas)} cabezas) en el Mercado Agroganadero del ${magDetailDate}, según precios observados por categoría.`,
        }]
      : []),
    ...c.extraFaq,
  ]

  return (
    <>
      <SectionBreadcrumbSchema
        section="precios"
        sectionName="Precios"
        pageName={`Precio ${c.title}`}
        pagePath={`/precios/${categoria}`}
      />
      <FAQPageSchema items={faqItems} />
      {/* Dataset, no Product/Offer: el sitio no vende hacienda (un Offer con seller
          MAG e InStock es markup engañoso). Ni Article con datePublished = fecha del
          scrape. El ternero (el MAG no opera terneros) se declara según T: observado de
          MAGyP con su fuente, o estimación propia; nunca atribuido al MAG. */}
      <DatasetSchema
        name={esTernero ? (T.observado ? 'Precio del ternero en pie — MAGyP (Entre Surcos y Corrales)' : 'Precio del ternero en pie — estimación de referencia') : `Precio del kilo vivo de ${c.singular} — Mercado Agroganadero`}
        description={
          esTernero && T.observado
            ? `Promedio mensual del kilo vivo de ternero de 160-180 kg según MAGyP (Entre Surcos y Corrales), ${mesLargo(T.mes)}: $${fmt(price)}/kg. El Mercado Agroganadero no opera terneros; el precio de cada lote, en los remates de invernada.`
            : esTernero
            ? `Estimación del kilo vivo de ternero derivada del INMAG al ${INMAG_DATE}: $${fmt(price)}/kg. El Mercado Agroganadero no opera terneros; para precios observados, ver los remates de invernada.`
            : `Precio de referencia del kilo vivo de ${c.singular} en el Mercado Agroganadero al ${INMAG_DATE}: $${fmt(price)}/kg vivo.`
        }
        url={`https://www.consignatarias.com.ar/precios/${categoria}`}
        keywords={[`precio ${c.singular}`, `kilo vivo ${c.singular}`, 'hacienda en pie', esTernero && T.observado ? 'remates de invernada' : 'INMAG']}
        dateModified={INMAG_DATE}
        temporalCoverage={esTernero && T.mes ? T.mes : INMAG_DATE}
        variableMeasured={{ name: `Precio del kilo vivo de ${c.singular}`, unitText: 'ARS/kg vivo', value: price, observationDate: esTernero && T.mes ? T.mes : INMAG_DATE }}
        distribution={[DESCARGA_PRECIOS]}
        {...(esTernero && T.observado
          ? { license: null, fuente: FUENTE_MAGYP }
          : esTernero
          ? { license: LICENCIA_PROPIA }
          : { license: null, fuente: FUENTE_MAG })}
      />
      <SpeakableSchema
        url={`https://www.consignatarias.com.ar/precios/${categoria}`}
        headline={`Precio del kilo vivo de ${c.singular} hoy`}
      />

      <div className="px-4 py-6 max-w-4xl mx-auto">
        <div className="mb-2 text-xxs font-terminal uppercase tracking-wider text-zinc-500">
          <Link href="/mercado" className="hover:text-zinc-300">
            Mercado
          </Link>
          <span className="mx-2">/</span>
          <Link href="/precios/hacienda-en-pie" className="hover:text-zinc-300">
            Precios
          </Link>
          <span className="mx-2">/</span>
          <span className="text-zinc-300">{c.title}</span>
        </div>

        <span className="float-right ml-4 mt-1 w-24 md:w-32 rounded-md bg-zinc-100 p-2 flex items-center justify-center select-none pointer-events-none" aria-hidden="true">
          <ImagenTema src={`/marca/glifos-color/${GLIFOS[categoria]}.png`} alt="" className="w-full h-auto" />
        </span>
        <h1 className="text-2xl md:text-3xl font-heading text-zinc-100 mb-1 leading-tight">
          {esTernero ? (T.observado ? 'Precio del ternero: ' : 'Precio del ternero hoy: estimación de ') : `Precio del kilo vivo de ${c.singular} hoy: `}
          <span className="text-accent">${fmt(price)}</span>
          {esTernero && <span className="text-zinc-400 text-lg"> por kilo vivo{T.observado ? ` ${terneroCalificador(T)}` : ''}</span>}
        </h1>
        {esTernero ? (
          <p className="text-zinc-400 text-sm mb-4">
            {T.observado ? null : <><DataStamp isoDate={lastUpdate} /> · </>}{terneroNota(T)}
          </p>
        ) : (
          <p className="text-zinc-400 text-sm mb-4">
            <DataStamp isoDate={lastUpdate} /> desde el Mercado Agroganadero (INMAG) ·{' '}
            <span className={changeClass}>{changeStr} semanal</span>
          </p>
        )}
        {categoria === 'toros' && (
          <p className="mb-4 text-sm">
            <Link href="/mercado/toros" className="font-medium text-accent hover:underline">
              Cuánto vale un toro hoy, con el histórico del precio →
            </Link>
          </p>
        )}
        <BandaVrCategoria categoria={categoria} nombre={esTernero ? 'el ternero' : `${c.articulo === 'una' ? 'la' : 'el'} ${c.singular}`} />
        {esTernero && <RematesDeInvernada />}
        {esTernero ? (
          <AnswerBlock
            question={T.observado ? 'Precio del kilo vivo de ternero' : 'Precio del kilo vivo de ternero hoy'}
            answer={
              <>
                {T.observado ? (
                  <>
                    El último dato, {terneroFuenteFrase(T)}, es{' '}
                    <strong className="text-ink">${fmt(price)}/kg</strong>; un ternero de{' '}
                  </>
                ) : (
                  <>
                    No hay un precio observado: el Mercado Agroganadero no opera terneros. Nuestra estimación es{' '}
                    <strong className="text-ink">${fmt(price)}/kg</strong> ({T.metodo}, {INMAG_DATE}); un ternero de{' '}
                  </>
                )}
                {c.promedioKg} kg rondaría los <strong className="text-ink">${fmt(promedioPeso)}</strong>. Lo que se paga de
                verdad se ve en los remates de invernada.
              </>
            }
          />
        ) : (
        <AnswerBlock
          question={`Precio del kilo vivo de ${c.singular} hoy`}
          answer={
            <>
              El kilo vivo de {c.singular} cotiza <strong className="text-ink">${fmt(price)}/kg</strong> de
              referencia (INMAG, Mercado Agroganadero de Cañuelas; {INMAG_DATE}, {changeStr} semanal).{' '}
              {`${c.articulo.charAt(0).toUpperCase()}${c.articulo.slice(1)}`} {c.singular} promedio de {c.promedioKg} kg
              ronda los <strong className="text-ink">${fmt(promedioPeso)}</strong>. El precio realizado varía según
              peso, terminación y la plaza o remate donde se venda.
            </>
          }
        />
        )}
        {headline && (
          <AnswerBlock
            question={`Precio observado del ${c.singular} ${cleanName(headline.category).toLowerCase()} (MAG ${magDetailDate})`}
            answer={
              <>
                El {c.singular} {cleanName(headline.category).toLowerCase()} promedió{' '}
                <strong className="text-ink">${fmt(Math.round(headline.avgPrice))}/kg</strong> (rango ${fmt(headline.minPrice)}–${fmt(headline.maxPrice)},{' '}
                {fmt(headline.cabezas)} cabezas) en el remate observado del Mercado Agroganadero del {magDetailDate}. Es el
                promedio realizado por categoría, distinto del INMAG de referencia (${fmt(price)}/kg).
              </>
            }
          />
        )}
        <CitaBlock citation={citation} sourceUrl={`https://www.consignatarias.com.ar/precios/${categoria}`} />
        {/* El mensaje para compartir dice "de referencia (INMAG)": no va con el ternero (no es INMAG). */}
        {!esTernero && (
          <PriceWhatsAppShare singular={c.singular} price={price} change={c.change} lastUpdate={lastUpdate} url={`https://www.consignatarias.com.ar/precios/${categoria}`} className="mb-6" />
        )}

        {/* Big number panel */}
        <div className="terminal-panel mb-6">
          <div className="terminal-panel-header">{esTernero ? (T.observado ? `Último dato ${terneroCalificador(T)}` : `Estimación de hoy (${T.metodo})`) : 'Cotización actual'}</div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-terminal-border">
            <div className="bg-terminal-panel px-4 py-4">
              <div className="text-zinc-500 text-xxs font-terminal uppercase tracking-wider mb-1">
                {esTernero && T.observado ? 'Último dato' : 'Hoy'}
              </div>
              <div className="text-zinc-100 text-2xl font-terminal tabular-nums">
                ${fmt(price)}
              </div>
              <div className="text-zinc-600 text-xxs">$/kg vivo</div>
            </div>
            <div className="bg-terminal-panel px-4 py-4">
              <div className="text-zinc-500 text-xxs font-terminal uppercase tracking-wider mb-1">
                {esTernero && T.observado ? 'Mes previo' : 'Semana previa'}
              </div>
              <div className="text-zinc-400 text-2xl font-terminal tabular-nums">
                {terneroSinPrevio ? 'sin dato' : `$${fmt(prev)}`}
              </div>
              <div className="text-zinc-600 text-xxs">$/kg vivo</div>
            </div>
            <div className="bg-terminal-panel px-4 py-4">
              <div className="text-zinc-500 text-xxs font-terminal uppercase tracking-wider mb-1">
                Variación
              </div>
              <div className={`text-2xl font-terminal tabular-nums ${terneroSinPrevio ? 'text-zinc-500' : changeClass}`}>
                {terneroSinPrevio ? 'sin dato' : changeStr}
              </div>
              <div className="text-zinc-600 text-xxs">{esTernero && T.observado ? 'vs mes previo (MAGyP)' : 'vs semana previa'}</div>
            </div>
            <div className="bg-terminal-panel px-4 py-4">
              <div className="text-zinc-500 text-xxs font-terminal uppercase tracking-wider mb-1">
                Promedio {c.promedioKg}kg
              </div>
              <div className="text-zinc-100 text-2xl font-terminal tabular-nums">
                ${fmt(promedioPeso)}
              </div>
              <div className="text-zinc-600 text-xxs">por cabeza</div>
            </div>
          </div>
        </div>

        {/* Semáforo + alerta de zona de venta, debajo del número y ANTES de la descripción.
            Search Console (28 días al 13-sep): /precios/* y /mercado/* suman 26.590 impresiones
            como PRODUCT_SNIPPETS y 175 clics. Estas páginas tenían dos PriceCTA (calculadora y
            directorio) y ninguna captura: el que llegó por "precio ternero hoy" veía el número y
            se iba sin dejar nada. Es el mismo par que ya corre en /mercado/[categoria] (señal
            gratis + retorno por email) y el motor existe (cron sell-zone-alerts), así que la
            promesa se cumple. Las seis categorías de /precios están en ALERT_CATS. */}
        <div className="mb-4">
          <SellZoneBadge categoriaLabel={c.singular} className="w-full sm:w-auto sm:inline-block" />
        </div>
        <div className="mb-6">
          <SellZoneAlertSignup categoria={categoria} categoriaLabel={c.singular} page={`/precios/${categoria}`} />
        </div>

        {/* Descripción */}
        <div className="terminal-panel mb-6">
          <div className="terminal-panel-header">Sobre {c.title}</div>
          <div className="px-panel py-5">
            <p className="text-zinc-300 text-sm leading-relaxed">{c.descripcion}</p>
            {esTernero && (
              <p className="mt-3 text-zinc-300 text-sm leading-relaxed">
                El ternero suele valer más por kilo que el novillo terminado porque todavía tiene mucho
                por crecer. En los{' '}
                <Link href="/remates/tipo/invernada" className="text-accent hover:underline">remates de invernada</Link>,
                el comprador calcula cuánto puede pagar según los kilos que espera sumar y lo que le va a costar el engorde.
              </p>
            )}
          </div>
        </div>

        {/* VENDO / BUSCO HACIENDA (21-10-2026) — /precios/* suma cientos de vistas al mes
            y cero leads de hacienda: el que llega por "precio del ternero hoy" muchas veces
            tiene terneros para vender. La categoría viene precargada (es la de la página) y
            el lead entra como `precios:<categoria>`. */}
        <HaciendaLeadCorto
          className="mb-6"
          source={sourceDePagina('precios', categoria)}
          presetCategory={categoriaParaFormulario(categoria)}
          title={`¿Vendés o buscás ${categoria}?`}
        />

        {/* Puente a vender / comprar / lotes: el que busca "precio ternero 180 kg hoy" está por
            operar. Hasta oct-2026 esta plantilla (14.861 impr/28d) no enlazaba a ningún formulario. */}
        <PuenteHacienda plural={categoria} />

        {/* El parte semanal, después del número y la descripción (la página ya entregó lo suyo).
            Regla de OfrecerInforme: lo que la pantalla no da, y qué sigue gratis. `desde` lleva
            la categoría para saber cuál de las seis páginas trabaja para el producto. */}
        <OfrecerInforme
          producto="parte-semanal-mercado"
          desde={`/precios/${categoria}`}
          titulo={`¿Lo del ${c.singular} esta semana fue señal o ruido?`}
          loQueAgrega={[
            'El cierre de la semana en PDF, cada lunes, con la lectura de si el movimiento fue señal o ruido.',
            `Dónde quedó el ${c.singular} contra su propio promedio, y qué categorías se apartaron del suyo.`,
            'Once años de contexto y los remates de los próximos siete días.',
          ]}
          gratisAca={
            esTernero && T.observado
              ? // P4 (corrida 393): el ternero no tiene precio del día ni variación semanal.
                'El último dato de MAGyP y los próximos remates de invernada de esta página son gratis y van a seguir siéndolo.'
              : 'El precio del día, la variación semanal y la alerta de zona de venta de esta página son gratis y van a seguir siéndolo.'
          }
        />

        {/* Serie histórica 20 años en USD (solo novillos/novillitos) */}
        {(categoria === 'novillos' || categoria === 'novillitos') && (
          <Link
            href="/mercado/novillo-historico"
            className="terminal-panel mb-6 block px-panel py-4 hover:border-sky-500/40 transition-colors group"
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm text-zinc-200 group-hover:text-sky-300 transition-colors">
                  El novillo en dólares: 20 años de historia →
                </p>
                <p className="text-xxs text-zinc-500 mt-0.5">
                  Serie diaria del Novillito 401/420 desde 2006, en USD oficial y blue. Gráficos y API.
                </p>
              </div>
              <span className="text-sky-400 text-xl font-mono shrink-0" aria-hidden="true">↗</span>
            </div>
          </Link>
        )}

        {/* Por calidad: cada sub-categoría del MAG tiene su página y solo se llegaba por el sitemap. */}
        {getQualitySegments().some((q) => q.categoria === categoria) && (
          <nav className="terminal-panel mb-6" aria-label={`Precio del ${c.singular} por calidad`}>
            <div className="terminal-panel-header">Precio del {c.singular} por calidad</div>
            <div className="divide-y divide-terminal-border">
              {getQualitySegments()
                .filter((q) => q.categoria === categoria)
                .map((q) => (
                  <Link
                    key={q.segmento}
                    href={`/precios/${q.categoria}/calidad/${q.segmento}`}
                    className="px-panel py-3 flex items-center justify-between hover:bg-zinc-900/50 transition-colors"
                  >
                    <span className="text-zinc-300 text-data">{q.label.includes(' ') ? q.label.slice(q.label.indexOf(' ') + 1) : q.label}</span>
                    <span className="text-zinc-400 font-terminal tabular-nums text-data">${fmt(Math.round(q.avgPrice))} /kg</span>
                  </Link>
                ))}
            </div>
          </nav>
        )}

        {/* Otras categorías */}
        <div className="terminal-panel mb-6">
          <div className="terminal-panel-header">Otras categorías</div>
          <div className="divide-y divide-terminal-border">
            {others.map((o) => (
              <Link
                key={o.slug}
                href={`/precios/${o.slug}`}
                className="px-panel py-3 flex items-center justify-between hover:bg-zinc-900/50 transition-colors"
              >
                <span className="text-zinc-300 text-data">{o.label}</span>
                <span className="text-zinc-400 font-terminal tabular-nums text-data">
                  ${fmt(o.price)} /kg
                </span>
              </Link>
            ))}
          </div>
        </div>

        {/* Comparar precios — de-orphans /precios/comparar + drill-down */}
        <div className="terminal-panel mb-6">
          <div className="terminal-panel-header">Comparar precio del {c.singular}</div>
          <div className="px-panel py-4 flex flex-wrap gap-2">
            {others.map((o) => {
              const ia = ALL_CATEGORIES.indexOf(categoria as CategorySlug)
              const io = ALL_CATEGORIES.indexOf(o.slug as CategorySlug)
              const par = ia < io ? `${categoria}-vs-${o.slug}` : `${o.slug}-vs-${categoria}`
              return (
                <Link
                  key={o.slug}
                  href={`/precios/comparar/${par}`}
                  className="text-xxs font-terminal px-3 py-1.5 rounded border border-terminal-border bg-terminal-panel text-zinc-300 hover:border-sky-500/40 hover:text-accent-bright transition-colors"
                >
                  {c.title} vs {o.label}
                </Link>
              )
            })}
          </div>
        </div>

        <PriceCTA />

        {/* FAQ visible */}
        <div className="terminal-panel mb-6">
          <div className="terminal-panel-header">Preguntas frecuentes</div>
          <div className="px-panel py-4 space-y-4 text-data">
            {faqItems.map((f, i) => (
              <div
                key={f.question}
                className={i === 0 ? '' : 'border-t border-terminal-border pt-4'}
              >
                <p className="text-zinc-300 mb-1">{f.question}</p>
                <p className="text-zinc-500 leading-relaxed">{f.answer}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="text-zinc-600 text-xxs text-center">
          {esTernero
            ? `Fuente: ${T.observado ? `MAGyP (Entre Surcos y Corrales), promedio de ${mesLargo(T.mes)}` : `estimación propia sobre el INMAG (${T.metodo})`} · `
            : 'Fuente: INMAG (Mercado Agroganadero de Buenos Aires) · '}
          Actualizado el {lastUpdate} ·{' '}
          <Link href={`/vr${PRECIO_A_VR[categoria] ? `/${PRECIO_A_VR[categoria]}` : ''}`} className="text-zinc-500 hover:text-zinc-300 underline-offset-2 hover:underline">
            Lo que realmente se pagó
          </Link>
          {' · '}
          <Link href="/mercado" className="text-zinc-500 hover:text-zinc-300 underline-offset-2 hover:underline">
            Ver todas las cotizaciones
          </Link>
        </p>
      </div>
    </>
  )
}
