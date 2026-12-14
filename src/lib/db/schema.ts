// Database schema for consignatarias platform
// Currently used as TypeScript types — DB connection added later

/** Pin de mapa de un remate (ver `src/lib/remates-enriq.ts`). */
export interface PinRemate {
  lat: number
  lng: number
  /** 'predio' = el lugar del remate; 'localidad' = centro del pueblo. */
  precision: 'predio' | 'localidad'
  predio: string | null
  maps_url: string
}

export interface Auction {
  id: number
  title: string
  consignatariaName: string
  consignatariaSlug: string
  date: string        // ISO date "YYYY-MM-DD"
  time: string | null // "HH:MM" or null for all-day events
  location: string    // "Ciudad, Provincia"
  province: string    // denormalized for filtering
  type: 'invernada' | 'cria' | 'reproductores' | 'general' | 'especial'
  mainCategory: 'terneros' | 'novillos' | 'vaca_gorda' | 'vaquillonas' | 'toros' | 'mixto'
  estimatedHeads: number | null
  description: string
  youtubeUrl: string | null
  catalogUrl: string | null
  source: 'web' | 'social' | 'tv' | 'manual'
  sourceUrl: string | null
  status: 'scheduled' | 'live' | 'completed'
  featured?: boolean
  /** Flyer del remate subido por la firma desde su panel (URL pública). */
  flyerUrl?: string | null
  /** id en `consignataria_auctions` cuando el remate lo cargó o corrigió la firma. */
  firmaAuctionId?: number
  /** Enriquecido al leer (`conEnriq`): pin del lugar y logo de la firma. */
  pin?: PinRemate | null
  logoUrl?: string | null
  /** Predio donde se hace el remate (CACG `building_name`), para pines de mapa a nivel predio. */
  venue?: string | null
  /** Web de la firma (CACG `www`), normalizada a https://. */
  firmWebsite?: string | null
}

export interface FeaturedLink {
  id: number
  title: string
  url: string
  type: 'video' | 'pdf' | 'nota' | 'guia'
  description: string
}

// Type labels for display
export const typeLabels: Record<Auction['type'], string> = {
  invernada: 'Invernada',
  cria: 'Cría',
  reproductores: 'Reproductores',
  general: 'General',
  especial: 'Especial',
}

export const categoryLabels: Record<Auction['mainCategory'], string> = {
  terneros: 'Terneros',
  novillos: 'Novillos',
  vaca_gorda: 'Vaca Gorda',
  vaquillonas: 'Vaquillonas',
  toros: 'Toros',
  mixto: 'Mixto',
}

export const statusLabels: Record<Auction['status'], string> = {
  scheduled: 'Programado',
  live: 'En vivo',
  completed: 'Finalizado',
}

// ----------------------------------------------------------------
// Video Catalogs (v1.7.0)
// ----------------------------------------------------------------

export type VideoType = 'remate' | 'lote' | 'institucional' | 'tour'

export interface ConsignatariaVideo {
  id: string
  consignatariaId: string
  youtubeVideoId: string
  title: string
  description: string | null
  remateId: number | null
  videoType: VideoType
  publishedAt: string | null
  thumbnailUrl: string | null
  durationSeconds: number | null
  viewCount: number
  createdAt: string
  updatedAt: string
  isFeatured: boolean
  sortOrder: number
}

export interface VideoMetadata {
  videoId: string
  title: string
  description: string
  thumbnailUrl: string
  publishedAt: string
  durationSeconds: number
  viewCount: number
  channelTitle: string
}

export const videoTypeLabels: Record<VideoType, string> = {
  remate: 'Remate',
  lote: 'Lote',
  institucional: 'Institucional',
  tour: 'Recorrida',
}
