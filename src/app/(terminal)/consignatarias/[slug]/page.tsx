import { Metadata } from 'next'
import { notFound, permanentRedirect } from 'next/navigation'
import {
  isProvinceSlug,
  provinceMetadata,
  ProvinceView,
} from '../_views/ProvinceView'

import { mergedSlugStaticParams } from '../_views/sluglist'
import rematesData from '@/lib/data/remates.json'
import marketData from '@/lib/data/market-prices.json'
import existenciasData from '@/lib/data/existencias-bovinas.json'
import consignatariasRegistry from '@/lib/data/consignatarias.json'
import type { Auction } from '@/lib/db/schema'
import {
  getCanonicalSlug,
  getProfile,
  isNonConsignataria,
  getAuctionsForProfile,
  synthesizeProfile,
} from '@/lib/data/consignataria-slugs'
import { getConsignatariaProfile, getRelatedConsignatarias } from '@/lib/dal/consignatarias'
import { getMergedAuctionsForConsignataria, OWNER_ID_OFFSET } from '@/lib/dal/auctions'
import { getApprovedReviewsForSlug, getReviewStatsForSlug } from '@/lib/dal/reviews'
import { getEntityTier } from '@/lib/features'
import { getFeaturedSlugs } from '@/lib/featured'
import { createServiceClient } from '@/lib/supabase'
import { BreadcrumbSchema, LocalBusinessSchema, EventSchema, VideoObjectSchema, DatasetSchema, FAQPageSchema } from '@/components/seo/JsonLd'
import { FaqList } from '@/components/seo/FaqList'
import { ObservedPricesSection, getLatestRemate } from '@/components/consignataria/ObservedPricesSection'
import youtubeChannelsData from '@/lib/data/youtube-channels.json'
import consignatariaResources from '@/lib/data/consignataria-resources.json'
import { getProfileSEO } from '@/lib/data/profile-seo'
import { getRematesEspecialesForSlug } from '@/lib/data/remates-especiales'
import ConsignatariaProfileClient from './ConsignatariaProfileClient'
import { getDemandaFicha, VENTANA_DIAS } from '@/lib/demanda-fichas'
import LiveRemateFichaStrip from '@/components/LiveRemateFichaStrip'
import SubscribeStrip from '@/components/SubscribeStrip'
import { MediosPagoSection } from '@/components/consignataria/MediosPagoSection'
import LoginGate from '@/components/LoginGate'
import type { YouTubeChannelData } from './ConsignatariaProfileClient'
import type { ConsignatariaVideo } from '@/components/video/VideoGallery'
import { getChannelForSlug } from '@/lib/youtube-live'
import { proximoRemateMeta } from '@/lib/consignatarias/proximo-remate'

/* ------------------------------------------------------------------ */
/*  MAG ENTRY DATA from market-prices.json                             */
/* ------------------------------------------------------------------ */

export interface MagEntryData {
  magId: string
  totalCabezas: number
  entries: Array<{
    remitente: string
    localidad: string
    provincia: string
    cabezas: number
  }>
  period: string
}

// Cost optimization: static at build time (no ISR, rebuild on deploy)
export const revalidate = false
// Allow dynamic rendering for slugs not in generateStaticParams output.
// Profile slugs are merged in but Next 15 has a quirk with sibling
// generateStaticParams overlap — falling back to dynamic for safety.
export const dynamicParams = true

const auctions = rematesData as Auction[]

/* ------------------------------------------------------------------ */
/*  CUIT lookup + formatting (navegacional/CUIT search intent)         */
/* ------------------------------------------------------------------ */

// Normaliza un nombre de firma para matchear contra el registro (mayúsculas,
// puntuación y acentos aparte). "Colombo y Colombo SA" -> "colomboycolombosa".
const normalizeFirmName = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]/g, '')

// Índice CUIT por nombre normalizado, derivado de consignatarias.json (registro
// MAG). Best-effort: sólo las firmas presentes en el registro reciben CUIT; el
// resto queda en null (no se inventa el dato).
const CUIT_BY_NAME: Record<string, string> = (() => {
  const map: Record<string, string> = {}
  for (const r of consignatariasRegistry as Array<{ name?: string; cuit?: string }>) {
    if (r?.name && r?.cuit) map[normalizeFirmName(r.name)] = r.cuit
  }
  return map
})()

function lookupCuit(displayName: string): string | null {
  return CUIT_BY_NAME[normalizeFirmName(displayName)] ?? null
}

// Formatea 11 dígitos como XX-XXXXXXXX-X. Entrada ya formateada o atípica pasa igual.
function formatCuit(cuit: string): string {
  const digits = cuit.replace(/\D/g, '')
  if (digits.length !== 11) return cuit
  return `${digits.slice(0, 2)}-${digits.slice(2, 10)}-${digits.slice(10)}`
}

/**
 * Resolve a URL slug to render under. Curated slugs resolve to their canonical;
 * an unregistered consignataria that still has remates resolves to its own slug
 * (so it renders a synthesized profile instead of 404). Returns null only when
 * the slug is unknown everywhere.
 */
function resolveConsignatariaSlug(slug: string): string | null {
  const canonical = getCanonicalSlug(slug)
  if (canonical) return canonical
  // Un remate suelto sintetiza su ficha — salvo que el "organizador" sea un
  // predio/institución (Sociedad Rural, expo, organismo): esos no son
  // consignatarias y no deben tener ficha (→ notFound).
  const match = auctions.find(a => a.consignatariaSlug === slug)
  if (match && !isNonConsignataria(match.consignatariaName)) return slug
  return null
}

/** Curated profile, or a minimal profile synthesized from the remate data. */
function getOrSynthesizeProfile(canonical: string) {
  const curated = getProfile(canonical)
  if (curated) return curated
  const match = auctions.find(a => a.consignatariaSlug === canonical)
  return match ? synthesizeProfile(canonical, match.consignatariaName) : null
}

/* ------------------------------------------------------------------ */
/*  AUCTION RESULTS from Supabase                                      */
/* ------------------------------------------------------------------ */

export interface AuctionResult {
  id: number
  auction_date: string
  auction_title: string
  total_heads_sold: number | null
  average_price: number | null
  max_price: number | null
  location: string | null
}

// Promise.race timeout helper — supabase calls in this page were hanging
// production renders 30+s. 4s cap forces a fast static-only fallback when
// the network leg misbehaves.
function withTimeout<T>(p: Promise<T>, ms: number, fallback: T): Promise<T> {
  return Promise.race<T>([
    p,
    new Promise<T>((resolve) => setTimeout(() => resolve(fallback), ms)),
  ])
}

async function fetchAuctionResults(slug: string): Promise<AuctionResult[]> {
  try {
    const service = createServiceClient()
    if (!service) return []

    const query = service
      .from('auction_results')
      .select('id, auction_date, auction_title, total_heads_sold, average_price, max_price, location')
      .eq('consignataria_slug', slug)
      .order('auction_date', { ascending: false })
      .limit(20)

    const { data } = await withTimeout(query as unknown as Promise<{ data: AuctionResult[] | null }>, 4000, { data: null })
    return (data as AuctionResult[]) || []
  } catch {
    return []
  }
}

/* ------------------------------------------------------------------ */
/*  VIDEO GALLERY from Supabase                                        */
/* ------------------------------------------------------------------ */

async function fetchConsignatariaVideos(slug: string): Promise<ConsignatariaVideo[]> {
  try {
    const service = createServiceClient()
    if (!service) return []

    const consigQuery = service
      .from('consignatarias')
      .select('id')
      .eq('canonical_slug', slug)
      .maybeSingle()
    const { data: consignataria } = await withTimeout(
      consigQuery as unknown as Promise<{ data: { id: number } | null }>,
      4000,
      { data: null },
    )
    if (!consignataria) return []

    const videosQuery = service
      .from('consignataria_videos')
      .select('id, youtube_video_id, title, description, video_type, published_at, thumbnail_url, duration_seconds, view_count, is_featured')
      .eq('consignataria_id', String(consignataria.id))
      .order('is_featured', { ascending: false })
      .order('published_at', { ascending: false })
      .limit(12)

    const { data: videos } = await withTimeout(
      videosQuery as unknown as Promise<{ data: ConsignatariaVideo[] | null }>,
      4000,
      { data: null },
    )
    return (videos as ConsignatariaVideo[]) || []
  } catch {
    return []
  }
}

/* ------------------------------------------------------------------ */
/*  STATIC PARAMS  (~70 pages)                                         */
/* ------------------------------------------------------------------ */

export function generateStaticParams() {
  return mergedSlugStaticParams()
}

/* ------------------------------------------------------------------ */
/*  METADATA                                                           */
/* ------------------------------------------------------------------ */

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params

  // Province branch — slug is a known argentine province
  if (isProvinceSlug(slug)) {
    const meta = await provinceMetadata(slug)
    return meta ?? {}
  }

  // Slug inexistente: noindex explícito (el componente hace notFound()). Evita
  // heredar el 'index, follow' del layout y que quede un robots contradictorio.
  const noIndexMeta = { title: 'Consignataria no encontrada', robots: { index: false, follow: false } }
  const canonical = resolveConsignatariaSlug(slug)
  if (!canonical) return noIndexMeta

  const profile = getOrSynthesizeProfile(canonical)
  if (!profile) return noIndexMeta

  const profileAuctions = getAuctionsForProfile(auctions, canonical)
  const upcoming = profileAuctions.filter(a => a.date >= new Date().toISOString().slice(0, 10)).length
  const provinces = [...new Set(profileAuctions.map(a => a.province))]

  // Check for profile-specific SEO enhancements (top traffic profiles)
  const customSEO = getProfileSEO(canonical)

  // Provinces come uppercase from the data; title-case for display.
  const titleCaseProv = (s: string) =>
    s
      .toLowerCase()
      .split(' ')
      .map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1) : w))
      .join(' ')
  const primaryProvince = provinces.filter(Boolean)[0]
  const geo = primaryProvince ? ` en ${titleCaseProv(primaryProvince)}` : ''

  // Non-custom branch targets both query intents for a consignataria: "<marca> remates" and
  // "precio hacienda <marca>". Dropped geo from the title to avoid truncation on long names
  // (geo stays in the description for local intent). customSEO branch (top profiles) intact.
  // Firmas que transmiten por YouTube (17-10-2026): la gente busca "remate <marca> en
  // vivo" (Reggi: 112 apariciones en 90 días por "reggi y cia remate hoy en vivo" y
  // "remate reggi en vivo") y la ficha no lo decía en el título. Si tiene canal, lo dice.
  const tieneCanal = !!getChannelForSlug(canonical)

  // Próximo remate en el snippet (21-10-2026). GSC 19-09 → 16-10: las fichas suman 14.186
  // impresiones con CTR 1,64 % en posición 7,0, y casi todo es la búsqueda de la marca
  // ("jauregui lorda" 324 impr, "gananor pujol" 257, "mondino remates" 226, "pedro noel irey"
  // 402 — todas con CERO clics). Arriba está el sitio de la firma; lo que nosotros tenemos y
  // ese resultado no muestra es CUÁNDO y DÓNDE es el próximo remate. Sale de remates.json (el
  // scrape diario que redeploya el sitio), así que la fecha se renueva sola; si la firma no
  // tiene remate programado, el título queda como estaba.
  const proximo = proximoRemateMeta(profileAuctions)
  const tituloProximo = proximo
    ? `${profile.displayName}: próximo remate ${proximo.fecha}${proximo.lugar && profile.displayName.length <= 24 ? ` en ${proximo.lugar}` : ''}`
    : null
  const title = customSEO
    ? `${profile.displayName} — ${customSEO.titleSuffix}`
    : tieneCanal
      ? `${profile.displayName}: Remates en Vivo, Fechas y Precios`
      : tituloProximo ?? `${profile.displayName}: Precios y Remates de Hacienda`

  // CUIT desde el registro MAG (consignatarias.json). Cuando existe, se añade a
  // la description para capturar además la búsqueda por CUIT crudo de la firma.
  const cuit = lookupCuit(profile.displayName)

  const lineaProximo = proximo
    ? `Próximo remate: ${proximo.fecha}${proximo.lugar ? ` en ${proximo.lugar}` : ''}${proximo.tipo ? ` (${proximo.tipo})` : ''}. `
    : ''
  const description = customSEO?.description
    || `${lineaProximo}${tieneCanal ? 'Remates en vivo por YouTube, fechas y ' : 'Remates y '}precios de hacienda de ${profile.displayName}${geo}. ${profileAuctions.length} remates registrados${upcoming > 0 ? `, ${upcoming} próximos` : ''}. Cotizaciones por categoría actualizadas tras cada remate.${cuit ? ` CUIT ${formatCuit(cuit)}.` : ''}`

  // Thin profiles (0–1 remates, no SEO enhancement) have too little unique
  // content to index — keep them crawlable/followable but out of the index.
  // 17-10-2026: una firma PRO nunca va noindex — paga por estar lista para
  // buscadores y respuestas de IA, aunque todavía tenga pocos remates cargados.
  // El sitemap aplica la misma excepción (src/app/sitemap.ts).
  const thin = profileAuctions.length < 2 && !customSEO && !(await getFeaturedSlugs()).has(canonical)

  return {
    // El template agrega " | Consignatarias" (17 caracteres): con el próximo remate el
    // título puede pasar de ~60 y Google lo cortaría justo en el lugar.
    title: title.length > 44 ? { absolute: title } : title,
    description,
    keywords: customSEO?.keywords,
    openGraph: {
      title: `${profile.displayName}`,
      description,
      url: `https://www.consignatarias.com.ar/consignatarias/${canonical}`,
      type: 'website',
    },
    alternates: {
      canonical: `https://www.consignatarias.com.ar/consignatarias/${canonical}`,
    },
    ...(thin && { robots: { index: false, follow: true } }),
  }
}

/* ------------------------------------------------------------------ */
/*  PAGE                                                               */
/* ------------------------------------------------------------------ */

export default async function ConsignatariaProfilePage({ params }: Props) {
  const { slug } = await params

  // Province branch — render province directory view
  if (isProvinceSlug(slug)) {
    return <ProvinceView provincia={slug} />
  }

  // Unknown slug (no curated mapping and no remates) → 404
  const canonical = resolveConsignatariaSlug(slug)
  if (!canonical) notFound()

  // Non-canonical slug → 301 redirect (synthesized slugs resolve to themselves,
  // so this only fires for curated variant slugs).
  if (slug !== canonical) {
    permanentRedirect(`/consignatarias/${canonical}`)
  }

  // Always render: fall back to the static (in-repo) profile when Supabase
  // is unavailable or slow. Avoids triggering notFound() at build time and
  // losing the prerendered HTML for the slug. Uncurated consignatarias with
  // remates get a minimal synthesized profile here.
  const staticFallback = getOrSynthesizeProfile(canonical)
  if (!staticFallback) notFound()
  const enriched = await withTimeout(
    getConsignatariaProfile(canonical),
    4500,
    null,
  )
  const enrichedProfile =
    enriched ?? {
      ...staticFallback,
      verified: false,
      featured: false,
    }

  const [tier, auctionResults, videos, relatedConsignatarias, reviewsAndStats] = await Promise.all([
    withTimeout(getEntityTier('consignataria', canonical), 3500, 'free' as const),
    fetchAuctionResults(canonical),
    fetchConsignatariaVideos(canonical),
    withTimeout(getRelatedConsignatarias(canonical, enrichedProfile.province, 4), 3500, []),
    withTimeout(
      Promise.all([getApprovedReviewsForSlug(canonical, 10), getReviewStatsForSlug(canonical)]).then(
        ([reviews, stats]) => ({ reviews, stats }),
      ),
      3500,
      { reviews: [], stats: { count: 0, avgRating: null } },
    ),
  ])

  // Agenda completa: lo scrapeado + lo que cargó la firma. El merge vive en
  // `lib/dal/auctions` para que TODAS las superficies vean lo mismo — antes estaba
  // escrito acá nomás, así que el remate cargado por el dueño salía en su perfil y
  // en ningún otro lado.
  //
  // Dos cambios respecto de la versión inline: el dedup compara fecha+localidad en
  // vez de fecha+título (el scraper y el dueño casi nunca escriben el mismo título,
  // así que el dedup viejo casi nunca disparaba y la página mostraba el remate dos
  // veces), y cuando coinciden gana el del dueño, que conoce la hora, las cabezas y
  // el catálogo mejor que nuestro parser.
  const scrapedAuctions = getAuctionsForProfile(auctions, canonical)
  const profileAuctions = await withTimeout(
    getMergedAuctionsForConsignataria(
      createServiceClient(),
      canonical,
      enrichedProfile.displayName,
      scrapedAuctions,
    ),
    3500,
    scrapedAuctions,
  )

  // Derive location info from auctions
  const provinces = [...new Set(profileAuctions.map(a => a.province).filter(Boolean))]
  const primaryProvince = enrichedProfile.province || provinces[0] || 'Argentina'
  const cities = [...new Set(profileAuctions.map(a => (a.location || '').split(',')[0].trim()).filter(Boolean))]
  const primaryCity = enrichedProfile.location || cities[0] || ''

  // Next upcoming auctions for structured data
  const today = new Date().toISOString().slice(0, 10)
  const upcomingAuctions = profileAuctions
    .filter(a => a.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 5)

  // Server-rendered overview (the interactive calendar below is client-only, so
  // this gives the crawled HTML real, per-consignataria-unique content).
  const upcomingCount = profileAuctions.filter(a => a.date >= today).length
  const tipos = [...new Set(profileAuctions.map(a => a.type).filter(Boolean))]
  const provincesList = provinces.length ? provinces.join(', ') : primaryProvince
  // CUIT: preferir el enriquecido (DB) y caer al registro MAG por nombre.
  const bodyCuit = enrichedProfile.cuit || lookupCuit(enrichedProfile.displayName)
  const consigSummary =
    `${enrichedProfile.displayName} es una consignataria de hacienda${bodyCuit ? `, CUIT ${formatCuit(bodyCuit)},` : ''} con ${profileAuctions.length} ${profileAuctions.length === 1 ? 'remate registrado' : 'remates registrados'} en consignatarias.com.ar` +
    (upcomingCount > 0 ? `, ${upcomingCount} ${upcomingCount === 1 ? 'próximo' : 'próximos'}` : '') +
    `. Opera en ${provinces.length > 1 ? `${provinces.length} provincias (${provincesList})` : provincesList}` +
    (tipos.length ? `, con remates de ${tipos.join(', ')}` : '') +
    `${primaryCity ? `. Base de operaciones: ${primaryCity}` : ''}.`
  const consigExistencias = (existenciasData as unknown as Record<string, { total: number; year: number }>)[(primaryProvince || '').toUpperCase()] ?? null
  const serverUpcoming = profileAuctions
    .filter(a => a.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 3)

  // Datos de contacto de la firma para el LocalBusiness (solo lo que exista y sea
  // válido: el sitio tiene que ser http(s), el logo se pasa a URL absoluta).
  const contacto = enrichedProfile as { phone?: string | null; website?: string | null; logoUrl?: string | null }
  const firmaPhone = contacto.phone?.trim() || undefined
  const firmaWebsite = contacto.website && /^https?:\/\/\S+$/i.test(contacto.website.trim()) ? contacto.website.trim() : undefined
  const firmaLogo = contacto.logoUrl
    ? contacto.logoUrl.startsWith('/')
      ? `https://www.consignatarias.com.ar${contacto.logoUrl}`
      : /^https?:\/\//i.test(contacto.logoUrl)
        ? contacto.logoUrl
        : undefined
    : undefined

  // Observed prices reported by the firm for its latest auction (named source).
  const latestRemate = getLatestRemate(canonical)
  const observedFaq = latestRemate
    ? (() => {
        const { fuente, remate } = latestRemate
        const fmt = (n: number) => `$${n.toLocaleString('es-AR')}`
        const items: { question: string; answer: string }[] = []
        const ternero = remate.categorias.find((c) => c.label.toLowerCase().startsWith('terneros'))
        if (ternero) {
          const mid = Math.round((ternero.min + ternero.max) / 2)
          items.push({
            question: `¿A cuánto se vendió el ternero en ${remate.plaza}, ${remate.provincia}?`,
            answer: `En el remate del ${remate.fecha} de ${fuente} (${remate.feria || remate.plaza}, ${remate.provincia}), el ternero de invernada hasta 200 kg se operó entre ${fmt(ternero.min)} y ${fmt(ternero.max)} por kilo vivo (punto medio ${fmt(mid)}/kg).`,
          })
        }
        items.push({
          question: `¿Qué precios tuvo el remate de ${fuente}?`,
          answer:
            `Precios $/kg vivo observados en el remate del ${remate.fecha} (${remate.plaza}, ${remate.provincia}): ` +
            remate.categorias
              .map((c) => `${c.label} ${fmt(c.min)}–${fmt(c.max)}`)
              .join('; ') +
            `. Fuente: ${fuente}.`,
        })
        return items
      })()
    : []

  // Remates especiales (cabañas/expositores premium) operados por esta firma.
  // Config-driven y reusable: se siembra en remates-especiales.json. El remate
  // normal ya vive en el cronograma (matcheado por slug + fecha); acá sólo se
  // pasa el destaque premium.
  const rematesEspeciales = getRematesEspecialesForSlug(canonical)

  // Resumen liviano de precios del último remate → tarjeta "Últimos precios" del hero.
  const latestRemateSummary = latestRemate
    ? {
        fuente: latestRemate.fuente,
        fecha: latestRemate.remate.fecha,
        top: latestRemate.remate.categorias.slice(0, 3).map((c) => ({
          label: c.label,
          mid: Math.round((c.min + c.max) / 2),
        })),
      }
    : null

  return (
    <>
      {/* Structured Data */}
      <BreadcrumbSchema
        items={[
          { name: 'Inicio', url: 'https://www.consignatarias.com.ar' },
          { name: 'Consignatarias', url: 'https://www.consignatarias.com.ar/consignatarias' },
          { name: enrichedProfile.displayName, url: `https://www.consignatarias.com.ar/consignatarias/${canonical}` },
        ]}
      />
      {/* Un solo nodo por la firma: LocalBusiness (subtipo de Organization) con el
          CUIT como identifier — señal de autoridad para la query de marca. Antes
          se emitían LocalBusiness + Organization por la misma entidad (nodos
          duplicados); ahora unificado. */}
      <LocalBusinessSchema
        name={enrichedProfile.displayName}
        description={enrichedProfile.description || `Consignataria de hacienda. ${profileAuctions.length} remates programados en ${provinces.join(', ')}.`}
        address={{
          addressLocality: primaryCity,
          // 'Argentina' es el fallback sin dato: no es una provincia.
          addressRegion: primaryProvince !== 'Argentina' ? primaryProvince : undefined,
        }}
        url={`https://www.consignatarias.com.ar/consignatarias/${canonical}`}
        // El logo de la firma si lo tiene; si no, la og del sitio.
        image={firmaLogo ?? 'https://www.consignatarias.com.ar/og-image.png'}
        logo={firmaLogo}
        telephone={firmaPhone}
        sameAs={[firmaWebsite]}
        areaServed={primaryProvince}
        cuit={bodyCuit ? formatCuit(bodyCuit) : undefined}
      />
      {/* Un Event por remate próximo, con la URL de SU ficha (antes todos apuntaban
          al perfil). Los cargados por la firma desde su panel no tienen ficha. */}
      {upcomingAuctions.map(auction => (
        <EventSchema
          key={auction.id}
          remate={auction}
          url={auction.id >= OWNER_ID_OFFSET ? null : undefined}
          organizerUrl={`https://www.consignatarias.com.ar/consignatarias/${canonical}`}
        />
      ))}
      {/* VideoObject de las transmisiones (solo con ID de video real). */}
      {upcomingAuctions
        .filter(a => a.youtubeUrl)
        .slice(0, 3)
        .map(auction => (
          <VideoObjectSchema
            key={`video-${auction.id}`}
            name={`${auction.title} — Remate en Vivo`}
            description={`Transmisión del remate ganadero ${auction.title} organizado por ${enrichedProfile.displayName}. ${auction.description || ''}`.trim()}
            youtubeUrl={auction.youtubeUrl}
            date={auction.date}
            time={auction.time}
            publisherName={enrichedProfile.displayName}
          />
        ))}

      {/* Remate en vivo de ESTA firma — solo renderiza si hay sesión activa
          con su slug (client-side, polling; no afecta el SSG de la ficha). */}
      <LiveRemateFichaStrip slug={canonical} />

      {/* Ficha interactiva — encabeza la página: lo primero que ve el productor
          es la identidad (logo + nombre grande) y los 3 jobs, no un bloque de texto. */}
      <ConsignatariaProfileClient
        demanda={getDemandaFicha('consignataria', canonical)}
        ventanaDias={VENTANA_DIAS}
        profile={enrichedProfile}
        auctions={profileAuctions}
        tier={tier}
        auctionResults={auctionResults}
        youtubeChannel={(youtubeChannelsData as Record<string, YouTubeChannelData>)[canonical]}
        videos={videos}
        relatedConsignatarias={relatedConsignatarias}
        reviews={reviewsAndStats.reviews}
        reviewStats={reviewsAndStats.stats}
        externalResources={(consignatariaResources as Record<string, { displayName: string; resources: Array<{ type: string; label: string; url: string; description?: string }> }>)[canonical]?.resources}
        magEntry={(marketData as { auctionDayEntries?: { consignatarias: Record<string, MagEntryData> } }).auctionDayEntries?.consignatarias?.[canonical]}
        latestRemateSummary={latestRemateSummary}
        rematesEspeciales={rematesEspeciales}
        mediosPagoSlot={
          <div key="medios-pago" className="max-w-6xl mx-auto px-4">
            <LoginGate feature="Los medios de pago" minHeight={140} redirectTo={`/consignatarias/${canonical}`}>
            <MediosPagoSection
              mediosPago={enrichedProfile.mediosPago || []}
              consignatariaName={enrichedProfile.displayName}
            />
            </LoginGate>
          </div>
        }
      />

      {/* Observed prices reported by the firm (named source, citable). */}
      {latestRemate && (
        <>
          <DatasetSchema
            name={`Precios de hacienda — ${latestRemate.fuente}, remate ${latestRemate.remate.fecha}`}
            description={`Precios $/kg vivo por categoría observados en el remate de ${latestRemate.fuente} en ${latestRemate.remate.plaza}, ${latestRemate.remate.provincia} (${latestRemate.remate.fecha}). Fuente: ${latestRemate.fuente}.`}
            url={`https://www.consignatarias.com.ar/consignatarias/${canonical}#precios-observados`}
            keywords={['precio hacienda', latestRemate.remate.provincia, latestRemate.remate.plaza, 'precio ternero', 'precio novillo', 'remate ganadero']}
            dateModified={latestRemate.remate.fecha}
            temporalCoverage={latestRemate.remate.fecha}
            spatialCoverage={`${latestRemate.remate.plaza}, ${latestRemate.remate.provincia}`}
            // Los precios los declara la firma: es su dato, no una compilación nuestra.
            license={null}
            fuente={{
              name: latestRemate.fuente,
              url: firmaWebsite ?? `https://www.consignatarias.com.ar/consignatarias/${canonical}`,
            }}
          />
          {observedFaq.length > 0 && <FAQPageSchema items={observedFaq} />}
          <ObservedPricesSection slug={canonical} />
          {observedFaq.length > 0 && (
            <div className="max-w-6xl mx-auto px-4 pt-4">
              <FaqList
                items={observedFaq}
                titulo={`Preguntas sobre el remate de ${latestRemate.fuente}`}
                id="preguntas-precios-observados"
              />
            </div>
          )}
        </>
      )}

      {/* Perfil — resumen citable + contexto. Server-rendered (SEO); va debajo de la
          ficha interactiva, que ya encabeza con identidad y próximos remates. */}
      <section className="max-w-6xl mx-auto px-2 sm:px-4 pb-3">
        <div className="terminal-panel mt-px">
          <div className="terminal-panel-header text-zinc-200 text-label tracking-widest">PERFIL</div>
          <div className="px-panel py-3 space-y-3">
            <p className="text-data text-zinc-300 leading-relaxed">{consigSummary}</p>
            {consigExistencias && (
              <p className="text-xxs font-terminal text-zinc-500">
                Existencias bovinas en {primaryProvince}:{' '}
                <span className="text-zinc-300 tabular-nums">{consigExistencias.total.toLocaleString('es-AR')}</span> cabezas
                <span className="text-zinc-600"> · SENASA {consigExistencias.year}</span>
              </p>
            )}
            {serverUpcoming.length > 0 && (
              <div className="pt-3 border-t border-terminal-border">
                <h2 className="text-xxs font-terminal text-zinc-500 uppercase tracking-widest mb-2">
                  Próximos remates de {enrichedProfile.displayName}
                </h2>
                <ul className="space-y-1 text-data text-zinc-400 font-terminal">
                  {serverUpcoming.map((a, i) => (
                    <li key={`${a.date}-${i}`} className="flex items-baseline gap-2">
                      <span className="text-accent" aria-hidden>—</span>
                      <span>
                        <span className="text-zinc-300 tabular-nums">{a.date}</span>
                        {' · '}{a.title}
                        {(a.location || '').split(',')[0].trim() ? ` · ${(a.location || '').split(',')[0].trim()}` : ''}
                        {a.province ? `, ${a.province}` : ''}
                      </span>
                    </li>
                  ))}
                </ul>
                {upcomingCount > 3 && (
                  <p className="text-xxs text-zinc-500 mt-2">
                    +{upcomingCount - 3} {upcomingCount - 3 === 1 ? 'remate más' : 'remates más'} en el cronograma completo, más arriba.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Captura — el visitante que llega a un perfil sigue una firma; acá le
          ofrecemos el mercado entero (El Corredor, entrega instantánea). */}
      <section className="max-w-6xl mx-auto px-2 sm:px-4 pb-6">
        <SubscribeStrip
          mode="corredor"
          channel="perfil-consignataria"
          title="El mercado, no solo esta firma"
          body={`Seguís a ${enrichedProfile.displayName}. Recibí además El Corredor: el cierre mensual de todo el mercado bovino argentino —INMAG en USD reales, 18 categorías del MAG y la lectura del ciclo— en tu correo.`}
          cta="Recibir El Corredor"
        />
      </section>
    </>
  )
}
