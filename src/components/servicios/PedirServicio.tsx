'use client'

import Link from 'next/link'
import { useState } from 'react'
import { PROVINCIAS_FORM } from '@/lib/leads/contexto-pagina'
import { AUTORIZACION_SERVICIO, motivos, usos, type PedidoServicio } from '@/lib/pedido-servicio'

const campo = 'mt-1 w-full rounded border border-terminal-border bg-zinc-900 px-3 py-2.5 text-base text-zinc-100 focus:border-accent'

export function PedirServicio({ servicio }: { servicio: PedidoServicio['servicio'] }) {
  const perforacion = servicio === 'perforacion'
  const [acepto, setAcepto] = useState(false)
  const [estado, setEstado] = useState<'inicio' | 'enviando' | 'listo'>('inicio')
  const [error, setError] = useState('')

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!acepto || estado === 'enviando') return
    const datos = Object.fromEntries(new FormData(e.currentTarget))
    setEstado('enviando')
    setError('')
    try {
      const res = await fetch('/api/producer-leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...datos, intent: 'pedido-servicio', servicio,
          hectareas: datos.hectareas ? Number(datos.hectareas) : undefined,
          hay_perforacion: perforacion ? datos.hay_perforacion === 'si' : undefined,
          consentimiento: acepto, texto_consentimiento: AUTORIZACION_SERVICIO,
        }),
      })
      const json = await res.json()
      if (res.ok && json.success && json.intent === 'pedido-servicio') {
        setEstado('listo')
        return
      }
      setError(res.status === 429 ? 'Llegaste al límite de pedidos. Probá más tarde.' :
        json.error || 'No pudimos registrar tu pedido.')
    } catch {
      setError('No pudimos confirmar la recepción. Revisá tu conexión.')
    }
    setEstado('inicio')
  }

  return (
    <section id="pedido" className="scroll-mt-24 rounded-lg border border-terminal-border p-4">
      <h2>Pedí una {perforacion ? 'perforación' : 'mensura'}</h2>
      {estado === 'listo' ? (
        <p role="status" className="text-emerald-300">Recibimos tu pedido. El trabajo todavía no está contratado.</p>
      ) : (
        <form onSubmit={enviar} method="post">
          <fieldset disabled={estado === 'enviando'} className="grid min-w-0 gap-4 sm:grid-cols-2">
            <label>Localidad del campo<input className={campo} name="localidad" required minLength={2} maxLength={120} /></label>
            <label>Provincia
              <select className={campo} name="provincia" required defaultValue="">
                <option value="">Elegí la provincia</option>
                {PROVINCIAS_FORM.map(p => <option key={p}>{p}</option>)}
              </select>
            </label>
            <label>Hectáreas (opcional)
              <input className={campo} name="hectareas" type="number" inputMode="decimal" min="0" step="any" />
            </label>
            <label>{perforacion ? 'Uso del agua' : 'Motivo de la mensura'}
              <select className={campo} name={perforacion ? 'uso' : 'motivo'} required defaultValue="">
                <option value="">Elegí una opción</option>
                {(perforacion ? usos : motivos).map(v => <option key={v} value={v}>{v[0].toUpperCase() + v.slice(1)}</option>)}
              </select>
            </label>
            {perforacion && (
              <label className="sm:col-span-2">¿Ya hay una perforación en el campo?
                <select className={campo} name="hay_perforacion" required defaultValue="">
                  <option value="">Elegí una opción</option>
                  <option value="si">Sí</option>
                  <option value="no">No</option>
                </select>
              </label>
            )}
            <label className="sm:col-span-2">¿Qué necesitás? (hasta 500 caracteres)
              <textarea className={campo} name="detalle" rows={3} maxLength={500} required
                placeholder={perforacion ? 'Contanos qué aguada tenés y qué te falta.' : 'Contanos si tenés plano y qué querés medir.'} />
            </label>
            <label>Tu nombre<input className={campo} required name="nombre" autoComplete="name" minLength={2} maxLength={120} /></label>
            <label>Teléfono con código de área
              <input type="tel" className={campo} required name="telefono" autoComplete="tel" minLength={8} maxLength={40} />
            </label>
            <label className="flex items-start gap-3 sm:col-span-2">
              <input type="checkbox" className="mt-1 h-5 w-5 shrink-0" required checked={acepto} onChange={e => setAcepto(e.target.checked)} />
              <span>{AUTORIZACION_SERVICIO}</span>
            </label>
            <div className="sm:col-span-2">
              <Link href="/privacidad" target="_blank" rel="noopener">Privacidad y derechos</Link> ·{' '}
              <a href="https://www.argentina.gob.ar/normativa/nacional/ley-25326-64790/actualizacion">Ley 25.326</a>
            </div>
            {error && <p role="alert" className="text-red-300 sm:col-span-2">{error}</p>}
            <button type="submit" disabled={!acepto || estado === 'enviando'}
              className="w-full rounded bg-accent px-4 py-3.5 text-base font-semibold text-zinc-950 disabled:opacity-50 sm:col-span-2">
              {estado === 'enviando' ? 'Enviando…' : 'Enviar pedido'}
            </button>
          </fieldset>
        </form>
      )}
    </section>
  )
}
