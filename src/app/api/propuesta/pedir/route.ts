import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getCanonicalSlug, getProfile } from '@/lib/data/consignataria-slugs'
import { getDatosFirma } from '@/lib/propuesta/datos'
import { urlPropuesta } from '@/lib/propuesta/token'
import { PRO_CONSIGNATARIA } from '@/lib/pro-consignataria'
import { ALCANCE_GOOGLE } from '@/lib/data/alcance-google'
import { sendPropuestaPro } from '@/lib/email'
import { checkRateLimit, getClientId } from '@/lib/rate-limit'
import { clientIp, enforceRateLimit } from '@/lib/rate-limit-db'
import { logEvent } from '@/lib/ops'
import { generarPresentacionPro } from '@/lib/pdf/propuesta/generar'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const maxDuration = 60

const schema = z.object({
  slug: z.string().min(1).max(120),
  email: z.string().trim().toLowerCase().email().max(254),
  nombre: z.string().trim().max(80).optional(),
})

/**
 * POST /api/propuesta/pedir  { slug, email, nombre? }
 *
 * La firma pide la propuesta desde /consignatarias/<firma>/activar: quiere saber qué
 * incluye PRO, o mandársela a su socio. Le llega el producto y el precio
 * (lib/pro-consignataria), sus remates publicados y el link a la versión completa; a
 * nosotros nos llega copia, que es el aviso de que hay una firma mirando.
 *
 * Los números de la firma que van en el mail son los mismos de la propuesta y salen
 * de datos que el sitio ya publica o que no comprometen a nadie (remates y visitas).
 */
export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Revisá el mail.' }, { status: 400 })
  const { email, nombre } = parsed.data

  const ip = getClientId(req)
  if (!checkRateLimit(`propuesta:${ip}`).success || !checkRateLimit(`propuesta:${email}`).success) {
    return NextResponse.json({ error: 'Ya te la mandamos. Si no llegó, revisá spam o probá en un minuto.' }, { status: 429 })
  }

  // El límite de arriba vive en la memoria de cada instancia. Esta ruta manda un mail con
  // PDF a la dirección que le pasen: el tope real va en la base, por IP y por destinatario.
  const topes = await Promise.all([
    enforceRateLimit({ action: 'propuesta', identity: `ip:${clientIp(req)}`, limit: 10, windowSeconds: 3600 }),
    enforceRateLimit({ action: 'propuesta', identity: `email:${email}`, limit: 3, windowSeconds: 86400 }),
  ])
  if (topes.some((t) => !t.ok)) {
    return NextResponse.json({ error: 'Ya te la mandamos. Si no llegó, revisá spam o escribinos a agro@memola.com.ar.' }, { status: 429 })
  }

  const slug = getCanonicalSlug(parsed.data.slug.trim())
  const profile = slug ? getProfile(slug) : null
  if (!slug || !profile) return NextResponse.json({ error: 'Consignataria no encontrada.' }, { status: 404 })

  const firma = await getDatosFirma(profile).catch(() => null)
  const n = (x: number) => x.toLocaleString('es-AR')
  const datosFirma: { valor: string; texto: string }[] = []
  if (firma) {
    if (firma.proximos.length) datosFirma.push({ valor: n(firma.proximos.length), texto: 'remates próximos publicados en nuestro calendario' })
    if (firma.vistas30) datosFirma.push({ valor: n(firma.vistas30), texto: 'visitas a tu ficha en los últimos 30 días' })
  }

  // La presentación en PDF va adjunta. Si falla el armado, el mail sale igual con el link.
  const [pdf, pdf169] = await Promise.all(
    (['a4', '169'] as const).map((formato) =>
      generarPresentacionPro(profile, nombre, formato).catch((e) => {
        console.error(`[propuesta/pedir] PDF ${formato}:`, e)
        return undefined
      }),
    ),
  )

  const res = await sendPropuestaPro(email, {
    firma: profile.displayName,
    slug,
    linkPropuesta: urlPropuesta(slug, { contacto: nombre }),
    datosFirma,
    beneficios: PRO_CONSIGNATARIA.incluye,
    sitio: {
      impresiones: n(ALCANCE_GOOGLE.impresiones),
      desde: new Date(ALCANCE_GOOGLE.desde + 'T12:00:00').toLocaleDateString('es-AR', { month: 'long', year: 'numeric' }),
      ia90: null,
    },
    pdf,
    pdf169,
  })

  const ok = !!res && !res.error
  logEvent({
    eventType: 'form_submit',
    status: ok ? 'ok' : 'error',
    route: '/api/propuesta/pedir',
    metadata: { slug, dominio: email.split('@')[1], enviado: ok, ...(res?.error ? { error: res.error.message } : {}) },
  })
  if (!ok) return NextResponse.json({ error: 'No pudimos mandar el mail. Escribinos a agro@memola.com.ar.' }, { status: 502 })
  return NextResponse.json({ ok: true })
}
