'use client'

import { ImagenTema } from '@/components/ui/ImagenTema'
import Link from 'next/link'
import { BotonMuestra } from '@/components/pro/CorredorConMarca'
import { FICHA_GRATUITA, PRECIO_PRO_CONSIGNATARIA, PRO_CONSIGNATARIA } from '@/lib/pro-consignataria'

/* ============================================================
   Pricing API-first (todo en ARS — Rebill factura en ARS).
   Dos productos DISTINTOS, visualmente separados:
   - API/MCP (cielo): el dato como servicio, para devs/instituciones.
   - PRO Consignataria: el informe mensual con la marca de la firma. Se pide por
     correo, no se paga acá (lib/pro-consignataria.ts).
   - El observatorio del productor es GRATIS (moat + autoridad).
   - La caja es la API/MCP para instituciones (frigoríficos, traders,
     agtech, fondos, bancos). Starter barato para land-and-expand.
   ============================================================ */

interface ApiTier {
  name: string
  price: string
  period: string
  desc: string
  features: string[]
  highlight?: boolean
  cta: string
  href: string
}

const API_TIERS: ApiTier[] = [
  {
    name: 'Starter · Conectá tu IA',
    price: 'ARS 74.000',
    period: '/mes',
    desc: 'Tu asistente (Claude, ChatGPT, Cursor) responde con el dato ganadero real. MCP incluido, sin programar.',
    features: [
      'Conector MCP listo para pegar + API REST',
      '10.000 requests/mes',
      'INMAG, precios, remates y directorios + histórico',
    ],
    cta: 'Empezar',
    href: '/enterprise',
  },
  {
    name: 'Growth',
    price: 'ARS 451.000',
    period: '/mes',
    desc: 'Para operar en producción: volumen, webhooks y reportes.',
    features: [
      '100.000 requests/mes',
      'Webhooks + alertas de precio',
      'Exports CSV/JSON + reporte semanal',
      'Soporte prioritario',
    ],
    highlight: true,
    cta: 'Empezar',
    href: '/enterprise',
  },
  {
    name: 'Scale',
    price: 'A medida',
    period: '',
    desc: 'Volumen alto con SLA, para bancos y agtech grande.',
    features: [
      '100K → 5M requests/mes',
      'SLA + multi-usuario con roles',
      'Integración ERP/BI · white-label',
    ],
    cta: 'Hablemos',
    href: '/enterprise#acceso-institucional',
  },
]

function ApiCard({ tier }: { tier: ApiTier }) {
  const accent = tier.highlight
  return (
    <div
      className="terminal-panel hover-lift flex flex-col relative"
      style={
        accent
          ? { borderColor: 'rgba(56,189,248,0.5)', boxShadow: '0 0 20px rgba(56,189,248,0.08)' }
          : { borderColor: 'rgba(56,189,248,0.28)' }
      }
    >
      {accent && (
        <div
          className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 text-xxs font-terminal uppercase tracking-widest z-10"
          style={{ background: 'rgba(56,189,248,0.9)', color: '#000', borderRadius: '2px' }}
        >
          Más elegido
        </div>
      )}
      <div
        className="terminal-panel-header"
        style={{ color: '#38bdf8', borderBottomColor: 'rgba(56,189,248,0.25)' }}
      >
        API · {tier.name}
      </div>
      <div className="px-panel py-4 flex-1 flex flex-col">
        <div className="mb-1">
          <span className="text-2xl font-terminal tabular-nums" style={{ color: '#38bdf8' }}>
            {tier.price}
          </span>
          {tier.period && <span className="text-zinc-500 text-data ml-1">{tier.period}</span>}
        </div>
        <p className="text-zinc-500 text-data mb-4">{tier.desc}</p>
        <ul className="space-y-2 mb-6 flex-1">
          {tier.features.map((f) => (
            <li key={f} className="flex items-start gap-2 text-data text-zinc-300">
              <span style={{ color: '#38bdf8' }} className="mt-0.5">+</span>
              <span>{f}</span>
            </li>
          ))}
        </ul>
        <Link
          href={tier.href}
          className="terminal-btn w-full text-center"
          style={{ borderColor: 'rgba(56,189,248,0.6)', color: '#38bdf8' }}
        >
          {tier.cta} →
        </Link>
      </div>
    </div>
  )
}

export default function PlanesToggle() {
  return (
    <div>
      {/* Productor — GRATIS, primero (es la base del modelo) */}
      <div
        className="terminal-panel flex flex-col md:flex-row md:items-center gap-4 mb-5 px-panel py-4"
        style={{ borderColor: 'rgba(56,189,248,0.35)' }}
      >
        <div className="flex-1">
          <div className="flex items-baseline gap-2 flex-wrap">
            <span className="text-2xl font-terminal tabular-nums text-accent">$0</span>
            <span className="text-sky-300 text-label tracking-widest">PRODUCTOR · GRATIS · SIEMPRE</span>
          </div>
          <p className="text-zinc-400 text-data mt-1 max-w-2xl">
            Todo el observatorio, sin costo: INMAG diario, precios por categoría, calendario de remates,
            directorio de consignatarias y frigoríficos, calculadoras y alertas. El productor no paga — es la
            razón por la que el dato es la referencia.
          </p>
        </div>
        <Link
          href="/login"
          className="terminal-btn text-center shrink-0"
          style={{ borderColor: 'rgba(56,189,248,0.6)', color: '#38bdf8' }}
        >
          Crear cuenta gratis con Google →
        </Link>
      </div>

      {/* PRO Consignataria, primero de los pagos. id="consignataria" (+scroll-mt) para que
          los enlaces a /planes#consignataria caigan ACÁ. */}
      <div id="consignataria" className="scroll-mt-24 terminal-panel mb-10 border-accent/40 font-sans">
        <div className="grid gap-8 px-5 py-6 sm:px-7 md:grid-cols-[1fr_16rem]">
          <div>
            <p className="text-sm font-medium text-accent">{PRO_CONSIGNATARIA.nombre}</p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-ink">{PRO_CONSIGNATARIA.subtitulo}</h2>
            <p className="mt-2 text-base leading-relaxed text-zinc-400">{PRO_CONSIGNATARIA.resumen}</p>
            <p className="mt-6 text-sm font-semibold text-ink">Qué trae</p>
            <ul className="mt-2 divide-y divide-terminal-border border-y border-terminal-border text-sm text-zinc-300">
              {PRO_CONSIGNATARIA.incluye.map((f) => (
                <li key={f} className="py-2">{f}</li>
              ))}
            </ul>
            <p className="mt-6 text-sm font-semibold text-ink">Qué no trae</p>
            <ul className="mt-2 space-y-1.5 text-sm leading-relaxed text-zinc-500">
              {PRO_CONSIGNATARIA.noIncluye.map((f) => (
                <li key={f}>{f}.</li>
              ))}
            </ul>
          </div>
          <div className="border-t border-terminal-border pt-6 md:border-l md:border-t-0 md:pl-7 md:pt-0">
            <p className="text-3xl font-semibold tracking-tight tabular-nums text-ink">{PRECIO_PRO_CONSIGNATARIA}</p>
            <p className="mt-1 text-sm text-zinc-400">+ IVA por mes, sin permanencia</p>
            <BotonMuestra className="mt-5 w-full" />
            <p className="mt-3 text-sm text-zinc-500">
              No se paga por internet: te mostramos una edición terminada y lo conversamos.
            </p>
            <Link href="/para-consignatarias" className="mt-3 inline-block text-sm font-medium text-accent hover:underline">
              Cómo funciona
            </Link>
          </div>
        </div>
        <div className="border-t border-terminal-border px-5 py-5 sm:px-7">
          <p className="text-sm font-semibold text-ink">La ficha de tu firma es gratis, con o sin PRO</p>
          <p className="mt-1 text-sm leading-relaxed text-zinc-400">{FICHA_GRATUITA.join(' · ')}.</p>
        </div>
      </div>

      {/* API / MCP — segundo producto (instituciones/agtech), abajo del plan vendible */}
      <div className="mt-8 mb-3 flex flex-wrap items-baseline justify-between gap-2 border-t border-terminal-border pt-6">
        <p className="text-label tracking-widest text-zinc-400">
          <span className="inline-flex w-9 h-9 rounded bg-zinc-100 items-center justify-center align-middle mr-2" aria-hidden="true">
            <ImagenTema src="/marca/iconos-color/agente-ia.png" alt="" className="w-6 h-6" />
          </span>
          API / MCP — conectá tu IA o tu sistema al dato ganadero
        </p>
        <span className="text-xxs font-terminal text-zinc-500">Facturación mensual en ARS vía Rebill · anual –15%</span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {API_TIERS.map((t) => (
          <ApiCard key={t.name} tier={t} />
        ))}
      </div>
    </div>
  )
}
