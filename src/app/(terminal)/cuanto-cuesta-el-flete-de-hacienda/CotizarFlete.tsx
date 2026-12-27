'use client'

import Link from 'next/link'
import { useState } from 'react'
import DecimalNumberInput from '@/components/ui/DecimalNumberInput'
import { CATEGORIAS_FORM, PROVINCIAS_FORM } from '@/lib/leads/contexto-pagina'
import { AUTORIZACION_FLETE, estimarFlete, hoyArgentina } from '@/lib/flete'

const campo = 'mt-1 w-full rounded border border-terminal-border bg-zinc-900 px-3 py-2.5 text-base text-zinc-100 focus:border-accent sm:py-2 sm:text-sm'
const pesos = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' })

function Importe({ titulo, valor, cambiar }: {
  titulo: string
  valor: number
  cambiar: (v: number) => void
}) {
  return (
    <label className="block">{titulo}
      <DecimalNumberInput className={campo} value={valor} onChange={cambiar} />
    </label>
  )
}

function Estimador({ pisos, cabezas }: { pisos: number; cabezas: number }) {
  const [km, setKm] = useState(0)
  const [tarifa, setTarifa] = useState(0)
  const [minimo, setMinimo] = useState(0)
  const [extra, setExtra] = useState(0)
  const [vuelta, setVuelta] = useState(0)
  const total = estimarFlete(km, pisos, tarifa, minimo, extra, vuelta)

  return (
    <aside className="space-y-3 rounded-lg border border-terminal-border bg-zinc-900/50 p-4">
      <h3 className="text-base font-medium text-zinc-100">Estimá un viaje</h3>
      <p>Usá los importes de tu fletero en pesos. Estos valores quedan en tu dispositivo. Podés calcular sin dejar tus datos.</p>
      <Importe titulo="Distancia de ida (km)" valor={km} cambiar={setKm} />
      {km > 0 && (km <= 100 ? (
        <>
          <Importe titulo="Mínimo por viaje ($)" valor={minimo} cambiar={setMinimo} />
          <Importe titulo="Adicional por piso ($)" valor={extra} cambiar={setExtra} />
        </>
      ) : (
        <>
          <Importe titulo="Tarifa por km y por piso ($)" valor={tarifa} cambiar={setTarifa} />
          {km > 400 && <Importe titulo="Vuelta ($ en total, 0 si está incluida)" valor={vuelta} cambiar={setVuelta} />}
        </>
      ))}
      <output className="block text-sm font-medium text-accent" aria-live="polite">
        {!pisos ? 'Elegí la jaula en el formulario.' : total === null ? 'Completá la distancia y la tarifa.' : (
          <>
            {pesos.format(total)} por viaje
            {Number.isInteger(cabezas) && cabezas > 0 && <span className="block">{pesos.format(total / cabezas)} por cabeza</span>}
          </>
        )}
      </output>
      <p>El cálculo supone que ocupás todos los pisos elegidos y que la tropa entra en una jaula. Confirmá capacidad y precio con el transportista.</p>
    </aside>
  )
}

export function CotizarFlete() {
  const [pisos, setPisos] = useState('')
  const [cabezas, setCabezas] = useState('')
  const [acepto, setAcepto] = useState(false)
  const [estado, setEstado] = useState<'idle' | 'enviando' | 'listo' | 'error'>('idle')
  const [error, setError] = useState('')

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!acepto || estado === 'enviando') return
    const datos = Object.fromEntries(new FormData(e.currentTarget))
    setEstado('enviando')
    try {
      const res = await fetch('/api/producer-leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...datos, intent: 'flete', pisos: Number(pisos), cabezas: Number(cabezas),
          consentimiento: acepto, texto_consentimiento: AUTORIZACION_FLETE,
        }),
      })
      const json = await res.json()
      if (!res.ok || !json.success || json.intent !== 'flete') {
        setError(res.status === 429 ? 'Llegaste al límite de pedidos. Probá más tarde.' :
          json.error || 'No pudimos registrar tu pedido.')
        setEstado('error')
        return
      }
      setEstado('listo')
    } catch {
      setError('No pudimos confirmar la recepción. Revisá tu conexión.')
      setEstado('error')
    }
  }

  return (
    <section id="cotizar-flete" className="my-6 rounded-lg border border-terminal-border p-4 text-sm text-zinc-300 sm:text-xs">
      <h2 className="mb-2 text-lg font-medium text-zinc-100">Pedí una cotización de flete</h2>
      <p className="mb-4">Solo para transporte. No vendemos ni derivamos pedidos de compra o venta de hacienda.</p>
      <div className="grid items-start gap-5 sm:grid-cols-2">
        {estado === 'listo' ? (
          <p role="status" className="text-sm text-emerald-300">Recibimos tu pedido de transporte. El viaje todavía no está confirmado.</p>
        ) : (
          <form onSubmit={enviar} method="post">
            <fieldset disabled={estado === 'enviando'} className="grid min-w-0 gap-3">
              <label>Localidad de origen<input className={campo} name="localidad" required minLength={2} maxLength={120} /></label>
              <label>Provincia de origen
                <select className={campo} name="provincia" required defaultValue="">
                  <option value="">Elegí la provincia</option>
                  {PROVINCIAS_FORM.map(p => <option key={p}>{p}</option>)}
                </select>
              </label>
              <label>Destino (localidad y provincia)<input className={campo} name="destino" required minLength={2} maxLength={120} /></label>
              <label>Categoría
                <select className={campo} name="categoria" required defaultValue="">
                  <option value="">Elegí la categoría</option>
                  {CATEGORIAS_FORM.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
              </label>
              <label>Cabezas<input type="number" inputMode="numeric" className={campo} min={1} max={100000} required value={cabezas} onChange={e => setCabezas(e.target.value)} /></label>
              <label>Fecha estimada<input type="date" className={campo} required name="fecha" onFocus={e => { e.currentTarget.min = hoyArgentina() }} /></label>
              <label>Jaula
                <select required className={campo} value={pisos} onChange={e => setPisos(e.target.value)}>
                  <option value="">Elegí los pisos</option>
                  <option value="1">1 piso</option>
                  <option value="2">2 pisos</option>
                </select>
              </label>
              <label>Tu nombre<input className={campo} required name="nombre" autoComplete="name" minLength={2} maxLength={120} /></label>
              <label>Teléfono o WhatsApp con código de área
                <input type="tel" className={campo} required name="telefono" autoComplete="tel" minLength={8} maxLength={40} />
              </label>
              <label className="flex items-start gap-2 leading-relaxed">
                <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 sm:mt-1 sm:h-4 sm:w-4" required checked={acepto} onChange={e => setAcepto(e.target.checked)} />
                <span>{AUTORIZACION_FLETE}</span>
              </label>
              <Link href="/privacidad" target="_blank" rel="noopener" className="text-accent underline">Privacidad y derechos sobre tus datos</Link>
              {estado === 'error' && <p role="alert" className="text-red-300">{error}</p>}
              <button type="submit" disabled={!acepto || estado === 'enviando'} className="w-full rounded bg-accent px-4 py-3.5 text-base font-semibold text-zinc-950 disabled:opacity-50 sm:py-3 sm:text-sm">
                {estado === 'enviando' ? 'Enviando…' : 'Pedir cotización'}
              </button>
            </fieldset>
          </form>
        )}
        <Estimador pisos={Number(pisos)} cabezas={Number(cabezas)} />
      </div>
    </section>
  )
}
