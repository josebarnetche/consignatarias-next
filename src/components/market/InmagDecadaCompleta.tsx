import { estacionalidadInmagUsd } from '@/lib/charts/estacionalidad-usd'
import { heatmapSvg } from '@/lib/charts/svg'
import { HeroNumber, StatPill } from '@/components/pro'
import InmagSeasonalityGate from './InmagSeasonalityGate'
import InmagHistoryExport from './InmagHistoryExport'
import { EmptyState } from '@/components/ui'

const RECENT_YEARS = 3 // free window — enough to read the seasonal shape
const MONTHS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

interface MonthSignal {
  month: number // 1-12
  indice: number // índice estacional en USD: 1,00 = un mes cualquiera
  samples: number // años con dato para este mes
}

/** Índice → porcentaje legible: 1,119 → "+11,9 %". */
const pct = (indice: number) => {
  const v = (indice - 1) * 100
  return `${v >= 0 ? '+' : '−'}${Math.abs(v).toFixed(1).replace('.', ',')} %`
}

/**
 * "La década completa" — histórico + estacionalidad del INMAG.
 *
 *   1. Estacionalidad mes×año como DECISIÓN (gancho gratis + ranking PRO).
 *   2. Descarga CSV del histórico completo (gated <ProReveal>, count real).
 *
 * El mejor y el peor mes salen de `estacionalidad()` sobre el INMAG EN DÓLARES,
 * la misma cuenta que el MCP (`price_seasonality`). Hasta el 22-12-2026 se
 * calculaban con el z-score de cada mes contra su año en PESOS: la inflación
 * dentro del año ponía siempre a diciembre como el mejor mes y a enero como el
 * peor, cuando en dólares los más caros son febrero y marzo y los más baratos
 * septiembre y octubre. Nada se fabrica: todo sale de la serie real.
 */
export async function InmagDecadaCompleta() {
  const datos = await estacionalidadInmagUsd()

  if (!datos) {
    return (
      <div className="terminal-panel">
        <div className="terminal-panel-header">La década completa — histórico + estacionalidad</div>
        <EmptyState icon="indice" compact title="Todavía no hay serie suficiente para leer el patrón estacional." />
      </div>
    )
  }

  const { estacionalidad: e, celdas: cells, ruedasInmag } = datos
  const allYears = Array.from(new Set(cells.map((c) => c.year))).sort((a, b) => a - b)
  const fromYear = allYears[0]
  const toYear = allYears[allYears.length - 1]
  const recentYears = allYears.slice(-RECENT_YEARS)
  const recentCells = cells.filter((c) => recentYears.includes(c.year))

  // DECISIÓN: índice > 1 → el mes suele estar caro para su época (mejor para
  // vender); < 1 → suele estar barato (peor para vender / mejor para comprar).
  const signals: MonthSignal[] = e.indicePorMes.map((x) => ({
    month: x.mes,
    indice: x.indice,
    samples: x.anios,
  }))

  signals.sort((a, b) => b.indice - a.indice)
  const best = signals[0]
  const worst = signals[signals.length - 1]
  const currentMonth = new Date().getMonth() + 1
  const current = signals.find((s) => s.month === currentMonth)
  const currentRank = signals.findIndex((s) => s.month === currentMonth) // -1 si sin datos

  const maxDev = Math.max(0.0001, ...signals.map((s) => Math.abs(s.indice - 1)))
  const toBar = (indice: number) => Math.round(50 + ((indice - 1) / maxDev) * 50)

  const opts = { cellSize: 40, formatCell: () => '' }
  const recentSvg = heatmapSvg(recentCells, opts)

  const currentReading = current
    ? current.indice >= 1.03
      ? `${MONTHS[currentMonth - 1]} suele estar ${pct(current.indice)} sobre un mes cualquiera, medido en dólares: históricamente uno de los meses más firmes para vender.`
      : current.indice <= 0.97
        ? `${MONTHS[currentMonth - 1]} suele estar ${pct(current.indice)} contra un mes cualquiera, medido en dólares: históricamente un mes flojo; el patrón premia esperar.`
        : `${MONTHS[currentMonth - 1]} es un mes neutro (${pct(current.indice)} en dólares): el patrón estacional no inclina la balanza ni a vender ni a retener.`
    : 'Sin datos suficientes del mes en curso.'

  const fullPanel = (
    <div className="space-y-5">
      <div className="space-y-2.5">
        {signals.map((s) => (
          <StatPill
            key={s.month}
            label={`${MONTHS[s.month - 1]} · ${s.samples} año${s.samples === 1 ? '' : 's'}`}
            value={toBar(s.indice)}
            tone={s.indice >= 1.03 ? 'positive' : s.indice <= 0.97 ? 'negative' : 'neutral'}
            suffix=""
          />
        ))}
      </div>
      <div className="border-t border-terminal-border pt-4 grid sm:grid-cols-2 gap-4">
        <HeroNumber
          label="Mejor mes para vender (histórico)"
          value={MONTHS[best.month - 1]}
          sub={`${pct(best.indice)} en dólares · ${best.samples} años`}
          tone="positive"
        />
        <HeroNumber
          label="Peor mes para vender (histórico)"
          value={MONTHS[worst.month - 1]}
          sub={`${pct(worst.indice)} en dólares · ${worst.samples} años`}
          tone="negative"
        />
      </div>
      <p className="text-zinc-500 text-xxs">
        La barra mide la firmeza estacional de cada mes en dólares (50 = neutro;
        verde = suele estar caro para su época, rojo = suele estar barato). Decisión: si tu ventana
        de venta es flexible, corré la hacienda hacia los meses verdes.
      </p>
    </div>
  )

  return (
    <div className="space-y-4">
      {/* Sub-producto 1 — estacionalidad como decisión */}
      <div className="terminal-panel relative overflow-hidden">
        <div className="terminal-panel-header">Estacionalidad — INMAG en dólares, mes × año</div>
        <InmagSeasonalityGate
          recentSvg={recentSvg}
          recentYears={RECENT_YEARS}
          fullFromYear={fromYear}
          toYear={toYear}
          bestMonth={MONTHS[best.month - 1]}
          worstMonth={MONTHS[worst.month - 1]}
          currentMonth={MONTHS[currentMonth - 1]}
          currentReading={currentReading}
          currentRank={currentRank}
          totalMonths={signals.length}
          fullPanel={fullPanel}
        />
        <div className="px-panel pb-3 text-zinc-500 text-xxs">
          Cada mes del INMAG en dólares (al blue) contra el promedio de los doce meses
          centrados en él (azul = más caro que su entorno, rosa = más barato). Se mide
          en dólares porque una serie en pesos mide la inflación, no la época del año.
          Los últimos seis meses todavía no tienen lectura. Fuente: Mercado Agroganadero
          y dólar blue ({fromYear}–{toYear}). El patrón histórico no garantiza el
          resultado de este año.
        </div>
      </div>

      {/* Sub-producto 2 — descarga del histórico completo */}
      <InmagHistoryExport rowCount={ruedasInmag} fromYear={fromYear} />
    </div>
  )
}
