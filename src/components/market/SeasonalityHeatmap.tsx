import { estacionalidadInmagUsd } from '@/lib/charts/estacionalidad-usd'
import { heatmapSvg } from '@/lib/charts/svg'
import SeasonalityView from './SeasonalityView'

const RECENT_YEARS = 3 // free window — enough to read the seasonal pattern

/**
 * Seasonality heatmap: mes × año del INMAG en dólares, color por la razón de cada
 * mes contra su media móvil centrada (la cuenta de `estacionalidad()`, la misma
 * del MCP). En pesos, la inflación pintaba siempre diciembre arriba y enero abajo.
 * Server-rendered SVG, SSG-friendly. Free users see the recent years; PRO
 * unlocks the full decade (gate handled client-side in SeasonalityView).
 */
export async function SeasonalityHeatmap() {
  const datos = await estacionalidadInmagUsd()
  if (!datos) return null
  const cells = datos.celdas

  const allYears = Array.from(new Set(cells.map((c) => c.year))).sort((a, b) => a - b)
  const recentYears = allYears.slice(-RECENT_YEARS)
  const recentCells = cells.filter((c) => recentYears.includes(c.year))

  const opts = { cellSize: 40, formatCell: () => '' }
  const fullSvg = heatmapSvg(cells, opts)
  const recentSvg = heatmapSvg(recentCells, opts)

  return (
    <div className="terminal-panel relative overflow-hidden">
      <div className="terminal-panel-header">
        Estacionalidad — INMAG en dólares, mes × año
      </div>
      <SeasonalityView
        recentSvg={recentSvg}
        fullSvg={fullSvg}
        recentYears={RECENT_YEARS}
        fullFromYear={allYears[0]}
      />
      <div className="px-panel pb-3 text-zinc-500 text-xxs">
        Cada mes en dólares contra los doce meses centrados en él (azul = más caro
        que su entorno, rosa = más barato). En dólares, porque en pesos se ve la
        inflación y no la época del año. Los últimos seis meses todavía no tienen lectura.
      </div>
    </div>
  )
}
