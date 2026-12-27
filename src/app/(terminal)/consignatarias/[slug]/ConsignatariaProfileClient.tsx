'use client'

import { CONDICION_PRO_CONSIGNATARIA, PRO_CONSIGNATARIA, enlaceMuestraPro } from '@/lib/pro-consignataria'
import { useMemo, useEffect, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import type { Auction } from '@/lib/db/schema'
import type { EnrichedProfile } from '@/lib/dal/consignatarias'
import type { PublicReview } from '@/lib/dal/reviews'
import ReviewsPanel from './ReviewsPanel'
import type { EntityTier } from '@/lib/features'
import type { AuctionResult } from './page'
import FeatureGate from '@/components/FeatureGate'
import ContactlessLeadForm from '@/components/ContactlessLeadForm'
import HaciendaLeadCorto from '@/components/leads/HaciendaLeadCorto'
import { provinciaParaFormulario, zonaParaFormulario, sourceDePagina } from '@/lib/leads/contexto-pagina'
import LoginGate from '@/components/LoginGate'
import { normalizeUrl } from '@/lib/utils/url'
import { remateAnchor, remateHref } from '@/lib/remates-enlaces'
import { resolveYoutubeUrl } from '@/lib/youtube-live'
import { resolverStream } from '@/lib/streams'
import StreamWall, { type StreamItem } from '@/components/remates/StreamWall'
import { trackProfileView, trackOutboundClick, trackClaimCTA, trackValueEvent, trackWhatsAppClick } from '@/lib/analytics'
import { requestAccountNudge } from '@/lib/account-nudge'
import {
  TYPE_COLORS,
  TYPE_LABELS,
  TYPE_LABELS_SHORT,
  CAT_LABELS,
  CAT_CODES,
  MONTH_NAMES,
  MONTH_FULL,
  formatDateShort,
  getCity,
  getProvinceCode,
  getEffectiveToday,
  getEffectiveStatus,
  getRealToday,
} from '@/lib/ui/tokens'
import CountdownBadge from '@/components/CountdownBadge'
import ProBadge, { VerifiedBadge } from '@/components/badges/ProBadge'
import ProRemateVideo from '@/components/pro/ProRemateVideo'
import { MemolaBridge } from '@/components/MemolaBridge'
import { Badge, Stat, DataTable, type DataColumn } from '@/components/ui'
import { FollowButton } from '@/components/ui/FollowButton'
import { SEMANTIC_HEX } from '@/lib/ui/tokens'
import VideoGallery, { type ConsignatariaVideo } from '@/components/video/VideoGallery'
import { Accordion } from './_wave2/Accordion'
import { StickyBar } from './_wave2/StickyBar'
import { getIdentityColor } from '@/lib/data/logo-map'
import IdentityMark from '@/components/consignataria/IdentityMark'
import RemateEspecialDestaque from '@/components/consignataria/RemateEspecialDestaque'
import { type RemateEspecial, findRemateEspecial } from '@/lib/data/remates-especiales'
// DteCTA removed - not relevant for consignatarias viewing their profile
import type { RelatedConsignataria } from '@/lib/dal/consignatarias'
import type { MagEntryData } from './page'

/* ------------------------------------------------------------------ */
/*  (El cálculo de completitud del perfil se movió al flujo de /verificar —          */
/*  la barra ya no se muestra en la ficha pública: era ruido para el productor.)     */
/* ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ */
/*  STATUS BADGE                                                       */
/* ------------------------------------------------------------------ */

function StatusBadge({ date, time, today }: { date: string; time: string | null; today: string }) {
  const effectiveStatus = getEffectiveStatus(date, time, today)
  // Relación hoy/mañana contra la fecha REAL de ART (no el `today` shifteado de
  // getEffectiveToday, que corre a mañana después de las 20:00 solo para listar).
  const realToday = getRealToday()
  const isToday = date === realToday
  const t = new Date(`${realToday}T12:00:00`)
  t.setDate(t.getDate() + 1)
  const isTomorrow = date === t.toISOString().slice(0, 10)
  if (effectiveStatus === 'live') {
    return (
      <Badge tone="live" dot className="border-transparent !px-0" title="En vivo">
        EN VIVO
      </Badge>
    )
  }
  if (effectiveStatus === 'completed') {
    return (
      <Badge tone="neutral" dot className="border-transparent !px-0 text-zinc-500" title="Finalizado">
        FINALIZADO
      </Badge>
    )
  }
  const dayLabel = isToday ? 'HOY' : isTomorrow ? 'MAÑANA' : 'PROGRAMADO'
  const scheduledBadge = (
    <span className="inline-flex items-center gap-1.5" role="img" aria-label={dayLabel}>
      <span className={`status-dot ${isToday ? 'bg-positive animate-pulse-live' : 'bg-accent'}`} />
      <span className={`font-terminal text-xxs ${isToday ? 'text-positive' : 'text-accent'}`}>
        {dayLabel}
      </span>
    </span>
  )
  if (isToday && time) {
    return <CountdownBadge auctionDate={date} auctionTime={time} fallback={scheduledBadge} />
  }
  return scheduledBadge
}

/* ------------------------------------------------------------------ */
/*  REMATE COUNTDOWN — cuenta regresiva al próximo remate (días/h/min) */
/* ------------------------------------------------------------------ */
function RemateCountdown({ date, time }: { date: string; time: string | null }) {
  const target = useMemo(() => {
    const [y, mo, d] = date.split('-').map(Number)
    const [h, mi] = (time || '11:00').split(':').map(Number)
    const ART_OFFSET_MS = -3 * 60 * 60 * 1000 // ART = UTC-3, sin DST
    return Date.UTC(y, (mo || 1) - 1, d || 1, h || 11, mi || 0, 0, 0) - ART_OFFSET_MS
  }, [date, time])
  const [now, setNow] = useState<number>(() => target - 1) // SSR-safe: arranca "futuro"
  useEffect(() => {
    setNow(Date.now())
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])
  const diff = Math.floor((target - now) / 1000)
  if (diff <= 0) return null
  let label: string
  if (diff < 3600) {
    label = `en ${Math.floor(diff / 60).toString().padStart(2, '0')}:${(diff % 60).toString().padStart(2, '0')}`
  } else if (diff < 86400) {
    const h = Math.floor(diff / 3600)
    const m = Math.floor((diff % 3600) / 60)
    label = `en ${h} h ${m} min`
  } else {
    const d = Math.floor(diff / 86400)
    const h = Math.floor((diff % 86400) / 3600)
    label = `en ${d} ${d === 1 ? 'día' : 'días'}${h > 0 ? ` ${h} h` : ''}`
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xxs font-terminal tabular-nums text-accent" role="timer">
      <span className="status-dot bg-accent animate-pulse-live" />
      {label}
    </span>
  )
}

/* ------------------------------------------------------------------ */
/*  AUCTION ROW — responsive                                           */
/* ------------------------------------------------------------------ */

/** Subtle expositor badge (logo or name) for remates especiales in listings. */
function ExpositorBadge({ especial }: { especial: RemateEspecial }) {
  if (especial.brandLogo) {
    return (
      <span className="inline-flex items-center h-5 px-1.5 rounded-terminal border border-terminal-border bg-white align-middle" title={`Expositor: ${especial.brand}`}>
        <Image src={especial.brandLogo} alt={especial.brand} width={76} height={16} className="h-4 w-auto object-contain" unoptimized />
      </span>
    )
  }
  return (
    <Badge tone="warning" className="text-[10px] align-middle" title={`Expositor: ${especial.brand}`}>
      {especial.brand}
    </Badge>
  )
}

function ProfileAuctionRow({ auction, today, especial }: { auction: Auction; today: string; especial?: RemateEspecial | null }) {
  const isToday = auction.date === today
  // Link "EN VIVO" via canal mapeado para remates en vivo AHORA sin youtubeUrl directo
  // (el link directo se renderiza aparte abajo). Cubre el caso de varios remates el mismo día.
  const rowLiveChannel = !auction.youtubeUrl && getEffectiveStatus(auction.date, auction.time, today) === 'live'
    ? resolveYoutubeUrl(auction)
    : null
  const isPast = auction.date < today
  const city = getCity(auction.location)
  const sourceUrl = normalizeUrl(auction.sourceUrl)
  const catalogUrl = normalizeUrl(auction.catalogUrl)
  const youtubeUrl = normalizeUrl(auction.youtubeUrl)
  // El remate lleva a su ficha (enlace real, se estira sobre toda la fila); la
  // web de la firma y el catálogo quedan como acciones aparte.
  const ficha = remateHref(auction)
  const anchor = ficha ? remateAnchor(auction) : auction.title
  const titulo = ficha ? (
    <Link
      href={ficha}
      aria-label={anchor}
      title={anchor}
      className="text-data font-terminal text-zinc-200 truncate group-hover:text-accent transition-colors after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
    >
      {auction.title}
    </Link>
  ) : (
    <span className="text-data font-terminal text-zinc-200 truncate" title={auction.title}>
      {auction.title}
    </span>
  )

  return (
    <div
      className={`group relative border-b border-terminal-border transition-colors duration-75 ${
        ficha ? 'hover:bg-zinc-800/50 focus-within:bg-zinc-800/50' : ''
      } ${isToday ? 'bg-positive/[0.02]' : ''} ${isPast ? 'opacity-50' : ''}`}
    >
      {/* --- MOBILE CARD --- */}
      <div className="md:hidden p-3 space-y-1">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className={`text-data tabular-nums font-terminal ${isToday ? 'text-positive font-medium' : 'text-zinc-300'}`}>
              {formatDateShort(auction.date)}
            </span>
            {auction.time && (
              <span className="text-data tabular-nums font-terminal text-zinc-400">{auction.time}</span>
            )}
          </div>
          <StatusBadge date={auction.date} time={auction.time} today={today} />
        </div>
        <div className="flex items-center gap-1.5 min-w-0">
          {titulo}
          {especial && <span className="relative z-[1]"><ExpositorBadge especial={especial} /></span>}
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xxs text-zinc-500">{city}</span>
          <span className="text-xxs text-zinc-500">{auction.province}</span>
          <span className={`terminal-tag ${TYPE_COLORS[auction.type] || 'border-zinc-500 text-zinc-400'} text-[10px]`}>
            {TYPE_LABELS[auction.type] || auction.type.toUpperCase()}
          </span>
          <span className="text-xxs text-zinc-500">{CAT_LABELS[auction.mainCategory]}</span>
          {auction.estimatedHeads != null && (
            <span className="text-data font-terminal tabular-nums text-zinc-400">
              ~{auction.estimatedHeads.toLocaleString('es-AR')} cab
            </span>
          )}
        </div>
        <div className="relative z-[1] flex max-sm:flex-wrap max-sm:[&>a]:flex max-sm:[&>a]:min-h-12 max-sm:[&>a]:items-center items-center gap-3">
          {catalogUrl && (
            <a href={catalogUrl} target="_blank" rel="noopener noreferrer"
              onClick={() => trackOutboundClick(catalogUrl, 'catalog')}
              className="text-xxs font-terminal text-accent hover:text-accent-bright transition-colors" aria-label="Descargar catálogo">Catálogo</a>
          )}
          {youtubeUrl && (
            <a href={youtubeUrl} target="_blank" rel="noopener noreferrer"
              onClick={() => trackOutboundClick(youtubeUrl, 'youtube')}
              className="text-xxs font-terminal text-negative hover:text-negative/80 motion-hover" aria-label="Ver transmisión">YouTube</a>
          )}
          {rowLiveChannel && (
            <a href={rowLiveChannel.url} target="_blank" rel="noopener noreferrer"
              onClick={() => trackOutboundClick(rowLiveChannel.url, 'youtube')}
              className="text-xxs font-terminal text-negative hover:text-negative/80 motion-hover" aria-label="En vivo ahora">&#9679; EN VIVO</a>
          )}
          {sourceUrl && sourceUrl !== catalogUrl && (
            <a href={sourceUrl} target="_blank" rel="noopener noreferrer"
              onClick={() => trackOutboundClick(sourceUrl, 'source')}
              className="text-xxs font-terminal text-zinc-500 hover:text-zinc-400 transition-colors">Web de la firma</a>
          )}
        </div>
      </div>

      {/* --- DESKTOP ROW --- */}
      <div className="hidden md:block">
        <div className="flex items-center gap-0 px-cell py-px2">
          <span className={`w-[56px] flex-shrink-0 text-data tabular-nums font-terminal ${
            isToday ? 'text-positive font-medium' : 'text-zinc-300'
          }`}>
            {formatDateShort(auction.date)}
          </span>
          <span className="w-[52px] flex-shrink-0 text-data tabular-nums font-terminal">
            {auction.time ? (
              <span className="text-zinc-300">{auction.time}</span>
            ) : (
              <span className="text-zinc-500">&mdash;</span>
            )}
          </span>
          <span className="flex-1 min-w-0 flex items-center gap-1.5">
            {titulo}
            {especial && <span className="relative z-[1]"><ExpositorBadge especial={especial} /></span>}
          </span>
          <span className="w-[140px] flex-shrink-0 text-data font-terminal text-zinc-500 truncate text-right pr-2">
            {city}
          </span>
          <span className="w-[36px] flex-shrink-0 text-xxs font-terminal text-zinc-500 text-right">
            {getProvinceCode(auction.province)}
          </span>
        </div>
        <div className="flex items-center gap-0 px-cell pb-1">
          <span className={`terminal-tag ${TYPE_COLORS[auction.type] || 'border-zinc-500 text-zinc-400'} mr-1.5 text-[10px]`}>
            {TYPE_LABELS_SHORT[auction.type] || auction.type.toUpperCase()}
          </span>
          <span className="w-[42px] flex-shrink-0 text-xxs font-terminal text-zinc-500">
            {CAT_CODES[auction.mainCategory]}
          </span>
          <span className="w-[60px] flex-shrink-0 text-data font-terminal tabular-nums text-zinc-400 text-right">
            {auction.estimatedHeads != null ? `~${auction.estimatedHeads.toLocaleString('es-AR')}` : '\u2014'}
          </span>
          <span className="w-[80px] flex-shrink-0 ml-2">
            <StatusBadge date={auction.date} time={auction.time} today={today} />
          </span>
          <span className="flex-1" />
          <span className="relative z-[1] flex items-center gap-2">
            {catalogUrl && (
              <a href={catalogUrl} target="_blank" rel="noopener noreferrer"
                onClick={() => trackOutboundClick(catalogUrl, 'catalog')}
                className="text-xxs font-terminal text-accent hover:text-accent-bright transition-colors" aria-label="Descargar catálogo" title="Catálogo">Catálogo</a>
            )}
            {youtubeUrl && (
              <a href={youtubeUrl} target="_blank" rel="noopener noreferrer"
                onClick={() => trackOutboundClick(youtubeUrl, 'youtube')}
                className="text-xxs font-terminal text-negative hover:text-negative/80 motion-hover" aria-label="Ver transmisión" title="YouTube">YouTube</a>
            )}
            {rowLiveChannel && (
              <a href={rowLiveChannel.url} target="_blank" rel="noopener noreferrer"
                onClick={() => trackOutboundClick(rowLiveChannel.url, 'youtube')}
                className="text-xxs font-terminal text-negative hover:text-negative/80 motion-hover" aria-label="En vivo ahora" title="En vivo ahora">&#9679; EN VIVO</a>
            )}
            {sourceUrl && sourceUrl !== catalogUrl && (
              <a href={sourceUrl} target="_blank" rel="noopener noreferrer"
                onClick={() => trackOutboundClick(sourceUrl, 'source')}
                className="text-xxs font-terminal text-zinc-500 hover:text-zinc-400 transition-colors" title="Web de la firma">Web de la firma</a>
            )}
          </span>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  CALENDAR HEATMAP (12 months)                                       */
/* ------------------------------------------------------------------ */

function CalendarHeatmap({ auctions }: { auctions: Auction[] }) {
  const monthCounts = useMemo(() => {
    const counts = new Array(12).fill(0)
    auctions.forEach(a => {
      const m = new Date(a.date + 'T12:00:00').getMonth()
      counts[m]++
    })
    return counts
  }, [auctions])

  const max = Math.max(...monthCounts, 1)

  return (
    <div className="flex items-end gap-1 h-20">
      {monthCounts.map((count, i) => {
        const pct = (count / max) * 100
        const currentMonth = new Date().getMonth()
        const isCurrent = i === currentMonth
        return (
          <div key={i} className="flex-1 flex flex-col items-center gap-0.5">
            {count > 0 && (
              <span className="text-[10px] font-terminal tabular-nums text-zinc-400">{count}</span>
            )}
            <div className="w-full relative" style={{ height: '48px' }}>
              <div
                className="absolute bottom-0 w-full motion-slow rounded-terminal"
                style={{
                  height: count > 0 ? `${Math.max(pct, 8)}%` : '2px',
                  background: count > 0
                    ? isCurrent
                      ? `linear-gradient(to top, ${SEMANTIC_HEX.accent}, rgb(var(--accent-bright)))`
                      : `linear-gradient(to top, ${SEMANTIC_HEX.live}, ${SEMANTIC_HEX.positive})`
                    : 'rgb(var(--t-border))',
                }}
              />
            </div>
            <span className={`text-[10px] font-terminal ${isCurrent ? 'text-accent font-medium' : 'text-zinc-500'}`}>
              {MONTH_NAMES[i]}
            </span>
          </div>
        )
      })}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  TYPE DISTRIBUTION                                                  */
/* ------------------------------------------------------------------ */

/** Map auction type keys to gradient CSS for bars. Color desde el token
 *  canónico (SEMANTIC_HEX) alineado al mismo tono que TYPE_COLORS. */
const TYPE_GRADIENT_MAP: Record<string, string> = {
  invernada:     `linear-gradient(to right, ${SEMANTIC_HEX.live}, ${SEMANTIC_HEX.positive})`,
  cria:          `linear-gradient(to right, ${SEMANTIC_HEX.accent}, rgb(var(--accent-bright)))`,
  reproductores: `linear-gradient(to right, ${SEMANTIC_HEX.warning}, #fde68a)`,
  general:       `linear-gradient(to right, rgb(var(--z-500)), ${SEMANTIC_HEX.neutral})`,
  especial:      `linear-gradient(to right, ${SEMANTIC_HEX.negative}, #fca5a5)`,
}

function TypeDistribution({ auctions }: { auctions: Auction[] }) {
  const typeCounts = useMemo(() => {
    const counts: Partial<Record<string, number>> = {}
    auctions.forEach(a => { counts[a.type] = (counts[a.type] || 0) + 1 })
    return Object.entries(counts)
      .sort(([, a], [, b]) => (b ?? 0) - (a ?? 0)) as [string, number][]
  }, [auctions])

  const max = typeCounts.length > 0 ? typeCounts[0][1] : 1

  return (
    <div className="space-y-2">
      {typeCounts.map(([type, count]) => {
        const pct = (count / auctions.length) * 100
        const barWidth = (count / max) * 100
        return (
          <div key={type} className="flex items-center gap-2">
            <span className={`w-[80px] flex-shrink-0 text-xxs font-terminal ${(TYPE_COLORS[type] || 'border-zinc-500 text-zinc-400').split(' ')[1]}`}>
              {TYPE_LABELS[type] || type.toUpperCase()}
            </span>
            <div className="flex-1 h-2.5 bg-zinc-900 relative rounded-terminal overflow-hidden">
              <div
                className="h-full rounded-terminal motion-slow"
                style={{
                  width: `${barWidth}%`,
                  background: TYPE_GRADIENT_MAP[type] || `linear-gradient(to right, #71717a, ${SEMANTIC_HEX.neutral})`,
                }}
              />
            </div>
            <span className="w-[60px] flex-shrink-0 text-xxs font-terminal tabular-nums text-zinc-400 text-right">
              {count} ({pct.toFixed(0)}%)
            </span>
          </div>
        )
      })}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  RESULTADOS DE REMATES — columnas para <DataTable> (DESIGN-SYSTEM §4)*/
/* ------------------------------------------------------------------ */

const fmtArs = (n: number) => `$${n.toLocaleString('es-AR')}`

const resultColumns: DataColumn<AuctionResult>[] = [
  {
    key: 'date',
    header: 'Fecha',
    numeric: true,
    width: 'w-[64px]',
    cell: (r) => formatDateShort(r.auction_date),
  },
  {
    key: 'title',
    header: 'Remate',
    cell: (r) => <span className="truncate block max-w-[40ch]">{r.auction_title}</span>,
  },
  {
    key: 'heads',
    header: 'Cab.',
    numeric: true,
    hideBelowSm: true,
    cell: (r) => (r.total_heads_sold != null ? r.total_heads_sold.toLocaleString('es-AR') : '—'),
  },
  {
    key: 'avg',
    header: '$/kg prom.',
    numeric: true,
    cell: (r) => (r.average_price != null ? fmtArs(r.average_price) : '—'),
  },
  {
    key: 'max',
    header: '$/kg max.',
    numeric: true,
    cell: (r) =>
      r.max_price != null ? (
        <span style={{ color: SEMANTIC_HEX.positive }}>{fmtArs(r.max_price)}</span>
      ) : (
        '—'
      ),
  },
]

/* ------------------------------------------------------------------ */
/*  MAIN COMPONENT                                                     */
/* ------------------------------------------------------------------ */

export interface YouTubeChannelData {
  channelId: string
  channelTitle: string
  channelUrl: string
  subscribers?: number | null
  latestVideo?: {
    videoId: string
    title: string
    publishedAt: string
    thumbnail: string
  }
  lastChecked?: string
}

export interface ExternalResource {
  type: string
  label: string
  url: string
  description?: string
}

interface ConsignatariaProfileClientProps {
  profile: EnrichedProfile
  auctions: Auction[]
  tier: EntityTier
  auctionResults: AuctionResult[]
  youtubeChannel?: YouTubeChannelData
  videos?: ConsignatariaVideo[]
  relatedConsignatarias?: RelatedConsignataria[]
  externalResources?: ExternalResource[]
  magEntry?: MagEntryData
  mediosPagoSlot?: React.ReactNode
  reviews?: PublicReview[]
  reviewStats?: { count: number; avgRating: number | null }
  /** Resumen liviano del último remate reportado, para la tarjeta de precios del hero. */
  latestRemateSummary?: { fuente: string; fecha: string; top: Array<{ label: string; mid: number }> } | null
  /** Remates especiales (cabañas/expositores premium) operados por esta firma. */
  rematesEspeciales?: RemateEspecial[]
  /**
   * Demanda medida de esta ficha (agregado de 30 días) o null si no llega al piso.
   * Convierte el CTA de reclamo de una promesa en un hecho verificable por la firma.
   */
  demanda?: { visitas: number; consultas: number } | null
  ventanaDias?: number
}

export default function ConsignatariaProfileClient({ profile, auctions, tier, auctionResults, youtubeChannel, videos = [], relatedConsignatarias = [], externalResources = [], magEntry, mediosPagoSlot, reviews = [], reviewStats = { count: 0, avgRating: null }, latestRemateSummary = null, rematesEspeciales = [], demanda = null, ventanaDias = 30 }: ConsignatariaProfileClientProps) {
  const today = getEffectiveToday()

  useEffect(() => {
    trackProfileView(profile.canonicalSlug, profile.displayName, auctions.length)

    fetch('/api/profile-views', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        entityType: 'consignataria',
        entitySlug: profile.canonicalSlug,
        // De dónde llegó la visita (Google, una IA, el directorio…). El header
        // Referer del POST es esta misma página y no dice nada.
        referrer: document.referrer || null,
      }),
    }).catch(() => {})
  }, [profile.canonicalSlug, profile.displayName, auctions.length])

  const sorted = useMemo(
    () => [...auctions].sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? '').localeCompare(b.time ?? '')),
    [auctions]
  )

  const upcoming = useMemo(() => sorted.filter(a => a.date >= today), [sorted, today])
  const provinces = useMemo(() => [...new Set(auctions.map(a => a.province))], [auctions])

  /* Sprint 2: "Historial verificable" — derived from auctions data we already have.
   * Works for every consignataria (whereas MAG lots data requires a name-bridge
   * which isn't populated yet). When lots data lands, this section gains a
   * cabezas-verificadas / kg-promedio row. */
  const historial = useMemo(() => {
    const past = sorted.filter(a => a.date < today)
    // Frecuencia: count remates in last 90 days
    const ninety = new Date()
    ninety.setDate(ninety.getDate() - 90)
    const ninetyStr = ninety.toISOString().slice(0, 10)
    const last90 = past.filter(a => a.date >= ninetyStr)
    // Tipo dominante = mode
    const typeCount = past.reduce<Record<string, number>>((acc, a) => {
      const t = a.type || 'general'
      acc[t] = (acc[t] || 0) + 1
      return acc
    }, {})
    const tipoDominante = Object.entries(typeCount).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null
    // Antigüedad: oldest remate date we know about
    const oldestDate = past.length > 0 ? past[0].date : (sorted[0]?.date ?? null)
    // Plazas habituales: top 5 cities by count
    const cityCount = past.reduce<Record<string, number>>((acc, a) => {
      const c = getCity(a.location)
      if (!c) return acc
      acc[c] = (acc[c] || 0) + 1
      return acc
    }, {})
    const plazasTop = Object.entries(cityCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([c, n]) => ({ city: c, count: n }))
    return {
      pastCount: past.length,
      upcomingCount: upcoming.length,
      last90Count: last90.length,
      monthlyAvg: last90.length / 3, // rough: 3 months
      tipoDominante,
      oldestDate,
      plazasTop,
    }
  }, [sorted, upcoming.length, today])

  // Group by month
  const byMonth = useMemo(() => {
    const groups: { key: string; label: string; auctions: Auction[] }[] = []
    const map = new Map<string, Auction[]>()
    for (const a of sorted) {
      const d = new Date(a.date + 'T12:00:00')
      const key = `${d.getFullYear()}-${d.getMonth()}`
      if (!map.has(key)) {
        map.set(key, [])
        groups.push({ key, label: `${MONTH_FULL[d.getMonth()]} ${d.getFullYear()}`, auctions: map.get(key)! })
      }
      map.get(key)!.push(a)
    }
    return groups
  }, [sorted])

  // Cronograma: meses con remates próximos visibles; meses pasados a un desplegable
  // (lo más reciente primero). Un mismo mes puede tener ambos → se parten sus remates.
  const { upcomingMonths, pastMonths } = useMemo(() => {
    const up: typeof byMonth = []
    const pa: typeof byMonth = []
    for (const g of byMonth) {
      const upA = g.auctions.filter(a => a.date >= today)
      const paA = g.auctions.filter(a => a.date < today)
      if (upA.length) up.push({ ...g, auctions: upA })
      if (paA.length) pa.push({ ...g, auctions: paA })
    }
    return { upcomingMonths: up, pastMonths: pa.reverse() }
  }, [byMonth, today])
  const pastRematesTotal = pastMonths.reduce((s, g) => s + g.auctions.length, 0)

  // Fecha corta "12 jun" para las tarjetas del hero (MONTH_FULL es module-level).
  const fmtDate = (dstr: string) => {
    const d = new Date(dstr + 'T12:00:00')
    return `${d.getDate()} ${(MONTH_FULL[d.getMonth()] || '').slice(0, 3).toLowerCase()}`
  }

  // Identidad v3: el color de marca es ACENTO (wash del cover, monograma), nunca
  // fondo del logo. getIdentityColor SIEMPRE devuelve un color válido — curado si
  // existe, si no derivado del nombre. El avatar lo resuelve <IdentityMark/>.
  const identityColor = getIdentityColor(profile.canonicalSlug, profile.displayName)
  const ESP_LABELS: Record<string, string> = {
    cria: 'cría', invernada: 'invernada', general: 'hacienda general',
    reproductores: 'reproductores', lechera: 'lechera', mixto: 'mixto',
  }
  const descriptor = profile.especialidad
    ? `Consignataria de hacienda · ${ESP_LABELS[profile.especialidad] || profile.especialidad}`
    : 'Consignataria de hacienda'

  // Perfil PRO: el último remate en video va autoplay/mute en el hero — PERO solo si la
  // transmisión es RECIENTE. Si la firma no transmite hace meses (ej. Bressan), un
  // reproductor viejo queda peor que nada, aunque sea PRO → no se muestra. El logo
  // destacado + badge PRO quedan igual. Fuente: canal mapeado o youtubeUrl del remate.
  const isPro = tier === 'pro' || tier === 'enterprise'
  const ytId = (url?: string | null): string | null =>
    url?.match(/(?:v=|youtu\.be\/|\/live\/|\/embed\/|shorts\/)([a-zA-Z0-9_-]{11})/)?.[1] ?? null
  const PRO_VIDEO_FRESH_DAYS = 45
  const videoCandidates: Array<{ id: string; date: string }> = []
  if (youtubeChannel?.latestVideo?.videoId && youtubeChannel.latestVideo.publishedAt) {
    videoCandidates.push({ id: youtubeChannel.latestVideo.videoId, date: youtubeChannel.latestVideo.publishedAt })
  }
  for (const a of auctions) {
    const id = ytId(a.youtubeUrl)
    if (id && a.date) videoCandidates.push({ id, date: a.date })
  }
  videoCandidates.sort((x, y) => y.date.localeCompare(x.date))
  const freshestVideo = videoCandidates[0]
  const latestVideoId =
    freshestVideo && Date.now() - new Date(freshestVideo.date).getTime() < PRO_VIDEO_FRESH_DAYS * 86_400_000
      ? freshestVideo.id
      : null

  // Transmisión reproducible en esta página: el remate en vivo de esta firma.
  // El teléfono sale del propio perfil, así que el botón de contacto del player
  // llama a quien está rematando en ese momento.
  const proximo = upcoming[0]
  const streamEnVivo: StreamItem | null = (() => {
    if (!proximo) return null
    const liveNow = getEffectiveStatus(proximo.date, proximo.time, today) === 'live'
    const emb = resolverStream(proximo)
    if (!emb) return null
    // Solo se embebe con VIDEO confirmado. El embed por canal es una apuesta —
    // que el remate figure a las 13:30 no significa que la firma esté al aire— y
    // acá, del lado del cliente, no podemos preguntarle a YouTube si lo está.
    // Apostar mal da un cuadro negro, que parece un sitio roto.
    if (emb.tipo !== 'video') return null
    const tel = profile.phone?.trim() || null
    // Misma convención que el botón de WhatsApp de más abajo en esta página:
    // solo dígitos. Dos botones en la misma ficha no pueden armar links distintos.
    const waNum = profile.whatsapp ? profile.whatsapp.replace(/\D/g, '') : null
    return {
      id: `${profile.canonicalSlug}-${proximo.date}${proximo.time ? '-' + proximo.time.replace(':', '') : ''}`,
      enVivoAhora: liveNow,
      titulo: proximo.title,
      firma: profile.displayName,
      slug: profile.canonicalSlug,
      perfilHref: `/consignatarias/${profile.canonicalSlug}`,
      embedUrl: emb.embedUrl,
      watchUrl: emb.watchUrl,
      confianza: emb.confianza,
      hora: proximo.time,
      lugar: proximo.province || null,
      tel: tel ? `tel:${tel.replace(/[^\d+]/g, '')}` : null,
      wa: waNum ? `https://wa.me/${waNum}` : null,
      telVisible: tel,
    }
  })()

  return (
    <div className="max-w-6xl mx-auto px-2 sm:px-4 pt-3 pb-20 md:pb-3 space-y-0">
      {/* ============================================================ */}
      {/*  HERO — above-the-fold. Responde las 3 preguntas del productor: */}
      {/*  ¿cuándo el próximo remate? ¿qué precios? ¿cómo lo sigo?        */}
      {/*  Reemplaza el header + stats-bar de 5 métricas (carga cognitiva).*/}
      {/* ============================================================ */}
      <div className="terminal-panel">
        {/* Barra de utilidad: volver al directorio + reclamar */}
        <div className="terminal-panel-header flex max-sm:flex-wrap items-center justify-between gap-2">
          <Link href="/consignatarias" className="text-zinc-500 hover:text-accent transition-colors text-xxs font-terminal">
            &larr; DIRECTORIO
          </Link>
          {!profile.claimedAt && (
            <Link href={`/consignatarias/${profile.canonicalSlug}/verificar`} rel="nofollow" className="text-xxs font-terminal text-zinc-500 hover:text-accent transition-colors">
              ¿Es tu firma? Reclamala &rarr;
            </Link>
          )}
        </div>

        {/* ============================================================ */}
        {/*  COVER v3 — banda branded. Menos terminal, más ficha de marca.  */}
        {/*  Grilla terminal + wash del color de la firma (acento, no fondo  */}
        {/*  del logo) fundido al carbón para montar el avatar encima.       */}
        {/* ============================================================ */}
        <div className="relative h-24 sm:h-32 overflow-hidden border-b border-terminal-border">
          <div
            className="absolute inset-0 opacity-50"
            aria-hidden
            style={{
              backgroundImage:
                'linear-gradient(#27272a 1px,transparent 1px),linear-gradient(90deg,#27272a 1px,transparent 1px)',
              backgroundSize: '34px 34px',
              maskImage: 'linear-gradient(180deg,rgba(0,0,0,.7),transparent)',
              WebkitMaskImage: 'linear-gradient(180deg,rgba(0,0,0,.7),transparent)',
            }}
          />
          <div
            className="absolute inset-0"
            aria-hidden
            style={{ background: `radial-gradient(120% 150% at 80% -20%, ${identityColor}, transparent 60%)`, opacity: 0.28 }}
          />
          <div
            className="absolute inset-x-0 bottom-0 h-1/2"
            aria-hidden
            style={{ background: 'linear-gradient(180deg,transparent,rgba(9,9,11,.85) 70%,var(--terminal-bg,#0b0b0e))' }}
          />
        </div>

        {/* HERO — avatar montado sobre el cover + identidad. */}
        <div className="px-panel pb-4 border-b border-terminal-border">
          <div className="flex items-end gap-3 sm:gap-4 -mt-9 sm:-mt-11 relative z-10">
            <IdentityMark
              slug={profile.canonicalSlug}
              name={profile.displayName}
              logoUrl={profile.logoUrl}
              size={84}
              isPro={isPro}
            />
            <div className="min-w-0 flex-1 pb-0.5">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl sm:text-3xl font-bold text-zinc-50 tracking-tight leading-none">
                  {profile.displayName}
                </h1>
                {(tier === 'pro' || tier === 'enterprise') ? (
                  <ProBadge verified={profile.verified} size="md" />
                ) : profile.verified ? (
                  <VerifiedBadge size="md" />
                ) : null}
              </div>
            </div>
            <div className="flex-shrink-0 self-end pb-0.5 hidden sm:block">
              <FollowButton slug={profile.canonicalSlug} displayName={profile.displayName} size="sm" />
            </div>
          </div>

          <p className="text-data text-zinc-400 mt-2.5">{descriptor}</p>
          <div className="flex items-center gap-x-2 gap-y-1 flex-wrap mt-2 text-xxs font-terminal text-zinc-500">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="opacity-70 shrink-0"><path d="M12 21s-7-5.6-7-11a7 7 0 0114 0c0 5.4-7 11-7 11z" /><circle cx="12" cy="10" r="2.5" /></svg>
            <span className="text-zinc-400">{provinces.length ? provinces.join(' · ') : 'Argentina'}</span>
            {profile.anosOficio ? (
              <>
                <span className="text-terminal-border">·</span>
                <span className="tabular-nums">{profile.anosOficio} años en el oficio</span>
              </>
            ) : null}
          </div>

          {/* Acciones — fila clara y legible (menos "terminal"). */}
          <div className="flex flex-wrap gap-2 mt-4">
            <a
              href="#contacto"
              className="inline-flex items-center gap-2 rounded-terminal bg-emerald-500 hover:bg-emerald-400 px-4 py-2 text-sm font-semibold text-white transition-colors"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4 shrink-0" aria-hidden><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51l-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z" /></svg>
              Contactar
            </a>
            <div className="sm:hidden">
              <FollowButton slug={profile.canonicalSlug} displayName={profile.displayName} size="sm" />
            </div>
            <Link href={`/calendario/${profile.canonicalSlug}`} className="inline-flex max-sm:w-full max-sm:justify-center items-center gap-2 rounded-terminal border border-terminal-border hover:border-zinc-500 px-4 py-2 text-sm font-medium text-zinc-200 transition-colors">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><rect x="3" y="4" width="18" height="17" rx="2" /><path d="M3 9h18M8 2v4M16 2v4" /></svg>
              Suscribir calendario
            </Link>
            <Link href={`/go/${profile.canonicalSlug}`} className="inline-flex max-sm:w-full max-sm:justify-center items-center gap-2 rounded-terminal border border-terminal-border hover:border-zinc-500 px-4 py-2 text-sm font-medium text-zinc-200 transition-colors">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="M4 12v7a1 1 0 001 1h14a1 1 0 001-1v-7M16 6l-4-4-4 4M12 2v14" /></svg>
              Compartir
            </Link>
          </div>
        </div>

        {/* STAT TILES — el pulso de la firma de un vistazo. */}
        <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-terminal-border border-b border-terminal-border [&>div:nth-child(2)]:border-l-0 sm:[&>div]:border-l">
          <div className="px-panel py-3">
            <div className="stat-countup text-xl sm:text-2xl font-bold text-zinc-100 tabular-nums leading-none" style={{ animationDelay: '0ms' }}>{auctions.length}</div>
            <div className="text-xxs uppercase tracking-widest text-zinc-500 mt-1.5">Remates</div>
          </div>
          <div className="px-panel py-3">
            <div className="stat-countup text-xl sm:text-2xl font-bold text-accent tabular-nums leading-none" style={{ animationDelay: '60ms' }}>{upcoming.length}</div>
            <div className="text-xxs uppercase tracking-widest text-zinc-500 mt-1.5">Próximos</div>
          </div>
          <div className="px-panel py-3 border-t border-terminal-border sm:border-t-0">
            <div className="stat-countup text-xl sm:text-2xl font-bold text-zinc-100 tabular-nums leading-none" style={{ animationDelay: '120ms' }}>{provinces.length || 1}</div>
            <div className="text-xxs uppercase tracking-widest text-zinc-500 mt-1.5">{provinces.length === 1 ? 'Provincia' : 'Provincias'}</div>
          </div>
          <div className="px-panel py-3 border-t border-terminal-border sm:border-t-0">
            <div className="stat-countup text-xl sm:text-2xl font-bold text-zinc-100 tabular-nums leading-none" style={{ animationDelay: '180ms' }}>{historial.last90Count}</div>
            <div className="text-xxs uppercase tracking-widest text-zinc-500 mt-1.5">Últimos 90 d</div>
          </div>
        </div>

        {/* PRO — vidriera: el último remate en autoplay/mute, reproductor limpio (sin
            íconos, pausable). Distingue el perfil PRO del común. */}
        {/* En vivo AHORA manda sobre el video del último remate: si está rematando,
            es lo que el productor quiere ver, y con el teléfono al lado. */}
        {streamEnVivo?.enVivoAhora ? (
          <div className="px-panel pt-3 pb-1 border-b border-terminal-border">
            <StreamWall streams={[streamEnVivo]} titulo="Transmisión en vivo" />
          </div>
        ) : isPro && latestVideoId ? (
          <div className="px-panel pt-3 pb-1 border-b border-terminal-border">
            <ProRemateVideo videoId={latestVideoId} title={`Último remate — ${profile.displayName}`} />
          </div>
        ) : null}

        <div className="px-panel py-3 grid gap-3 grid-cols-1 lg:grid-cols-3">
          {/* CARD A — PRÓXIMO REMATE (Job 1) */}
          <div className="rounded-terminal border border-terminal-border bg-terminal-bg/40 p-3 flex flex-col">
            <div className="text-xxs uppercase tracking-widest text-zinc-500 mb-2">Próximo remate</div>
            {upcoming.length > 0 ? (
              <>
                <div className="flex items-center gap-2 flex-wrap">
                  <StatusBadge date={upcoming[0].date} time={upcoming[0].time} today={today} />
                  <RemateCountdown date={upcoming[0].date} time={upcoming[0].time} />
                </div>
                <div className="text-data text-zinc-100 font-medium mt-1.5">
                  {fmtDate(upcoming[0].date)}{upcoming[0].time ? ` · ${upcoming[0].time}` : ''}
                </div>
                <div className="text-xxs text-zinc-300 mt-0.5 leading-snug">
                  {remateHref(upcoming[0]) ? (
                    <Link href={remateHref(upcoming[0])!} title={remateAnchor(upcoming[0])} className="hover:text-accent hover:underline">
                      {upcoming[0].title}
                    </Link>
                  ) : (
                    upcoming[0].title
                  )}
                </div>
                {(getCity(upcoming[0].location) || upcoming[0].province) && (
                  <div className="text-xxs text-zinc-500 mt-0.5">
                    {getCity(upcoming[0].location)}{upcoming[0].province ? `, ${upcoming[0].province}` : ''}
                  </div>
                )}
                <div className="flex flex-wrap gap-2 mt-2">
                  {(() => {
                    // URL directa (confirmada) o, si la consignataria tiene canal mapeado y el
                    // próximo remate está EN VIVO ahora, el /streams del canal (probable). Antes
                    // solo mostraba con youtubeUrl directo -> consignatarias con canal no figuraban en vivo.
                    const live = resolveYoutubeUrl(upcoming[0])
                    if (!live) return null
                    const liveNow = getEffectiveStatus(upcoming[0].date, upcoming[0].time, today) === 'live'
                    if (live.confidence === 'probable' && !liveNow) return null
                    // Si el stream se puede reproducir en esta misma página, el
                    // botón NO manda a YouTube: baja al reproductor de acá.
                    if (streamEnVivo) {
                      return (
                        <a href={`#stream-${streamEnVivo.id}`} onClick={() => trackValueEvent('live_click', { entityType: 'consignataria', entitySlug: profile.canonicalSlug })} className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xxs font-terminal uppercase tracking-wider text-positive border border-positive/30 rounded-terminal hover:bg-positive/10 transition-colors">
                          &#9654; {liveNow ? 'Ver en vivo acá' : 'Ver acá'}
                        </a>
                      )
                    }
                    return (
                      <a href={live.url} target="_blank" rel="noopener noreferrer" onClick={() => { trackOutboundClick(live.url, 'youtube'); trackValueEvent('live_click', { entityType: 'consignataria', entitySlug: profile.canonicalSlug }) }} className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xxs font-terminal uppercase tracking-wider text-positive border border-positive/30 rounded-terminal hover:bg-positive/10 transition-colors">
                        &#9654; {liveNow ? 'En vivo ahora' : 'En vivo'}
                      </a>
                    )
                  })()}
                  {upcoming[0].catalogUrl && (
                    <a href={normalizeUrl(upcoming[0].catalogUrl) || '#'} target="_blank" rel="noopener noreferrer" onClick={() => { trackOutboundClick(upcoming[0].catalogUrl || '', 'catalog'); trackValueEvent('catalog_click', { entityType: 'consignataria', entitySlug: profile.canonicalSlug }) }} className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xxs font-terminal uppercase tracking-wider text-accent border border-accent/30 rounded-terminal hover:bg-accent/10 transition-colors">
                      Catálogo
                    </a>
                  )}
                  {youtubeChannel?.channelUrl && (
                    <a href={youtubeChannel.channelUrl} target="_blank" rel="noopener noreferrer" onClick={() => trackOutboundClick(youtubeChannel.channelUrl, 'youtube')} className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xxs font-terminal uppercase tracking-wider text-zinc-300 border border-terminal-border rounded-terminal hover:border-zinc-500 transition-colors">
                      &#9654; Canal YT
                    </a>
                  )}
                </div>
                {upcoming.length > 1 && (
                  <div className="mt-2 pt-2 border-t border-terminal-border/60 space-y-1">
                    {upcoming.slice(1, 4).map((a, i) => (
                      <div key={`${a.date}-${i}`} className="flex items-baseline gap-2 text-xxs">
                        <span className="text-zinc-400 tabular-nums shrink-0">{fmtDate(a.date)}</span>
                        {remateHref(a) ? (
                          <Link href={remateHref(a)!} title={remateAnchor(a)} className="text-zinc-500 truncate hover:text-accent hover:underline">{a.title}</Link>
                        ) : (
                          <span className="text-zinc-500 truncate">{a.title}</span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="text-xxs text-zinc-500">
                Sin remates programados. <a href="#remates" className="text-accent hover:text-accent-bright">Ver historial &rarr;</a>
              </div>
            )}
          </div>

          {/* CARD B — ÚLTIMOS PRECIOS (Job 2) */}
          <div className="rounded-terminal border border-terminal-border bg-terminal-bg/40 p-3 flex flex-col">
            <div className="text-xxs uppercase tracking-widest text-zinc-500 mb-2">Últimos precios</div>
            {latestRemateSummary ? (
              <>
                <div className="text-xxs text-zinc-500">{latestRemateSummary.fuente} · <span className="tabular-nums">{latestRemateSummary.fecha}</span></div>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {latestRemateSummary.top.map((c, i) => (
                    <span key={i} className="text-xxs font-terminal text-zinc-200 px-1.5 py-0.5 border border-terminal-border rounded-terminal">
                      {c.label} <span className="text-positive tabular-nums">${c.mid.toLocaleString('es-AR')}/kg</span>
                    </span>
                  ))}
                </div>
                <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
                  <a href="#precios-observados" className="text-xxs text-accent hover:text-accent-bright inline-block">Ver tabla completa &rarr;</a>
                  <Link href="/vr" className="text-xxs text-accent hover:text-accent-bright inline-block">Cuánto vale tu hacienda hoy &rarr;</Link>
                </div>
              </>
            ) : (
              <div className="text-xxs text-zinc-600 leading-relaxed">Los precios $/kg por categoría aparecen acá cuando la firma reporta su próximo remate.</div>
            )}
          </div>

          {/* CARD C — SEGUIR / CONTACTAR (Job 3) */}
          <div id="contacto" className="rounded-terminal border border-terminal-border bg-terminal-bg/40 p-3 flex flex-col scroll-mt-20">
            <div className="text-xxs uppercase tracking-widest text-zinc-500 mb-2">Seguir / contactar</div>
            <a
              href="#vendo-hacienda"
              className="mb-2.5 block rounded-terminal border border-sky-500/40 px-3 py-2 text-sm text-ink hover:border-sky-400 transition-colors"
            >
              ¿Tenés hacienda para vender o comprar? Te buscamos la contraparte en toda la zona →
            </a>
            {(profile.whatsapp || profile.phone || profile.email || profile.website) ? (
              // El dato de contacto es el activo: se muestra a quien tiene cuenta.
              <LoginGate feature="Los datos de contacto de la firma" minHeight={96} redirectTo={`/consignatarias/${profile.canonicalSlug}`}>
              <div className="flex flex-col gap-2 sm:gap-1.5">
                {profile.whatsapp && (
                  // Contacto = evento-plata: botón primario legible, no un link diminuto.
                  <a href={`https://wa.me/${profile.whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer" onClick={() => { trackWhatsAppClick({ url: profile.whatsapp || '', slug: profile.canonicalSlug, source: 'profile' }); requestAccountNudge({ reason: 'contact_reveal', strength: 'strong' }) }} className="inline-flex max-sm:w-full items-center justify-center gap-2 rounded-terminal bg-emerald-700 sm:bg-emerald-500 hover:bg-emerald-400 px-3 py-2 text-sm font-semibold text-white transition-colors">
                    <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4 shrink-0" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51l-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/></svg>
                    Contactar por WhatsApp
                  </a>
                )}
                {profile.phone && (
                  // tel: link (click-to-call en mobile) + value-event contact_phone (w6).
                  // Antes era texto plano → el índice de valor estaba ciego al lead telefónico.
                  <a href={`tel:${profile.phone.replace(/[^\d+]/g, '')}`} onClick={() => trackValueEvent('contact_phone', { entityType: 'consignataria', entitySlug: profile.canonicalSlug })} className="max-sm:flex max-sm:items-center max-sm:gap-2 text-base sm:text-xxs font-terminal text-zinc-300 hover:text-accent-bright transition-colors"><span className="text-zinc-500 uppercase">Tel:</span> {profile.phone}</a>
                )}
                {profile.email && (
                  <a href={`mailto:${profile.email}`} onClick={() => trackValueEvent('contact_email', { entityType: 'consignataria', entitySlug: profile.canonicalSlug })} className="text-xxs text-accent hover:text-accent-bright font-terminal transition-colors sm:truncate max-sm:flex max-sm:items-center">{profile.email}</a>
                )}
                {profile.website && (
                  <a href={normalizeUrl(profile.website) || '#'} target="_blank" rel="noopener noreferrer" onClick={() => { trackOutboundClick(profile.website || '', 'website'); trackValueEvent('contact_web', { entityType: 'consignataria', entitySlug: profile.canonicalSlug }); requestAccountNudge({ reason: 'contact_reveal', strength: 'strong' }) }} className="text-xxs text-accent hover:text-accent-bright font-terminal transition-colors sm:truncate max-sm:flex max-sm:items-center">
                    {profile.website.replace(/^https?:\/\//, '')}
                  </a>
                )}
              </div>
              </LoginGate>
            ) : (
              <ContactlessLeadForm slug={profile.canonicalSlug} consignatariaName={profile.displayName} />
            )}
            <div className="flex flex-wrap gap-2 mt-2 pt-2 border-t border-terminal-border/60">
              <Link href={`/calendario/${profile.canonicalSlug}`} className="max-sm:inline-flex max-sm:items-center text-xxs font-terminal uppercase tracking-wider text-accent hover:text-accent-bright motion-hover">
                Suscribir calendario
              </Link>
              <Link href={`/go/${profile.canonicalSlug}`} className="max-sm:inline-flex max-sm:items-center text-xxs font-terminal uppercase tracking-wider text-accent hover:text-accent-bright motion-hover">
                Compartir
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* VENDO / BUSCO HACIENDA (21-10-2026) — las fichas de consignataria sumaron 966
          vistas en 30 días y cero leads de hacienda: la única captura era la de las firmas
          SIN contacto. El productor que llega a una firma de su zona suele tener hacienda;
          el formulario corto se precarga con la provincia y la localidad de la firma y el
          lead entra como `consignataria:<slug>` para medir esta plantilla. */}
      <HaciendaLeadCorto
        id="vendo-hacienda"
        className="mt-3"
        source={sourceDePagina('consignataria', profile.canonicalSlug)}
        presetProvince={provinciaParaFormulario(profile.province)}
        presetZona={provinciaParaFormulario(profile.province) ? zonaParaFormulario(profile.location) : ''}
        subtitle={`Dejá cuántas cabezas, qué categoría y dónde está, y te escribimos por email. Lo trabaja consignatarias.com, no ${profile.displayName}: buscamos la contraparte en toda la zona.`}
      />

      {/* REMATES ESPECIALES — destaque sutil debajo del hero, antes del cronograma.
          Config-driven (remates-especiales.json), reusable para cualquier firma. */}
      {rematesEspeciales.length > 0 && (
        <div className="mt-3 space-y-3">
          {rematesEspeciales.map((re) => (
            <RemateEspecialDestaque key={`${re.consignatariaSlug}-${re.date}-${re.brand}`} remate={re} />
          ))}
        </div>
      )}

      {/* QUIÉN OPERA — colapsado (confianza, secundario). Solo si hay datos de persona. */}
      {(profile.referenteNombre || profile.bioReferente || profile.especialidad || profile.regionOperativa || profile.anosOficio) && (
      <Accordion title="Quién opera">
        {(profile.referenteNombre || profile.bioReferente || profile.especialidad || profile.regionOperativa || profile.anosOficio) ? (
          <div className="px-panel py-4 flex flex-col sm:flex-row gap-4">
            {profile.fotoReferenteUrl && (
              <div className="w-24 h-24 rounded-terminal border border-terminal-border bg-terminal-bg overflow-hidden relative shrink-0">
                <Image
                  src={profile.fotoReferenteUrl}
                  alt={`Foto de ${profile.referenteNombre || profile.displayName}`}
                  className="object-cover"
                  fill
                  unoptimized
                />
              </div>
            )}
            <div className="flex-1 min-w-0 space-y-2">
              {profile.referenteNombre && (
                <div className="flex items-baseline gap-2 flex-wrap">
                  <span className="text-data font-medium text-zinc-100">{profile.referenteNombre}</span>
                  {profile.referenteCargo && (
                    <span className="text-xxs text-zinc-500 font-terminal uppercase tracking-wider">· {profile.referenteCargo}</span>
                  )}
                </div>
              )}
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-xxs font-terminal">
                {profile.especialidad && (
                  <span className="text-zinc-400">
                    <span className="text-zinc-500 uppercase tracking-wider">Especialidad: </span>
                    <span className="text-zinc-200">{profile.especialidad}</span>
                  </span>
                )}
                {profile.regionOperativa && (
                  <span className="text-zinc-400">
                    <span className="text-zinc-500 uppercase tracking-wider">Región: </span>
                    <span className="text-zinc-200">{profile.regionOperativa}</span>
                  </span>
                )}
                {profile.anosOficio && (
                  <span className="text-zinc-400">
                    <span className="text-zinc-500 uppercase tracking-wider">Años en oficio: </span>
                    <span className="text-zinc-200 tabular-nums">{profile.anosOficio}</span>
                  </span>
                )}
              </div>
              {profile.bioReferente && (
                <p className="text-data text-zinc-300 leading-relaxed pt-1">{profile.bioReferente}</p>
              )}
            </div>
          </div>
        ) : (
          <div className="px-panel py-3 flex items-center justify-between gap-3 flex-wrap">
            <p className="text-xxs text-zinc-500 font-terminal leading-relaxed flex-1 min-w-0">
              Aún no tenemos foto, especialidad o bio del referente que opera {profile.displayName}.
              {!profile.claimedAt && ' Si sos parte del equipo, podés completarlo:'}
            </p>
            {!profile.claimedAt && (
              <Link
                href={`/consignatarias/${profile.canonicalSlug}/verificar`}
                rel="nofollow"
                className="text-xxs font-terminal uppercase tracking-wider text-accent hover:text-accent-bright border border-accent/30 rounded-terminal px-3 py-1.5 transition-colors hover:bg-accent/10 shrink-0"
              >
                Reclamar perfil →
              </Link>
            )}
          </div>
        )}
      </Accordion>
      )}

      {/* HISTORIAL VERIFICABLE — colapsado (derivado de los remates). */}
      <Accordion title="Historial verificable">
        <div className="px-panel py-3 grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2">
          <Stat
            label="Remates 90 d"
            size="text-data"
            value={historial.last90Count}
            sub={`~${historial.monthlyAvg.toFixed(1)}/mes`}
          />
          <Stat
            label="Tipo dominante"
            size="text-data"
            value={historial.tipoDominante ? (TYPE_LABELS_SHORT[historial.tipoDominante] || historial.tipoDominante) : null}
            sub="últimos 90 d"
          />
          <Stat
            label="Plazas"
            size="text-data"
            value={historial.plazasTop.length}
            sub={historial.plazasTop.slice(0, 2).map(p => p.city).join(', ') || '—'}
          />
        </div>
        {historial.plazasTop.length > 0 && (
          <div className="px-panel pb-3 pt-1 border-t border-terminal-border">
            <div className="text-xxs text-zinc-500 uppercase tracking-wider mb-1.5">Plazas habituales</div>
            <div className="flex flex-wrap gap-1.5">
              {historial.plazasTop.map(p => (
                <Badge key={p.city} tone="neutral" className="text-zinc-300 normal-case tracking-normal">
                  {p.city} <span className="text-zinc-500 tabular-nums">· {p.count}</span>
                </Badge>
              ))}
            </div>
          </div>
        )}
      </Accordion>

      {/* ============================================================ */}
      {/*  RESEÑAS DE PRODUCTORES — Sprint 3. "Quién avala" — boca a    */}
      {/*  boca capturado. Stats + lista + form de envío anónimo         */}
      {/*  (modera admin antes de aprobar).                              */}
      {/* ============================================================ */}
      <ReviewsPanel
        consignatariaSlug={profile.canonicalSlug}
        consignatariaName={profile.displayName}
        reviews={reviews}
        stats={reviewStats}
      />

      {/* CONTACTO + share/subscribe se movieron al hero (tarjeta C). La descripción
          larga de la firma vive en el bloque server (resumen) por SEO. */}

      {/* ============================================================ */}
      {/*  MEDIOS DE PAGO (público, solo si la titular los publicó)      */}
      {/* ============================================================ */}
      {mediosPagoSlot}

      {/* ============================================================ */}
      {/*  CLAIM CTA + COMPLETENESS                                     */}
      {/* ============================================================ */}
      {/* Claim — una sola línea discreta al pie. Solo ~0.1% de los visitantes son la
          propia firma; no debe competir con la experiencia del productor. La barra de
          completitud + el panel de beneficios viven ahora en el flujo de /verificar. */}
      {!profile.claimedAt && (
        <div className="mt-px px-panel py-2.5 text-center">
          {demanda ? (
            /* El número medido de ESTA firma antes del pedido: es lo único que el
               martillero puede contrastar con su propia intuición. */
            <p className="text-xxs text-zinc-300 font-terminal mb-1.5">
              En los últimos {ventanaDias} días,{' '}
              <strong className="text-accent">{demanda.visitas} personas</strong> miraron esta ficha
              {demanda.consultas > 0 && (
                <>
                  {' '}y{' '}
                  <strong className="text-accent">
                    {demanda.consultas === 1 ? 'una dejó una consulta' : `${demanda.consultas} dejaron una consulta`}
                  </strong>
                </>
              )}
              .
            </p>
          ) : null}
          <span className="text-xxs text-zinc-500 font-terminal">
            ¿Operás en {profile.displayName}?{' '}
            <Link
              href={`/consignatarias/${profile.canonicalSlug}/verificar`}
              rel="nofollow"
              onClick={() => { trackClaimCTA(profile.canonicalSlug, profile.displayName); trackValueEvent('claim_cta_click', { entityType: 'consignataria', entitySlug: profile.canonicalSlug }) }}
              className="text-accent hover:text-accent-bright"
            >
              Reclamá el perfil gratis &rarr;
            </Link>
          </span>
        </div>
      )}

      {/* ============================================================ */}
      {/*  MAG ENTRY DATA (when available for today's auctions)         */}
      {/* ============================================================ */}
      {magEntry && magEntry.totalCabezas > 0 && (
        <Accordion title="Red de remitentes · MAG" badge={<span className="text-xxs text-zinc-500 font-terminal">{magEntry.period}</span>}>
          <div className="px-panel py-3">
            <div className="flex flex-wrap items-baseline gap-3 mb-3">
              <span className="text-2xl font-terminal tabular-nums" style={{ color: SEMANTIC_HEX.positive }}>
                {magEntry.totalCabezas.toLocaleString('es-AR')}
              </span>
              <span className="text-xxs text-zinc-500 uppercase">cabezas</span>
              <span className="text-xxs text-zinc-600">|</span>
              <span className="text-xxs text-zinc-500">
                {magEntry.entries.length} remitente{magEntry.entries.length !== 1 ? 's' : ''}
              </span>
              <span className="text-xxs text-zinc-600">|</span>
              <span className="text-xxs text-zinc-500">
                {[...new Set(magEntry.entries.map(e => e.localidad))].length} localidades
              </span>
            </div>
            {magEntry.entries.length > 0 && (
              <div className="space-y-1">
                <div className="text-xxs text-zinc-500 uppercase mb-2">Top productores:</div>
                <div className="grid gap-1">
                  {magEntry.entries.slice(0, 5).map((entry, idx) => (
                    <div key={idx} className="flex items-center justify-between text-xxs font-terminal py-1 px-2 bg-zinc-900/30 rounded">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-zinc-300 truncate">{entry.remitente}</span>
                        <span className="text-zinc-600">|</span>
                        <span className="text-zinc-500 truncate">{entry.localidad}</span>
                        <span className="text-zinc-600 text-xxs">{entry.provincia}</span>
                      </div>
                      <span className="text-positive tabular-nums flex-shrink-0 ml-2">{entry.cabezas} cab</span>
                    </div>
                  ))}
                </div>
                {magEntry.entries.length > 5 && (
                  <Link
                    href={`/consignatarias/${profile.canonicalSlug}/remitentes`}
                    className="flex items-center justify-center gap-2 mt-2 py-2 text-xxs font-terminal text-accent hover:text-accent-bright hover:bg-accent/5 border border-transparent hover:border-accent/20 rounded transition-colors"
                  >
                    Ver todos los {magEntry.entries.length} remitentes →
                  </Link>
                )}
              </div>
            )}
            <div className="mt-3 pt-2 border-t border-zinc-800/50 text-xxs text-zinc-600 font-terminal flex items-center justify-between">
              <span>Fuente: Mercado Agroganadero S.A.</span>
              <span className="text-zinc-700">Datos públicos de guías de tránsito</span>
            </div>
          </div>
        </Accordion>
      )}

      {/* CALENDARIO + TIPOS — colapsado (vistas secundarias del cronograma). */}
      <Accordion title="Calendario anual y tipos de remate">
        <div className="px-panel py-3 grid grid-cols-1 md:grid-cols-2 gap-4">
          <CalendarHeatmap auctions={auctions} />
          <TypeDistribution auctions={auctions} />
        </div>
      </Accordion>

      {/* RESULTADOS DE REMATES — colapsado (histórico de precios). */}
      {auctionResults.length > 0 && (
        <Accordion title="Resultados de remates" badge={<span className="text-xxs text-zinc-500 font-terminal">{auctionResults.length}</span>}>
          <DataTable<AuctionResult>
            rows={auctionResults}
            rowKey={(r) => String(r.id)}
            columns={resultColumns}
            scroll={false}
          />
        </Accordion>
      )}

      {/* ============================================================ */}
      {/*  UPGRADE PROMPT — verified OR unclaimed (free tier). Was `verified` only,
          but 0 profiles are verified so it never rendered. Unclaimed profiles are
          exactly where the consignataria looks at her own listing (claim_cta_click pulse). */}
      {/* ============================================================ */}
      {(profile.verified || !profile.claimedAt) && tier === 'free' && (
        <FeatureGate
          tier={tier}
          requiredTier="pro"
          fallback={
            <div className="terminal-panel mt-px bg-warning/[0.03]">
              <div className="px-panel py-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="text-warning text-lg mt-0.5">📧</span>
                  <div>
                    <div className="mb-1.5">
                      <Badge tone="pro">PRO CONSIGNATARIA</Badge>
                    </div>
                    <p className="text-xs text-zinc-300 font-terminal font-medium mb-1">
                      ¿Es tu firma? {PRO_CONSIGNATARIA.subtitulo}
                    </p>
                    <p className="text-xxs text-zinc-500 font-terminal">
                      {PRO_CONSIGNATARIA.resumen} {CONDICION_PRO_CONSIGNATARIA}.
                    </p>
                  </div>
                </div>
                <a
                  href={enlaceMuestraPro(profile.displayName)}
                  className="flex-shrink-0 inline-flex items-center gap-2 px-4 py-2.5 text-xxs font-terminal uppercase tracking-wider rounded-[2px] border border-amber-400/60 text-amber-300 bg-gradient-to-r from-amber-500/15 to-amber-500/10 motion-hover hover:shadow-lg hover:shadow-warning/20"
                >
                  Ver una muestra
                </a>
              </div>
            </div>
          }
        >
          {null}
        </FeatureGate>
      )}

      {/* Puente a MEMOLA (fase 5): solo fichas free, para no venderle a una firma que ya paga PRO */}
      {tier === 'free' && (
        <MemolaBridge
          placement="ficha"
          variant="bloque"
          titulo="¿Necesitás más que aparecer?"
          cta="Hablemos con MEMOLA →"
          className="mt-px"
        >
          Consignatarias.com.ar la creamos y la operamos en MEMOLA. Para tu firma hacemos el sitio propio, el
          catálogo y el video del remate, y la difusión en redes.
        </MemolaBridge>
      )}

      {/* ============================================================ */}
      {/*  YOUTUBE CHANNEL                                                */}
      {/* ============================================================ */}
      {youtubeChannel && (
        <Accordion title="Último video · YouTube" badge={<a href={youtubeChannel.channelUrl} target="_blank" rel="noopener noreferrer" className="text-xxs font-terminal text-accent hover:text-accent-bright transition-colors">Ver canal &rarr;</a>}>
          <div className="px-panel py-3">
            {youtubeChannel.latestVideo ? (
              <div className="flex items-start gap-3">
                <a
                  href={`https://www.youtube.com/watch?v=${youtubeChannel.latestVideo.videoId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-shrink-0 relative group/thumb"
                >
                  <Image
                    src={youtubeChannel.latestVideo.thumbnail}
                    alt={youtubeChannel.latestVideo.title}
                    width={160}
                    height={96}
                    className="rounded-terminal border border-terminal-border object-cover"
                    unoptimized
                  />
                  <div className="absolute inset-0 flex items-center justify-center bg-black/40 group-hover/thumb:bg-black/20 transition-colors rounded-terminal">
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="white" className="opacity-80 group-hover/thumb:opacity-100 transition-opacity">
                      <polygon points="5 3 19 12 5 21 5 3" />
                    </svg>
                  </div>
                </a>
                <div className="flex-1 min-w-0 space-y-1">
                  <a
                    href={`https://www.youtube.com/watch?v=${youtubeChannel.latestVideo.videoId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-data font-terminal text-zinc-200 hover:text-accent transition-colors line-clamp-2 block"
                  >
                    {youtubeChannel.latestVideo.title}
                  </a>
                  <p className="text-xxs text-zinc-500 font-terminal">
                    {formatDateShort(youtubeChannel.latestVideo.publishedAt.slice(0, 10))}
                  </p>
                  <p className="text-xxs text-zinc-500 font-terminal truncate">
                    {youtubeChannel.channelTitle}
                  </p>
                </div>
              </div>
            ) : (
              <a
                href={youtubeChannel.channelUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xxs font-terminal text-accent hover:text-accent-bright transition-colors"
              >
                {youtubeChannel.channelTitle}
              </a>
            )}
          </div>
        </Accordion>
      )}

      {/* GALERÍA DE VIDEOS — colapsado. */}
      {videos.length > 0 && (
        <Accordion title="Galería de videos" badge={<span className="text-xxs text-zinc-500 font-terminal">{videos.length}</span>}>
          <div className="px-panel py-3">
            <VideoGallery videos={videos} consignatariaName={profile.displayName} />
          </div>
        </Accordion>
      )}

      {/* ============================================================ */}
      {/*  EXTERNAL RESOURCES (catalog, app, etc.)                      */}
      {/* ============================================================ */}
      {externalResources.length > 0 && (
        <Accordion title="Recursos y enlaces">
          <div className="px-panel py-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {externalResources.map((resource, idx) => (
                <a
                  key={idx}
                  href={resource.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackOutboundClick(resource.url, resource.type as 'catalog' | 'website')}
                  className="group flex items-start gap-3 p-3 border border-terminal-border rounded-terminal hover:border-accent/50 hover:bg-zinc-900/50 transition-colors"
                >
                  <div className="flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-terminal bg-zinc-800 group-hover:bg-accent/10 transition-colors">
                    {resource.type === 'catalog' && (
                      <svg className="w-4 h-4 text-zinc-400 group-hover:text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                    )}
                    {resource.type === 'app' && (
                      <svg className="w-4 h-4 text-zinc-400 group-hover:text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
                      </svg>
                    )}
                    {resource.type === 'results' && (
                      <svg className="w-4 h-4 text-zinc-400 group-hover:text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                      </svg>
                    )}
                    {resource.type === 'website' && (
                      <svg className="w-4 h-4 text-zinc-400 group-hover:text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
                      </svg>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-data font-terminal text-zinc-200 group-hover:text-accent transition-colors block">
                      {resource.label}
                    </span>
                    {resource.description && (
                      <span className="text-xxs text-zinc-500 font-terminal line-clamp-1 block mt-0.5">
                        {resource.description}
                      </span>
                    )}
                  </div>
                  <svg className="w-4 h-4 text-zinc-600 group-hover:text-accent flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                  </svg>
                </a>
              ))}
            </div>
          </div>
        </Accordion>
      )}

      {/* ============================================================ */}
      {/*  RELATED CONSIGNATARIAS (same province)                       */}
      {/* ============================================================ */}
      {relatedConsignatarias.length > 0 && (
        <div className="terminal-panel mt-px">
          <div className="terminal-panel-header flex items-center justify-between">
            <span className="section-heading text-xxs">TAMBIÉN EN {profile.province?.toUpperCase() || 'LA ZONA'}</span>
            <Link
              href={`/consignatarias?provincia=${encodeURIComponent(profile.province || '')}`}
              className="text-xxs font-terminal text-accent hover:text-accent-bright transition-colors"
            >
              VER MÁS &rarr;
            </Link>
          </div>
          <div className="px-panel py-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {relatedConsignatarias.map((related) => (
                <Link
                  key={related.slug}
                  href={`/consignatarias/${related.slug}`}
                  className="group flex flex-col items-center gap-2 p-3 bg-zinc-900/50 border border-terminal-border rounded-terminal hover:border-accent/30 hover:bg-zinc-800/50 transition-colors"
                >
                  <IdentityMark slug={related.slug} name={related.name} logoUrl={related.logoUrl} size={48} />
                  <span className="text-xxs font-terminal text-zinc-300 group-hover:text-accent text-center line-clamp-2 transition-colors">
                    {related.name}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* DT-e CTA removed - not relevant for consignatarias viewing their profile */}

      {/* ============================================================ */}
      {/*  AUCTION LIST GROUPED BY MONTH                                */}
      {/* ============================================================ */}
      <div className="terminal-panel mt-px" id="remates">
        <div className="terminal-panel-header flex items-center justify-between">
          <span className="text-zinc-200 text-label tracking-widest">CRONOGRAMA</span>
          <span className="text-xxs text-zinc-500 font-terminal hidden sm:inline">
            {auctions.length} remates &middot; orden cronologico
          </span>
        </div>

        {/* Column headers (desktop only) */}
        <div className="border-b border-terminal-border px-cell py-px2 hidden md:flex items-center gap-0 bg-terminal-panel">
          <span className="w-[56px] flex-shrink-0 text-xxs font-medium uppercase tracking-wider text-zinc-500 font-terminal">Fecha</span>
          <span className="w-[52px] flex-shrink-0 text-xxs font-medium uppercase tracking-wider text-zinc-500 font-terminal">Hora</span>
          <span className="flex-1 min-w-0 text-xxs font-medium uppercase tracking-wider text-zinc-500 font-terminal">Remate</span>
          <span className="w-[140px] flex-shrink-0 text-xxs font-medium uppercase tracking-wider text-zinc-500 font-terminal text-right pr-2">Plaza</span>
          <span className="w-[36px] flex-shrink-0 text-xxs font-medium uppercase tracking-wider text-zinc-500 font-terminal text-right">Prv</span>
        </div>

        {/* Próximos: visibles */}
        {upcomingMonths.map(group => (
          <div key={group.key}>
            <div className="border-b border-terminal-border bg-zinc-900/50 px-cell py-1.5 flex items-center justify-between">
              <span className="text-xxs font-terminal text-accent font-medium tracking-wider">
                {group.label.toUpperCase()}
              </span>
              <span className="text-xxs font-terminal tabular-nums text-zinc-500">
                {group.auctions.length} remate{group.auctions.length !== 1 ? 's' : ''}
              </span>
            </div>
            {group.auctions.map(auction => (
              <ProfileAuctionRow key={auction.id} auction={auction} today={today} especial={findRemateEspecial(auction.consignatariaSlug, auction.date, auction.title)} />
            ))}
          </div>
        ))}

        {upcomingMonths.length === 0 && (
          <div className="px-panel py-6 text-center">
            <p className="text-data text-zinc-500 font-terminal">
              {auctions.length === 0 ? 'No hay remates registrados.' : 'Sin remates próximos programados.'}
            </p>
          </div>
        )}

        {/* Anteriores: desplegable, colapsado por defecto */}
        {pastMonths.length > 0 && (
          <details className="group/past">
            <summary className="border-t border-terminal-border px-cell py-2 cursor-pointer list-none flex items-center gap-2 text-xxs font-terminal text-zinc-500 hover:text-zinc-300">
              <span className="text-zinc-600 transition-transform group-open/past:rotate-90">&#9656;</span>
              Ver {pastRematesTotal} remate{pastRematesTotal !== 1 ? 's' : ''} anterior{pastRematesTotal !== 1 ? 'es' : ''}
            </summary>
            {pastMonths.map(group => (
              <div key={group.key}>
                <div className="border-b border-terminal-border bg-zinc-900/50 px-cell py-1.5 flex items-center justify-between">
                  <span className="text-xxs font-terminal text-zinc-400 font-medium tracking-wider">
                    {group.label.toUpperCase()}
                  </span>
                  <span className="text-xxs font-terminal tabular-nums text-zinc-600">
                    {group.auctions.length}
                  </span>
                </div>
                {group.auctions.map(auction => (
                  <ProfileAuctionRow key={auction.id} auction={auction} today={today} especial={findRemateEspecial(auction.consignatariaSlug, auction.date, auction.title)} />
                ))}
              </div>
            ))}
          </details>
        )}

        {/* Footer */}
        <div className="border-t border-terminal-border px-panel py-1.5 flex items-center justify-between">
          <span className="text-xxs text-zinc-500 font-terminal">
            {auctions.length} resultado{auctions.length !== 1 ? 's' : ''}
          </span>
          <Link href="/remates" className="text-xxs text-accent hover:text-accent-bright font-terminal transition-colors">
            VER TODOS LOS REMATES
          </Link>
        </div>
      </div>

      {/* ============================================================ */}
      {/*  REPORTAR ERROR                                               */}
      {/* ============================================================ */}
      <div className="text-center py-4">
        <a
          href={`mailto:agro@memola.com.ar?subject=${encodeURIComponent(`Error en perfil: ${profile.displayName}`)}&body=${encodeURIComponent(`Hola,\n\nEncontre un error en el perfil de ${profile.displayName}:\nhttps://www.consignatarias.com.ar/consignatarias/${profile.canonicalSlug}\n\nDescripcion del error:\n`)}`}
          className="text-xxs font-terminal text-zinc-500 hover:text-zinc-400 transition-colors"
        >
          Reportar error
        </a>
      </div>

      {/* BARRA STICKY MOBILE — próximo remate + WhatsApp; absorbe el FAB flotante
          (que tapaba el cronograma). Solo <md. */}
      <StickyBar
        nextDateLabel={upcoming.length > 0 ? `${fmtDate(upcoming[0].date)}${upcoming[0].time ? ` · ${upcoming[0].time}` : ''} — ${upcoming[0].title}` : null}
        isLive={upcoming.length > 0 && getEffectiveStatus(upcoming[0].date, upcoming[0].time, today) === 'live'}
        whatsapp={profile.whatsapp || null}
        onSeeRemates={() => {}}
      />
    </div>
  )
}
