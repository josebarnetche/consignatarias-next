'use client'

/**
 * Tasador de lote de /valuar-hacienda: cuatro campos, el rango de hoy en la misma
 * pantalla y, debajo, el pedido de contacto con el lote ya cargado.
 *
 * El cálculo es local (src/lib/leads/tasador.ts sobre vr-bandas.json): no hay
 * request ni tabla nueva. Lo único que viaja es el evento `tasador_calculo`, con
 * categoría, cabezas y kilos; el contacto sigue por LeadCapture como siempre.
 */
import { useId, useState } from 'react'
import LeadCapture from '@/components/leads/LeadCapture'
import { trackValueEvent } from '@/lib/analytics'
import { PROVINCIAS_FORM } from '@/lib/leads/contexto-pagina'
import {
  CATEGORIAS_TASADOR,
  resumenParaConsulta,
  tasarLote,
  validarTasacion,
  type ErrorTasador,
  type Tasacion,
} from '@/lib/leads/tasador'

const pesos = (n: number) => '$' + Math.round(n).toLocaleString('es-AR')

const MENSAJE_ERROR: Record<ErrorTasador, string> = {
  categoria: 'Elegí la categoría.',
  cabezas: 'Poné cuántas cabezas son (de 1 a 100.000).',
  kg: 'Poné el peso promedio por cabeza, entre 50 y 1.200 kg.',
}

export default function TasadorLote() {
  const id = useId()
  const [categoria, setCategoria] = useState(CATEGORIAS_TASADOR[3].value)
  const [cabezas, setCabezas] = useState('')
  const [kg, setKg] = useState(String(CATEGORIAS_TASADOR[3].kg))
  const [provincia, setProvincia] = useState('')
  const [error, setError] = useState<ErrorTasador | null>(null)
  const [tasacion, setTasacion] = useState<Tasacion | null>(null)
  const [pideContacto, setPideContacto] = useState(false)

  function cambiarCategoria(v: string) {
    setCategoria(v)
    const tipico = CATEGORIAS_TASADOR.find((c) => c.value === v)?.kg
    if (tipico) setKg(String(tipico))
  }

  function calcular(e: React.FormEvent) {
    e.preventDefault()
    const n = Number(cabezas)
    const k = Number(kg)
    const err = validarTasacion(categoria, n, k)
    setError(err)
    if (err) {
      document.getElementById(`${id}-${err}`)?.focus()
      return
    }
    const t = tasarLote(categoria, n, k)
    setTasacion(t)
    setPideContacto(false)
    trackValueEvent('tasador_calculo', {
      meta: { categoria, cabezas: n, kg: k, provincia: provincia || null, con_banda: Boolean(t.total) },
    })
  }

  const inputCls =
    'w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-ink outline-none placeholder:text-zinc-600 focus:border-sky-500/60'
  const labelCls = 'mb-1 block text-base sm:text-xs text-zinc-400 sm:text-zinc-500'

  return (
    <section className="mb-8 rounded-terminal border border-accent/40 bg-accent/[0.05] p-4" aria-labelledby={`${id}-titulo`}>
      <h2 id={`${id}-titulo`} className="text-base text-ink font-medium mb-1">
        ¿Cuánto vale tu lote hoy?
      </h2>
      <p className="text-zinc-400 mb-3">Cargá tu lote y te decimos el rango de lo que se pagó por animales como los tuyos.</p>

      <form onSubmit={calcular} className="grid grid-cols-2 gap-3" noValidate>
        <label className="col-span-2 sm:col-span-1">
          <span className={labelCls}>Categoría</span>
          <select id={`${id}-categoria`} value={categoria} onChange={(e) => cambiarCategoria(e.target.value)} className={inputCls}>
            {CATEGORIAS_TASADOR.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>
        </label>
        <label className="col-span-2 sm:col-span-1">
          <span className={labelCls}>Cabezas</span>
          <input
            id={`${id}-cabezas`}
            value={cabezas}
            onChange={(e) => setCabezas(e.target.value.replace(/\D/g, ''))}
            inputMode="numeric"
            placeholder="Ej: 40"
            aria-invalid={error === 'cabezas'}
            className={inputCls}
          />
        </label>
        <label className="col-span-2 sm:col-span-1">
          <span className={labelCls}>Kilos promedio por cabeza</span>
          <input
            id={`${id}-kg`}
            value={kg}
            onChange={(e) => setKg(e.target.value.replace(/\D/g, ''))}
            inputMode="numeric"
            aria-invalid={error === 'kg'}
            className={inputCls}
          />
        </label>
        <label className="col-span-2 sm:col-span-1">
          <span className={labelCls}>Provincia <span className="text-zinc-600">(opcional)</span></span>
          <select value={provincia} onChange={(e) => setProvincia(e.target.value)} className={inputCls}>
            <option value="">—</option>
            {PROVINCIAS_FORM.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </label>
        <div className="col-span-2">
          {error && (
            <p role="alert" className="mb-2 text-sm text-negative">{MENSAJE_ERROR[error]}</p>
          )}
          <button
            type="submit"
            className="inline-flex w-full sm:w-auto min-h-12 sm:min-h-[44px] items-center justify-center rounded-terminal bg-accent px-5 text-sm font-semibold text-terminal-bg hover:bg-accent-bright transition-colors"
          >
            Calcular el valor de mi lote
          </button>
        </div>
      </form>

      {tasacion && (
        <div className="mt-4" aria-live="polite">
          {tasacion.total && tasacion.porKg ? (
            <>
              <p className="mb-2 text-zinc-300">
                {tasacion.cabezas.toLocaleString('es-AR')} cabezas de {tasacion.kg} kg ({tasacion.kgTotales.toLocaleString('es-AR')} kg en total)
                {tasacion.rango ? `, con los lotes de ${tasacion.rango.desde_kg} a ${tasacion.rango.hasta_kg} kg` : ', con toda la categoría'}:
              </p>
              <dl className="grid grid-cols-1 sm:grid-cols-3 gap-px overflow-hidden rounded-terminal bg-terminal-border text-center">
                <div className="bg-terminal-panel p-3">
                  <dt className="text-xs text-zinc-500">Los más baratos</dt>
                  <dd className="font-terminal tabular-nums text-zinc-200">{pesos(tasacion.total.conservador)}</dd>
                  <dd className="text-xs text-zinc-500">{pesos(tasacion.porKg.p10)}/kg</dd>
                </div>
                <div className="bg-terminal-panel p-3">
                  <dt className="text-xs text-zinc-500">El del medio</dt>
                  <dd className="font-terminal tabular-nums text-ink">{pesos(tasacion.total.central)}</dd>
                  <dd className="text-xs text-zinc-400">{pesos(tasacion.porKg.mediana)}/kg</dd>
                </div>
                <div className="bg-terminal-panel p-3">
                  <dt className="text-xs text-zinc-500">Los más caros</dt>
                  <dd className="font-terminal tabular-nums text-zinc-200">{pesos(tasacion.total.optimista)}</dd>
                  <dd className="text-xs text-zinc-500">{pesos(tasacion.porKg.p90)}/kg</dd>
                </div>
              </dl>
              <p className="mt-2 text-xs text-zinc-500">
                Sale de {tasacion.lotes?.toLocaleString('es-AR')} lotes vendidos en el Mercado Agroganadero en los últimos{' '}
                {tasacion.ventanaDias} días, con datos hasta el {tasacion.fechaDato}. Es una referencia de mercado antes de
                comisión y gastos, no una cotización en firme: el precio final lo define la venta.
              </p>
            </>
          ) : (
            <p className="text-zinc-400">
              Para esa categoría y ese peso no hay lotes vendidos suficientes en el Mercado Agroganadero para dar un rango
              que el dato sostenga. Preferimos no mostrarte un número inventado.
            </p>
          )}

          {!pideContacto ? (
            <button
              type="button"
              onClick={() => setPideContacto(true)}
              className="mt-4 inline-flex w-full sm:w-auto min-h-12 sm:min-h-[44px] items-center justify-center rounded-terminal border border-accent px-5 text-sm font-semibold text-accent hover:bg-accent/10 transition-colors"
            >
              ¿Querés que te contacten compradores? →
            </button>
          ) : (
            <LeadCapture
              key={`${tasacion.categoria}-${tasacion.cabezas}-${tasacion.kg}`}
              source="tasador:valuar-hacienda"
              variant="section"
              className="mt-4"
              emoji="🐂"
              defaultIntent="vender"
              intents={[
                { value: 'vender', label: 'Vender hacienda' },
                { value: 'consignar', label: 'Consignar / rematar' },
              ]}
              askFiscal
              presetCategory={tasacion.categoria}
              presetProvince={provincia || undefined}
              presetQuantity={String(tasacion.cabezas)}
              presetMessage={resumenParaConsulta(tasacion)}
              quantityField="headCount"
              quantityLabel="Cabezas"
              title="Te buscamos comprador"
              subtitle="Ya cargamos tu lote. Completá tus datos y te contactamos; no publicamos tu nombre ni tu precio."
              submitLabel="Quiero que me contacten →"
            />
          )}
        </div>
      )}
    </section>
  )
}
