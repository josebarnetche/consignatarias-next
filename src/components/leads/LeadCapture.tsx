'use client'

import { useId, useState } from 'react'
import { cuitValido, formatearCuit, soloDigitos } from '@/lib/cuit'
import { trackValueEvent } from '@/lib/analytics'
import { PROVINCIAS_FORM } from '@/lib/leads/contexto-pagina'
import { emailConForma, errorDeRespuesta, type CampoError } from '@/lib/leads/errores-formulario'
import { useMedirAbandono } from '@/lib/leads/abandono'
import type { Titularidad } from '@/lib/leads/titularidad'

const OPCIONES_TITULARIDAD: Array<{ value: Titularidad; label: string }> = [
  { value: 'propia', label: 'Propia' },
  { value: 'terceros', label: 'De terceros' },
]

/**
 * LeadCapture — captura de intención de productor para el negocio comisionista.
 * El productor pide un SERVICIO ("te conseguimos comprador / campo / arrendatario"):
 * deja qué quiere, cuánto, en qué zona y a qué precio. La data va a `producer_leads`
 * (Supabase) y dispara la alerta al founder, que trabaja el lead y comisiona / captura
 * el spread de precio. NO se le promete conectar con una consignataria puntual.
 *
 * Dos presentaciones:
 *  - variant="card": banner con progressive-disclosure (bajo perfil, para embeber).
 *  - variant="section": sección dedicada, siempre visible, promocionada como servicio.
 */

const INTENTS: Array<{ value: string; label: string }> = [
  { value: 'vender', label: 'Vender hacienda' },
  { value: 'comprar', label: 'Comprar hacienda' },
  { value: 'consignar', label: 'Consignar / rematar' },
  { value: 'arrendar', label: 'Arrendar campo' },
  { value: 'tasar', label: 'Tasar / asesorarme' },
]

const CATEGORIES: Array<{ value: string; label: string }> = [
  { value: 'novillos', label: 'Novillos' },
  { value: 'novillitos', label: 'Novillitos' },
  { value: 'vaquillonas', label: 'Vaquillonas' },
  { value: 'vacas', label: 'Vacas' },
  { value: 'toros', label: 'Toros' },
  { value: 'terneros', label: 'Terneros' },
]

// Una sola lista para todos los formularios: la precarga de provincia (contexto-pagina.ts)
// devuelve siempre una de estas opciones.
const PROVINCES = PROVINCIAS_FORM

export interface LeadCaptureProps {
  /** De qué herramienta viene (analytics + ruteo). */
  source: string
  /** Presentación: 'card' (banner colapsable) o 'section' (dedicada, siempre visible). */
  variant?: 'card' | 'section'
  /** Intención por defecto según el contexto de la página. */
  defaultIntent?: string
  /** Opciones del dropdown de intención. Si se omite, usa el set completo. */
  intents?: Array<{ value: string; label: string }>
  /** Provincia pre-cargada si la página la conoce. */
  presetProvince?: string
  /** Categoría contextual fija (no se muestra); mejora la estimación. Ignorada si askCategory. */
  presetCategory?: string
  /** Cantidad precargada (p. ej. las cabezas que la persona ya cargó en el tasador). */
  presetQuantity?: string
  /** Texto libre precargado (p. ej. el resumen de la tasación). La persona lo puede editar. */
  presetMessage?: string
  /** Si true, muestra un selector de categoría de hacienda (novillos, vacas…). */
  askCategory?: boolean
  /** Campo cantidad: cabezas (venta) o hectáreas (arrendamiento). */
  quantityField?: 'headCount' | 'hectareas'
  quantityLabel?: string
  quantityPlaceholder?: string
  /** Si true, pide el precio deseado (el spread es negocio). */
  /**
   * Pide CUIT (obligatorio), razón social (opcional desde el 29-12-2026) y si la
   * hacienda es propia o de terceros. Va en todo formulario donde alguien
   * OFRECE hacienda: con esos dos datos se hace el chequeo crediticio en el BCRA
   * y en la Cámara de Consignatarios antes de mover la operación (criterio de
   * Pablo Usandizaga, 05-10-2026). Sin eso, se consigna hacienda de alguien a
   * quien no se puede verificar.
   */
  askFiscal?: boolean
  /**
   * Si false, no pide zona ni cantidad: es una consulta, no una operación de
   * hacienda (la consulta comercial a un frigorífico). Un campo «Cabezas» en una
   * consulta es lo que hizo que «necesito hablar con Oscar» se valuara en 2.599
   * millones, y cada campo de más es una razón más para no enviar.
   */
  askOperacion?: boolean
  /** Rótulo y ejemplo del campo de texto libre. */
  messageLabel?: string
  messagePlaceholder?: string
  /** Si true, el texto libre es obligatorio (en una consulta, es la consulta). */
  requireMessage?: boolean
  askPrice?: boolean
  priceLabel?: string
  pricePlaceholder?: string
  emoji?: string
  /** Etiqueta chica arriba del título (solo variant="section"). Sin mención de costo. */
  badge?: string
  title?: string
  subtitle?: string
  /** Texto del botón de envío. */
  submitLabel?: string
  /** CTA colapsado (solo variant="card"). */
  ctaLabel?: string
  className?: string
}

export default function LeadCapture({
  source,
  variant = 'card',
  defaultIntent = 'vender',
  intents,
  presetProvince,
  presetCategory,
  presetQuantity,
  presetMessage,
  askCategory = false,
  askFiscal = false,
  askOperacion = true,
  messageLabel = 'Algo más que quieras contar',
  messagePlaceholder = 'Ej: novillos terminados para fin de mes…',
  requireMessage = false,
  quantityField = 'headCount',
  quantityLabel,
  quantityPlaceholder,
  askPrice = false,
  priceLabel = 'Precio que buscás',
  pricePlaceholder,
  emoji = '🐄',
  badge,
  title = 'Te lo conseguimos',
  subtitle = 'Decinos qué necesitás y a qué precio. Nosotros te conseguimos la contraparte.',
  submitLabel = 'Quiero que me lo consigan →',
  ctaLabel = 'Quiero que me lo consigan →',
  className = '',
}: LeadCaptureProps) {
  const isSection = variant === 'section'
  const [open, setOpen] = useState(isSection)
  const [intent, setIntent] = useState(defaultIntent)
  const [category, setCategory] = useState(askCategory ? CATEGORIES[0].value : '')
  const [province, setProvince] = useState(presetProvince || '')
  const [zona, setZona] = useState('')
  const [quantity, setQuantity] = useState(presetQuantity || '')
  const [desiredPrice, setDesiredPrice] = useState('')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [razonSocial, setRazonSocial] = useState('')
  const [titularidad, setTitularidad] = useState<Titularidad>('propia')
  const [cuit, setCuit] = useState('')
  const [message, setMessage] = useState(presetMessage || '')
  const [state, setState] = useState<'idle' | 'loading' | 'ok' | 'error'>('idle')
  const [errMsg, setErrMsg] = useState('')
  // Ids estables para llevar el foco al campo que frenó el envío.
  const uid = useId()
  const idCampo = (c: CampoError) => `${uid}-${c}`

  // Si se va con el formulario a medias, qué campos llenó y cuál tocó último.
  useMedirAbandono({
    source,
    form: 'largo',
    abierto: () => !isSection && open,
    enviado: state === 'ok',
    campos: {
      provincia: province, zona, cantidad: quantity, precio: desiredPrice,
      razon_social: razonSocial, cuit, nombre: name, telefono: phone, email, mensaje: message,
    },
  })

  const qLabel = quantityLabel ?? (quantityField === 'hectareas' ? 'Hectáreas' : 'Cabezas')
  const qPlaceholder = quantityPlaceholder ?? (quantityField === 'hectareas' ? 'Ej: 200' : 'Ej: 120')

  function expand() {
    if (open) return
    setOpen(true)
    trackValueEvent('lead_capture_open', { meta: { source } })
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setErrMsg('')
    if (name.trim().length < 2) return fallar('Decinos tu nombre.', 'nombre')
    if (!phone.trim() && !email.trim()) return fallar('Dejanos un teléfono o email.', 'contacto')
    if (requireMessage && message.trim().length < 3) return fallar('Contanos tu consulta.', 'mensaje')
    // Un email mal escrito antes lo rechazaba el servidor con "Datos inválidos" y el
    // productor no sabía qué corregir. Se frena acá, señalando el campo.
    if (email.trim() && !emailConForma(email)) {
      return fallar('Revisá el email: parece incompleto (ej: nombre@gmail.com).', 'email')
    }
    if (askFiscal) {
      // La razón social es opcional desde el 29-12-2026: el comisionista que ofrece
      // hacienda ajena no siempre la tiene a mano, y exigirla frenaba el envío.
      if (!cuitValido(cuit)) {
        return fallar(
          soloDigitos(cuit).length === 11
            ? 'Ese CUIT no es válido: revisá el número.'
            : 'El CUIT va completo, con sus 11 dígitos.',
          'cuit',
        )
      }
    }
    setState('loading')
    try {
      const qty = askOperacion && quantity ? Number(quantity) : undefined
      const res = await fetch('/api/producer-leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          intent,
          source,
          category: (askCategory ? category : presetCategory) || undefined,
          province: province || undefined,
          zona: (askOperacion && zona.trim()) || undefined,
          headCount: quantityField === 'headCount' ? qty : undefined,
          hectareas: quantityField === 'hectareas' ? qty : undefined,
          desiredPriceArs: desiredPrice ? Number(desiredPrice.replace(/\D/g, '')) : undefined,
          razonSocial: (askFiscal && razonSocial.trim()) || undefined,
          titularidad: askFiscal ? titularidad : undefined,
          cuit: askFiscal ? formatearCuit(cuit) : undefined,
          name: name.trim(),
          phone: phone.trim() || undefined,
          email: email.trim() || undefined,
          message: message.trim() || undefined,
        }),
      })
      if (res.ok) {
        setState('ok')
        trackValueEvent('lead_capture_submit', { meta: { source, intent } })
      } else {
        const j = await res.json().catch(() => null)
        const r = errorDeRespuesta(res.status, j)
        fallar(r.mensaje, r.campo)
      }
    } catch {
      fallar('Error de conexión. Probá de nuevo.', 'envio')
    }
  }

  /**
   * Frena el envío: muestra el mensaje, lleva el foco al campo y lo mide como
   * `lead_capture_error` (mismo evento que el formulario corto, con form 'largo').
   * Del 21 al 23-12-2026 hubo aperturas sin ningún envío y no había forma de saber
   * si alguien se había caído en una validación.
   */
  function fallar(msg: string, campo: CampoError) {
    setState('error')
    setErrMsg(msg)
    trackValueEvent('lead_capture_error', { meta: { source, form: 'largo', campo, intent } })
    const foco = campo === 'contacto' ? 'telefono' : campo
    if (typeof document !== 'undefined') {
      const el = document.getElementById(idCampo(foco))
      if (el instanceof HTMLElement) el.focus()
    }
  }

  if (state === 'ok') {
    return (
      <div className={`rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-5 ${className}`}>
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">✓</span>
          <div>
            <p className="font-semibold text-emerald-300">Listo, {name.split(' ')[0]}.</p>
            <p className="mt-1 text-sm text-zinc-400">Ya lo estamos moviendo. Te contactamos por email a la brevedad.</p>
          </div>
        </div>
      </div>
    )
  }

  const inputCls =
    'w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-ink outline-none placeholder:text-zinc-600 focus:border-sky-500/60'
  const labelCls = 'mb-1 block text-xs text-zinc-500'

  const formEl = (
    <form onSubmit={submit} className={`space-y-3 ${isSection ? '' : 'border-t border-sky-500/15 p-5 pt-4'}`}>
      <div className="grid grid-cols-2 gap-3">
        {(intents ?? INTENTS).length > 1 && (
          <label className="col-span-2 sm:col-span-1">
            <span className={labelCls}>Qué necesitás</span>
            <select value={intent} onChange={(e) => setIntent(e.target.value)} className={inputCls}>
              {(intents ?? INTENTS).map((i) => <option key={i.value} value={i.value}>{i.label}</option>)}
            </select>
          </label>
        )}
        {askCategory && (
          <label className="col-span-2 sm:col-span-1">
            <span className={labelCls}>Categoría</span>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputCls}>
              {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </label>
        )}
        <label className="col-span-2 sm:col-span-1">
          <span className={labelCls}>Provincia</span>
          <select value={province} onChange={(e) => setProvince(e.target.value)} className={inputCls}>
            <option value="">Elegí tu provincia</option>
            {PROVINCES.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </label>
        {askOperacion && (
          <>
            <label className="col-span-2 sm:col-span-1">
              <span className={labelCls}>Zona / localidad <span className="text-zinc-600">(opcional)</span></span>
              <input value={zona} onChange={(e) => setZona(e.target.value)} className={inputCls} placeholder="Ej: 25 de Mayo, Cnel. Suárez…" />
            </label>
            <label className="col-span-2 sm:col-span-1">
              <span className={labelCls}>{qLabel} <span className="text-zinc-600">(aprox.)</span></span>
              <input value={quantity} onChange={(e) => setQuantity(e.target.value.replace(/\D/g, ''))} inputMode="numeric" className={inputCls} placeholder={qPlaceholder} />
            </label>
          </>
        )}
        {askPrice && (
          <label className="col-span-2 sm:col-span-1">
            <span className={labelCls}>{priceLabel} <span className="text-zinc-600">(opcional)</span></span>
            <input value={desiredPrice} onChange={(e) => setDesiredPrice(e.target.value.replace(/[^\d]/g, ''))} inputMode="numeric" className={inputCls} placeholder={pricePlaceholder ?? 'Ej: 4500'} />
          </label>
        )}
      </div>

      {askFiscal && (
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <span id={`${uid}-titularidad`} className={labelCls}>La hacienda es</span>
            <div role="radiogroup" aria-labelledby={`${uid}-titularidad`} className="inline-flex overflow-hidden rounded border border-terminal-border">
              {OPCIONES_TITULARIDAD.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  role="radio"
                  aria-checked={titularidad === o.value}
                  onClick={() => setTitularidad(o.value)}
                  className={`px-3 py-1.5 text-xs transition-colors ${
                    titularidad === o.value ? 'bg-accent text-white' : 'text-zinc-400 hover:text-ink'
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>
          <label className="col-span-2 sm:col-span-1">
            <span className={labelCls}>Razón social <span className="text-zinc-600">(opcional)</span></span>
            <input
              id={idCampo('razon_social')}
              value={razonSocial}
              onChange={(e) => setRazonSocial(e.target.value)}
              className={inputCls}
              placeholder="A nombre de quién se vende"
              autoComplete="organization"
            />
          </label>
          <label className="col-span-2 sm:col-span-1">
            <span className={labelCls}>CUIT</span>
            <input
              id={idCampo('cuit')}
              value={cuit}
              onChange={(e) => setCuit(e.target.value)}
              onBlur={() => setCuit((v) => (cuitValido(v) ? formatearCuit(v) : v))}
              className={inputCls}
              placeholder="30-71863222-2"
              inputMode="numeric"
            />
          </label>
          <p className="col-span-2 text-xs text-zinc-500">
            El CUIT va porque la operación se trabaja a nombre de alguien: con él verificamos
            antecedentes antes de mover la hacienda. Tus datos no se publican.
          </p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <label className="col-span-2">
          <span className={labelCls}>Tu nombre</span>
          <input id={idCampo('nombre')} value={name} onChange={(e) => setName(e.target.value)} className={inputCls} placeholder="Nombre y apellido" autoComplete="name" />
        </label>
        <label className="col-span-2 sm:col-span-1">
          <span className={labelCls}>Teléfono / WhatsApp</span>
          <input id={idCampo('telefono')} value={phone} onChange={(e) => setPhone(e.target.value)} className={inputCls} placeholder="Cód. área + número" type="tel" inputMode="tel" autoComplete="tel" />
        </label>
        <label className="col-span-2 sm:col-span-1">
          <span className={labelCls}>Email <span className="text-zinc-600">(opcional)</span></span>
          <input id={idCampo('email')} value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} placeholder="tu@email.com" inputMode="email" autoComplete="email" />
        </label>
      </div>

      <label className="block">
        <span className={labelCls}>{messageLabel}{!requireMessage && <> <span className="text-zinc-600">(opcional)</span></>}</span>
        <textarea id={idCampo('mensaje')} value={message} onChange={(e) => setMessage(e.target.value)} rows={requireMessage ? 3 : 2} className={inputCls} placeholder={messagePlaceholder} />
      </label>

      {state === 'error' && <p role="alert" className="text-sm text-red-400">{errMsg}</p>}

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <button
          type="submit"
          disabled={state === 'loading'}
          className="w-full sm:w-auto rounded-lg bg-sky-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-sky-400 disabled:opacity-60"
        >
          {state === 'loading' ? 'Enviando…' : submitLabel}
        </button>
        <span className="text-xs text-zinc-500">Te contactamos por email · tus datos no se publican</span>
      </div>
    </form>
  )

  // --- variant="section": sección dedicada, siempre visible, framing de servicio ---
  if (isSection) {
    return (
      <div className={`overflow-hidden rounded-2xl border border-sky-500/30 bg-gradient-to-br from-sky-500/12 via-zinc-900/60 to-zinc-900/40 ${className}`}>
        <div className="flex items-start gap-4 p-6 pb-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-sky-500/15 text-2xl">{emoji}</span>
          <div className="min-w-0 flex-1">
            {badge && <span className="inline-block rounded-full bg-sky-500/20 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-sky-300">{badge}</span>}
            <h3 className={`text-xl font-bold text-ink ${badge ? 'mt-2' : ''}`}>{title}</h3>
            <p className="mt-1 text-sm text-zinc-400">{subtitle}</p>
          </div>
        </div>
        <div className="px-6 pb-6">{formEl}</div>
      </div>
    )
  }

  // --- variant="card": banner con progressive disclosure ---
  return (
    <div className={`overflow-hidden rounded-xl border border-sky-500/25 bg-gradient-to-br from-sky-500/10 to-zinc-900/40 ${className}`}>
      <button
        type="button"
        onClick={expand}
        aria-expanded={open}
        className={`group flex w-full items-center gap-4 p-5 text-left transition-colors ${open ? 'cursor-default' : 'hover:bg-sky-500/5'}`}
      >
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-sky-500/15 text-xl">{emoji}</span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold text-ink">{title}</span>
          <span className="mt-0.5 block text-sm text-zinc-400">{subtitle}</span>
        </span>
        {!open && (
          <span className="hidden shrink-0 items-center gap-1 rounded-lg bg-sky-500 px-3 py-2 text-sm font-semibold text-zinc-950 transition-transform group-hover:translate-x-0.5 sm:flex">
            {ctaLabel}
          </span>
        )}
      </button>

      {!open && (
        <div className="px-5 pb-5 sm:hidden">
          <button type="button" onClick={expand} className="w-full rounded-lg bg-sky-500 px-3 py-2.5 text-sm font-semibold text-zinc-950">
            {ctaLabel}
          </button>
        </div>
      )}

      {open && formEl}
    </div>
  )
}
