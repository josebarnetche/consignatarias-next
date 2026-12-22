import { Metadata } from 'next'
import { notFound, permanentRedirect } from 'next/navigation'
import { getAllCanonicalSlugs, getCanonicalSlug, getProfile } from '@/lib/data/consignataria-slugs'
import { BotonMuestra } from '@/components/pro/CorredorConMarca'
import { CONDICION_PRO_CONSIGNATARIA, PRO_CONSIGNATARIA } from '@/lib/pro-consignataria'
import PedirPropuesta from '@/components/consignataria/PedirPropuesta'

/* ------------------------------------------------------------------ */
/*  STATIC PARAMS                                                      */
/* ------------------------------------------------------------------ */

// Solo firmas: los slugs de provincia (/consignatarias/buenos-aires) no tienen perfil, y
// prerenderizados salían como not-found con status 200 y dos meta robots.
export function generateStaticParams() {
  return getAllCanonicalSlugs().map((slug) => ({ slug }))
}

/* ------------------------------------------------------------------ */
/*  METADATA                                                           */
/* ------------------------------------------------------------------ */

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const canonical = getCanonicalSlug(slug)
  if (!canonical) return { robots: { index: false, follow: false } }

  const profile = getProfile(canonical)
  if (!profile) return { robots: { index: false, follow: false } }

  return {
    title: `${PRO_CONSIGNATARIA.nombre} — ${profile.displayName}`,
    description: PRO_CONSIGNATARIA.resumen,
    robots: {
      index: false,
      follow: false,
    },
    alternates: {
      canonical: `https://www.consignatarias.com.ar/consignatarias/${canonical}/activar`,
    },
  }
}

/* ------------------------------------------------------------------ */
/*  PAGE                                                               */
/* ------------------------------------------------------------------ */

export default async function ActivarPage({ params }: Props) {
  const { slug } = await params

  const canonical = getCanonicalSlug(slug)
  if (!canonical) notFound()

  if (slug !== canonical) {
    permanentRedirect(`/consignatarias/${canonical}/activar`)
  }

  const profile = getProfile(canonical)!

  return (
    <div className="max-w-lg mx-auto px-2 sm:px-4 py-6">
      {/* Hasta el 14-12-2026 acá estaba el pago. La URL sigue viva porque salió en mails. */}
      <div className="terminal-panel px-panel py-6 font-sans">
        <p className="text-sm font-medium text-accent">{PRO_CONSIGNATARIA.nombre} para {profile.displayName}</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink">{PRO_CONSIGNATARIA.subtitulo}</h1>
        <p className="mt-3 text-base leading-relaxed text-zinc-400">{PRO_CONSIGNATARIA.resumen}</p>
        <ul className="mt-5 divide-y divide-terminal-border border-y border-terminal-border text-sm text-zinc-300">
          {PRO_CONSIGNATARIA.incluye.map((i) => (
            <li key={i} className="py-2.5">{i}</li>
          ))}
        </ul>
        <p className="mt-5 text-base font-semibold text-ink">{CONDICION_PRO_CONSIGNATARIA}.</p>
        <p className="mt-1 text-sm text-zinc-500">No se paga por internet: te mostramos una edición y lo conversamos.</p>
        <BotonMuestra firma={profile.displayName} className="mt-5 w-full" />
      </div>
      <PedirPropuesta slug={canonical} displayName={profile.displayName} />
    </div>
  )
}
