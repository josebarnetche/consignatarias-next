import { MESES, CALENDARIO_MENSUAL, CALENDARIO_MENSUAL_NOTA } from '@/lib/data/senasa-sanidad'

/**
 * Vista de 12 meses del calendario de vacunación antiaftosa 2026 (calendario definitivo
 * de SENASA). Pinta la campaña de cada mes y marca con un punto los meses en que vacuna
 * la mayor parte del país. Las fechas por provincia van en la tabla de la página.
 */
export default function CalendarioMensual({ compact = false }: { compact?: boolean }) {
  return (
    <div>
      <div className="grid grid-cols-6 sm:grid-cols-12 gap-1.5">
        {MESES.map((m) => {
          const d = CALENDARIO_MENSUAL[m]
          const primera = d.campana === '1ra'
          const segunda = d.campana === '2da'
          return (
            <div
              key={m}
              title={d.nota || (primera ? '1ra campaña' : segunda ? '2da campaña' : '')}
              className={[
                'rounded-terminal border px-1 py-2 text-center transition-colors',
                primera
                  ? d.grueso
                    ? 'border-emerald-400/60 bg-emerald-400/15 text-emerald-200 claro:border-emerald-600/50 claro:bg-emerald-600/15 claro:text-emerald-800 claro:font-semibold'
                    : 'border-emerald-500/30 bg-emerald-500/[0.08] text-emerald-300 claro:border-emerald-600/30 claro:bg-emerald-600/[0.07] claro:text-emerald-700'
                  : segunda
                    ? d.grueso
                      ? 'border-accent/60 bg-accent/15 text-accent claro:font-semibold'
                      : 'border-accent/30 bg-accent/[0.06] text-accent'
                    : 'border-terminal-border bg-terminal-panel/50 text-zinc-600 claro:text-zinc-500',
              ].join(' ')}
            >
              <div className="text-xxs font-terminal tracking-wide">{m}</div>
              {d.grueso && <div className="mt-0.5 h-1 w-1 rounded-full bg-current mx-auto" />}
            </div>
          )
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xxs text-zinc-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500/40 border border-emerald-500/40" />
          1ra campaña · todas las categorías
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-zinc-400 claro:bg-zinc-600" />
          mayor parte del país
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm border border-accent/50 bg-accent/30" />
          2da campaña · solo terneros y terneras
        </span>
      </div>

      {!compact && (
        <p className="mt-2 text-xxs text-zinc-500">{CALENDARIO_MENSUAL_NOTA}</p>
      )}
    </div>
  )
}
