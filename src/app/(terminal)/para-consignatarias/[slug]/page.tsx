import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getCanonicalSlug, getProfile } from '@/lib/data/consignataria-slugs'
import ParaConsignatarias from '@/components/pro/ParaConsignatarias'
import { PRO_CONSIGNATARIA } from '@/lib/pro-consignataria'

type Props = { params: Promise<{ slug: string }> }

const perfil = (slug: string) => {
  const canonical = getCanonicalSlug(slug)
  return canonical ? getProfile(canonical) : null
}

/**
 * La misma página de producto a nombre de una firma: le mandás su enlace
 * (/para-consignatarias/su-slug) y el nombre va arriba y en el asunto del correo.
 * Fuera de buscadores.
 */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = perfil((await params).slug)
  return {
    title: `${p?.displayName ?? 'Tu consignataria'}: un informe mensual con tu marca`,
    description: PRO_CONSIGNATARIA.resumen,
    robots: { index: false, follow: false },
  }
}

export default async function Page({ params }: Props) {
  const p = perfil((await params).slug)
  if (!p) notFound()
  return <ParaConsignatarias firma={p.displayName} />
}
