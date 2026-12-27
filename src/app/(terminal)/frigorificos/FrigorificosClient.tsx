'use client'

import { useState, useMemo, useEffect, useRef } from 'react'
import Link from 'next/link'
import type { FilaFrigorifico } from '@/lib/frigorificos/listado'
import summaryData from '@/lib/data/frigorificos-summary.json'
import { trackSearch, trackFilterApply } from '@/lib/analytics'
import { ProvinceLinkGrid } from '@/components/seo/ProvinceLinkGrid'
import { EmptyState } from '@/components/ui'

/* ------------------------------------------------------------------ */
/*  TYPES                                                              */
/* ------------------------------------------------------------------ */
interface Frigorifico {
  cuit: string
  name: string
  matricula: string
  province: string
  stage: number
  /** True if cuit appears in the current SENASA snapshot (Ciclo I/II/III). */
  senasaActive: boolean
}

interface ProvinceSummary {
  province: string
  count: number
  pct: number
}

/* ------------------------------------------------------------------ */
/*  DATA                                                               */
/* ------------------------------------------------------------------ */
const summary = summaryData as {
  total: number
  byProvince: Record<string, number>
  byStage: Record<string, number>
  topProvinces: ProvinceSummary[]
}

/* ------------------------------------------------------------------ */
/*  PROVINCE ABBREVIATIONS                                             */
/* ------------------------------------------------------------------ */
const PROVINCE_ABBR: Record<string, string> = {
  'BUENOS AIRES': 'BSAS',
  'CATAMARCA': 'CATA',
  'CHACO': 'CHAC',
  'CHUBUT': 'CHUB',
  'CORDOBA': 'CORD',
  'CORRIENTES': 'CORR',
  'ENTRE RIOS': 'RIOS',
  'FORMOSA': 'FORM',
  'JUJUY': 'JUJU',
  'LA PAMPA': 'LPAM',
  'LA RIOJA': 'LRIO',
  'MENDOZA': 'MEND',
  'MISIONES': 'MISI',
  'NEUQUEN': 'NEUQ',
  'RIO NEGRO': 'RNEG',
  'SALTA': 'SALT',
  'SAN JUAN': 'SJUA',
  'SAN LUIS': 'SLUI',
  'SANTA CRUZ': 'SCRU',
  'SANTA FE': 'STFE',
  'SANTIAGO DEL ESTERO': 'SEST',
  'TIERRA DEL FUEGO': 'TFUE',
  'TUCUMAN': 'TUCU',
}

function abbr(province: string): string {
  return PROVINCE_ABBR[province] || province.slice(0, 4).toUpperCase()
}

/* ------------------------------------------------------------------ */
/*  PROVINCE → SSG SLUG (keep in sync with _views/FrigorificoProvinceView) */
/* ------------------------------------------------------------------ */
const PROVINCE_SLUG: Record<string, { slug: string; display: string }> = {
  'BUENOS AIRES': { slug: 'buenos-aires', display: 'Buenos Aires' },
  'CATAMARCA': { slug: 'catamarca', display: 'Catamarca' },
  'CHACO': { slug: 'chaco', display: 'Chaco' },
  'CHUBUT': { slug: 'chubut', display: 'Chubut' },
  'CORDOBA': { slug: 'cordoba', display: 'Córdoba' },
  'CORRIENTES': { slug: 'corrientes', display: 'Corrientes' },
  'ENTRE RIOS': { slug: 'entre-rios', display: 'Entre Ríos' },
  'FORMOSA': { slug: 'formosa', display: 'Formosa' },
  'JUJUY': { slug: 'jujuy', display: 'Jujuy' },
  'LA PAMPA': { slug: 'la-pampa', display: 'La Pampa' },
  'MENDOZA': { slug: 'mendoza', display: 'Mendoza' },
  'MISIONES': { slug: 'misiones', display: 'Misiones' },
  'NEUQUEN': { slug: 'neuquen', display: 'Neuquén' },
  'RIO NEGRO': { slug: 'rio-negro', display: 'Río Negro' },
  'SALTA': { slug: 'salta', display: 'Salta' },
  'SAN JUAN': { slug: 'san-juan', display: 'San Juan' },
  'SAN LUIS': { slug: 'san-luis', display: 'San Luis' },
  'SANTA CRUZ': { slug: 'santa-cruz', display: 'Santa Cruz' },
  'SANTA FE': { slug: 'santa-fe', display: 'Santa Fe' },
  'SANTIAGO DEL ESTERO': { slug: 'santiago-del-estero', display: 'Santiago del Estero' },
  'TIERRA DEL FUEGO': { slug: 'tierra-del-fuego', display: 'Tierra del Fuego' },
  'TUCUMAN': { slug: 'tucuman', display: 'Tucumán' },
}

/* GSC-driven priority (provincialPages with frigoríficos-en-X demand). These
   provinces surface first in the crawleable grid regardless of raw count. */
const FRIG_GSC_PRIORITY: Record<string, number> = {
  'santa-fe': 4,
  'entre-rios': 3,
  'buenos-aires': 2,
  'tucuman': 1,
}

/* ------------------------------------------------------------------ */
/*  STAGE HELPERS                                                      */
/* ------------------------------------------------------------------ */
/** Rótulo visible del ciclo SENASA (el dato sigue siendo `stage` 1/2/3). */
function cicloRomano(stage: number): string {
  return ['', 'I', 'II', 'III'][stage] ?? String(stage)
}

function stageColor(stage: number): string {
  if (stage === 1) return 'val-positive'
  if (stage === 2) return 'val-warning'
  return 'val-negative'
}

/* ------------------------------------------------------------------ */
/*  STAGE BAR CLASS                                                    */
/* ------------------------------------------------------------------ */
function stageBarFillClass(stage: number): string {
  if (stage === 1) return 'gradient-bar-fill-positive'
  if (stage === 2) return 'gradient-bar-fill-warning'
  return 'gradient-bar-fill-negative'
}

/* ------------------------------------------------------------------ */
/*  SORT HELPERS                                                       */
/* ------------------------------------------------------------------ */
type SortField = 'matricula' | 'name' | 'province' | 'stage'
type SortDir = 'asc' | 'desc'

function compareFn(field: SortField, dir: SortDir) {
  return (a: Frigorifico, b: Frigorifico): number => {
    let cmp = 0
    switch (field) {
      case 'matricula':
        cmp = Number(a.matricula) - Number(b.matricula)
        break
      case 'name':
        cmp = a.name.localeCompare(b.name, 'es')
        break
      case 'province':
        cmp = a.province.localeCompare(b.province, 'es')
        break
      case 'stage':
        cmp = a.stage - b.stage
        break
    }
    return dir === 'asc' ? cmp : -cmp
  }
}

/* ------------------------------------------------------------------ */
/*  SORT HEADER                                                        */
/* ------------------------------------------------------------------ */
function SortHeader({
  label,
  field,
  currentField,
  currentDir,
  onSort,
  className = '',
}: {
  label: string
  field: SortField
  currentField: SortField
  currentDir: SortDir
  onSort: (field: SortField) => void
  className?: string
}) {
  const isActive = currentField === field
  const arrow = isActive ? (currentDir === 'asc' ? ' \u25B2' : ' \u25BC') : ''
  return (
    <th
      className={`max-sm:h-14 cursor-pointer select-none hover:text-zinc-300 transition-colors ${className}`}
      onClick={() => onSort(field)}
    >
      {label}
      {isActive && <span className="text-accent">{arrow}</span>}
    </th>
  )
}

/* ================================================================== */
/*  PAGE COMPONENT                                                     */
/* ================================================================== */
/** Filas que se pintan de entrada. La tabla entera eran ~1 MB de HTML; las fichas
    siguen enlazadas una por una desde las páginas de provincia. */
const FILAS_INICIALES = 100

export default function FrigorificosPage({
  filas,
  provincias,
}: {
  filas: FilaFrigorifico[]
  provincias: string[]
}) {
  const frigorificos = useMemo<Frigorifico[]>(
    () =>
      filas.map(([cuit, name, matricula, prov, stage, activo]) => ({
        cuit,
        name,
        matricula,
        province: provincias[prov] ?? '',
        stage,
        senasaActive: activo === 1,
      })),
    [filas, provincias],
  )
  const [limite, setLimite] = useState(FILAS_INICIALES)

  /* -- Filter state ------------------------------------------------ */
  const [search, setSearch] = useState('')
  const [filterProvince, setFilterProvince] = useState('')
  const [filterStage, setFilterStage] = useState('')

  /* -- Sort state -------------------------------------------------- */
  const [sortField, setSortField] = useState<SortField>('matricula')
  const [sortDir, setSortDir] = useState<SortDir>('asc')

  function handleSort(field: SortField) {
    if (field === sortField) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortField(field)
      setSortDir('asc')
    }
  }

  /* -- Province list for sidebar ----------------------------------- */
  const provinces = useMemo(
    () =>
      Object.entries(summary.byProvince)
        .sort((a, b) => b[1] - a[1])
        .map(([province, count]) => ({ province, count })),
    [],
  )

  /* -- Unique province list for dropdown (sorted alpha) ------------ */
  const provinceOptions = useMemo(
    () => Object.keys(summary.byProvince).sort((a, b) => a.localeCompare(b, 'es')),
    [],
  )

  /* -- SSG-crawleable province links (GSC demand first, then count) - */
  const provinceLinks = useMemo(
    () =>
      Object.entries(summary.byProvince)
        .map(([province, count]) => {
          const ref = PROVINCE_SLUG[province]
          return ref ? { slug: ref.slug, name: ref.display, count } : null
        })
        .filter((x): x is { slug: string; name: string; count: number } => x !== null)
        .sort(
          (a, b) =>
            (FRIG_GSC_PRIORITY[b.slug] ?? 0) - (FRIG_GSC_PRIORITY[a.slug] ?? 0) ||
            b.count - a.count,
        ),
    [],
  )

  /* -- Debounced search tracking ----------------------------------- */
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => {
    if (!search.trim()) return
    if (searchTimer.current) clearTimeout(searchTimer.current)
    searchTimer.current = setTimeout(() => {
      const q = search.trim().toLowerCase()
      const count = frigorificos.filter((f) => f.name.toLowerCase().includes(q)).length
      trackSearch(q, count, 'frigorificos')
    }, 800)
    return () => { if (searchTimer.current) clearTimeout(searchTimer.current) }
  }, [search, frigorificos])

  /* -- Filtered + sorted data -------------------------------------- */
  const filtered = useMemo(() => {
    let result = frigorificos

    if (search.trim()) {
      const q = search.trim().toLowerCase()
      result = result.filter((f) => f.name.toLowerCase().includes(q))
    }

    if (filterProvince) {
      result = result.filter((f) => f.province === filterProvince)
    }

    if (filterStage) {
      result = result.filter((f) => f.stage === Number(filterStage))
    }

    return [...result].sort(compareFn(sortField, sortDir))
  }, [frigorificos, search, filterProvince, filterStage, sortField, sortDir])

  /* -- Stage stats ------------------------------------------------- */
  const maxProvince = summary.topProvinces[0]?.count ?? 1
  const stageTotal = summary.total

  const stages = [
    { stage: 1, count: summary.byStage['1'] ?? 0 },
    { stage: 2, count: summary.byStage['2'] ?? 0 },
    { stage: 3, count: summary.byStage['3'] ?? 0 },
  ]

  const maxStage = Math.max(...stages.map((s) => s.count))

  /* -- Render ------------------------------------------------------ */
  return (
    <div className="flex flex-col h-full">
      {/* ── PAGE HEADER ──────────────────────────────────────────── */}
      <div className="border-b border-terminal-border bg-terminal-panel px-4 py-2 flex max-sm:flex-wrap max-sm:gap-2 items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-3">
          <span className="section-heading text-label uppercase tracking-widest text-zinc-100" aria-label="Sección frigoríficos">
            FRIGORIFICOS
          </span>
          <span className="text-zinc-500 font-terminal text-xxs">&mdash;</span>
          <span className="text-xxs font-terminal uppercase tracking-wider text-zinc-500">
            Registro Nacional SENASA
          </span>
        </div>
        <div className="flex max-sm:flex-wrap items-center gap-4">
          <span className="text-xxs font-terminal text-zinc-500 uppercase tracking-wider">
            Mostrando{' '}
            <span className="text-zinc-300 tabular-nums">{filtered.length}</span>
            {' '}de{' '}
            <span className="text-zinc-300 tabular-nums">{summary.total}</span>
          </span>
          <span className="terminal-tag text-xxs">
            <span className="tabular-nums text-zinc-300">{summary.total}</span>
            <span className="ml-1 text-zinc-500">registros</span>
          </span>
        </div>
      </div>

      {/* ── MAIN CONTENT ─────────────────────────────────────────── */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row">
        {/* ── LEFT SIDEBAR: Filters + Province list ───────────────── */}
        <aside className="w-full lg:w-64 xl:w-72 border-b lg:border-b-0 lg:border-r border-terminal-border glass-panel flex-shrink-0 overflow-y-auto">
          {/* -- FILTROS -------------------------------------------- */}
          <div className="terminal-panel-header flex items-center justify-between">
            <span>FILTROS</span>
            {(search || filterProvince || filterStage) && (
              <button
                onClick={() => {
                  setSearch('')
                  setFilterProvince('')
                  setFilterStage('')
                }}
                className="text-xxs text-accent hover:text-accent-bright transition-colors"
              >
                LIMPIAR
              </button>
            )}
          </div>
          <div className="terminal-panel-body space-y-2">
            {/* Search */}
            <input
              type="text"
              placeholder="Buscar razon social..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="terminal-input"
            />

            {/* Province dropdown */}
            <select
              value={filterProvince}
              onChange={(e) => { setFilterProvince(e.target.value); if (e.target.value) trackFilterApply('province', e.target.value) }}
              className="terminal-input"
            >
              <option value="">Todas las provincias</option>
              {provinceOptions.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>

            {/* Stage dropdown */}
            <select
              value={filterStage}
              onChange={(e) => { setFilterStage(e.target.value); if (e.target.value) trackFilterApply('type', e.target.value) }}
              className="terminal-input"
            >
              <option value="">Todos los ciclos</option>
              <option value="1">Ciclo I</option>
              <option value="2">Ciclo II</option>
              <option value="3">Ciclo III</option>
            </select>
          </div>

          {/* -- REGISTRAR CTA ---------------------------------------- */}
          <div className="px-panel py-3">
            <Link
              href="/frigorificos/verificar"
              rel="nofollow"
              className="flex items-center gap-2 w-full px-3 py-2 bg-positive/10 border border-positive/30 text-positive text-xxs font-terminal uppercase tracking-wider hover:bg-positive/20 transition-colors shadow-live-glow"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-positive animate-pulse-live" />
              Registrar frigorifico
            </Link>
            <p className="text-xxs text-zinc-500 font-terminal mt-1.5 leading-relaxed">
              Sos dueño o representante de un frigorifico? Registrate para reclamar tu perfil.
            </p>
          </div>

          {/* -- PROVINCIAS (sidebar list) -------------------------- */}
          <h2 className="terminal-panel-header mt-0">FRIGORÍFICOS POR PROVINCIA</h2>
          <div className="terminal-panel-body">
            <div className="flex flex-wrap gap-2 sm:gap-1.5">
              {provinces.map(({ province, count }) => {
                const isActive = filterProvince === province
                return (
                  <button
                    key={province}
                    onClick={() =>
                      setFilterProvince((prev) => (prev === province ? '' : province))
                    }
                    className={`rounded-terminal px-2 py-0.5 text-data font-terminal transition-colors flex items-center gap-1.5 ${
                      isActive
                        ? 'bg-accent/10 border border-accent/30 text-accent'
                        : 'bg-terminal-panel border border-terminal-border text-zinc-400 hover:text-zinc-200 hover:border-zinc-600'
                    }`}
                  >
                    <span className="truncate">{abbr(province)}</span>
                    <span className="tabular-nums text-zinc-500 text-xxs">{count}</span>
                  </button>
                )
              })}
            </div>
          </div>
        </aside>

        {/* ── RIGHT CONTENT ───────────────────────────────────────── */}
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
          {/* ── PROVINCE LINK GRID (SSG-crawleable) ─────────────────── */}
          <div className="border-b border-terminal-border flex-shrink-0">
            <ProvinceLinkGrid
              items={provinceLinks}
              hub="/frigorificos"
              silo="frigorificos"
              basePath="/frigorificos"
              unit={{ singular: 'planta', plural: 'plantas' }}
              heading="VER FRIGORÍFICOS POR PROVINCIA"
            />
          </div>

          {/* ── TOP CHARTS ROW ──────────────────────────────────────── */}
          <div className="grid grid-cols-1 md:grid-cols-2 border-b border-terminal-border flex-shrink-0">
            {/* -- STAGE DISTRIBUTION -------------------------------- */}
            <div className="border-b md:border-b-0 md:border-r border-terminal-border">
              <h2 className="terminal-panel-header">
                DISTRIBUCIÓN DE FRIGORÍFICOS POR CICLO
              </h2>
              <div className="terminal-panel-body space-y-1.5">
                {stages.map(({ stage, count }) => {
                  const pct = stageTotal > 0 ? ((count / stageTotal) * 100).toFixed(0) : '0'
                  return (
                    <div key={stage} className="flex items-center gap-2 text-data font-terminal">
                      <span className={`w-20 ${stageColor(stage)} tabular-nums`}>
                        CICLO {cicloRomano(stage)}
                      </span>
                      <div className="gradient-bar flex-1 h-3">
                        <div
                          className={`${stageBarFillClass(stage)} h-full`}
                          style={{ width: `${maxStage > 0 ? (count / maxStage) * 100 : 0}%` }}
                        />
                      </div>
                      <span className="tabular-nums text-zinc-300 w-8 text-right">{count}</span>
                      <span className="tabular-nums text-zinc-500 w-10 text-right">({pct}%)</span>
                    </div>
                  )
                })}

                {/* Stage legend */}
                <div className="terminal-divider-dashed" />
                <div className="flex gap-4 text-xxs text-zinc-500 font-terminal">
                  <span>
                    <span className="val-positive">I</span> Faena + desposte
                  </span>
                  <span>
                    <span className="val-warning">II</span> Desposte
                  </span>
                  <span>
                    <span className="val-negative">III</span> Depósito
                  </span>
                </div>
              </div>
            </div>

            {/* -- PROVINCE DISTRIBUTION ----------------------------- */}
            <div>
              <div className="terminal-panel-header">
                COBERTURA POR PROVINCIA
              </div>
              <div className="terminal-panel-body space-y-2 sm:space-y-0.5 max-h-64 sm:max-h-48 overflow-y-auto">
                {summary.topProvinces.map(({ province, count }) => {
                  const isActive = filterProvince === province
                  return (
                    <div
                      key={province}
                      className="flex items-center gap-2 text-data font-terminal group min-h-12 sm:min-h-0 cursor-pointer hover:bg-accent/5 px-0.5"
                      onClick={() =>
                        setFilterProvince((prev) => (prev === province ? '' : province))
                      }
                    >
                      <span
                        className={`w-10 text-xxs tracking-wider flex-shrink-0 ${
                          isActive ? 'text-accent' : 'text-zinc-500'
                        } group-hover:text-accent transition-colors`}
                      >
                        {abbr(province)}
                      </span>
                      <div className="gradient-bar flex-1 h-2.5">
                        <div
                          className={`gradient-bar-fill h-full transition-all ${
                            isActive ? 'opacity-100' : 'opacity-60 group-hover:opacity-100'
                          }`}
                          style={{ width: `${maxProvince > 0 ? (count / maxProvince) * 100 : 0}%` }}
                        />
                      </div>
                      <span className="tabular-nums text-zinc-400 w-6 text-right flex-shrink-0">
                        {count}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          {/* ── MAIN TABLE ─────────────────────────────────────────── */}
          <div className="flex-1 min-h-0 max-sm:overflow-x-auto overflow-auto">
            <table className="terminal-table max-sm:min-w-[44rem] max-sm:[&_a]:inline-flex max-sm:[&_a]:items-center max-sm:[&_a]:min-h-12">
              <thead>
                <tr>
                  <SortHeader
                    label="MATRICULA"
                    field="matricula"
                    currentField={sortField}
                    currentDir={sortDir}
                    onSort={handleSort}
                    className="w-24"
                  />
                  <SortHeader
                    label="RAZON SOCIAL"
                    field="name"
                    currentField={sortField}
                    currentDir={sortDir}
                    onSort={handleSort}
                  />
                  <SortHeader
                    label="PROV"
                    field="province"
                    currentField={sortField}
                    currentDir={sortDir}
                    onSort={handleSort}
                    className="w-16"
                  />
                  <SortHeader
                    label="CICLO"
                    field="stage"
                    currentField={sortField}
                    currentDir={sortDir}
                    onSort={handleSort}
                    className="w-16 text-center"
                  />
                  <th className="w-20"></th>
                </tr>
              </thead>
              <tbody key={`${sortField}-${sortDir}`}>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={5}>
                      <EmptyState
                        icon="frigorifico"
                        title="No se encontraron frigoríficos"
                        sub={search ? `Sin resultados para "${search}"` : 'Probá ajustando los filtros'}
                        cta={
                          <button
                            onClick={() => {
                              setSearch('')
                              setFilterProvince('')
                              setFilterStage('')
                            }}
                            className="w-full sm:w-auto px-3 py-1.5 text-xxs text-accent hover:text-accent-bright font-terminal transition-colors border border-accent/30 rounded hover:bg-accent/10"
                          >
                            LIMPIAR FILTROS
                          </button>
                        }
                      />
                    </td>
                  </tr>
                ) : (
                  filtered.slice(0, limite).map((f, i) => (
                    <tr
                      key={f.cuit}
                      className={`hover:bg-accent/[0.03] transition-colors cursor-pointer ${
                        i < 30 ? 'row-enter' : ''
                      }`}
                      style={i < 30 ? { animationDelay: `${i * 20}ms` } : undefined}
                    >
                      <td className="tabular-nums text-zinc-500">
                        <Link href={`/frigorificos/${f.cuit}`} className="hover:text-zinc-300 transition-colors">
                          {f.matricula}
                        </Link>
                      </td>
                      <td className="sm:cell-truncate max-w-xs max-sm:whitespace-normal">
                        <Link href={`/frigorificos/${f.cuit}`} className="text-zinc-200 hover:text-accent transition-colors">
                          {f.name}
                        </Link>
                        {f.senasaActive === false && (
                          <span
                            className="ml-1.5 inline-flex items-center text-xxs font-terminal uppercase tracking-wider px-1 py-0.5 border border-zinc-700 text-zinc-500 rounded-terminal align-middle"
                            title="Este CUIT no aparece en el último cruce con el registro SENASA Ciclo I/II/III. Posible inactividad — verificá antes de operar."
                          >
                            sin SENASA
                          </span>
                        )}
                      </td>
                      <td className="text-zinc-500 text-xxs tracking-wider">
                        {abbr(f.province)}
                      </td>
                      <td className={`text-center tabular-nums ${stageColor(f.stage)}`}>
                        {cicloRomano(f.stage)}
                      </td>
                      <td className="text-right">
                        <Link
                          href={`/frigorificos/verificar?cuit=${f.cuit}`}
                          rel="nofollow"
                          className="text-positive sm:text-positive/60 hover:text-positive text-xxs font-terminal uppercase tracking-wider transition-colors"
                        >
                          Reclamar
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            {filtered.length > limite && (
              <div className="border-t border-terminal-border px-4 py-2 text-center">
                <button
                  type="button"
                  onClick={() => setLimite(filtered.length)}
                  className="w-full sm:w-auto px-3 py-1.5 text-xxs text-accent hover:text-accent-bright font-terminal transition-colors border border-accent/30 rounded hover:bg-accent/10"
                >
                  Ver los {filtered.length - limite} restantes
                </button>
              </div>
            )}
          </div>

          {/* ── FOOTER STATUS BAR ──────────────────────────────────── */}
          <div className="border-t border-terminal-border bg-terminal-panel px-4 py-1 flex max-sm:flex-wrap max-sm:gap-2 items-center justify-between flex-shrink-0">
            <div className="flex max-sm:flex-wrap items-center gap-4 text-xxs font-terminal text-zinc-500">
              <span>
                SRC: <span className="text-zinc-500">SENASA / MAGyP</span>
              </span>
              <span className="text-terminal-border">|</span>
              <span>
                TOTAL:{' '}
                <span className="text-zinc-400 tabular-nums">{summary.total}</span>
              </span>
              <span className="text-terminal-border">|</span>
              <span>
                CICLO I:{' '}
                <span className="val-positive tabular-nums">{summary.byStage['1']}</span>
                {' '}II:{' '}
                <span className="val-warning tabular-nums">{summary.byStage['2']}</span>
                {' '}III:{' '}
                <span className="val-negative tabular-nums">{summary.byStage['3']}</span>
              </span>
            </div>
            <div className="text-xxs font-terminal text-zinc-500">
              <span className="tabular-nums text-zinc-500">{filtered.length}</span>
              <span className="mx-1">/</span>
              <span className="tabular-nums">{summary.total}</span>
              <span className="ml-1">visible</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
