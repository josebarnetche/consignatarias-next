import { NextRequest, NextResponse } from 'next/server'
import type { SupabaseClient } from '@supabase/supabase-js'
import { requireServiceClient } from '@/lib/supabase'
import { sendProducerLeadOps, sendProducerLeadConfirmation } from '@/lib/email'
import { enviarEnSegundoPlano } from '@/lib/ops'
import { getConsignatariaPlanStatus } from '@/lib/features'
import { triageLead } from '@/lib/leads/triage'
import { whatsappLink } from '@/lib/leads/routing'
import { z } from 'zod'
import crypto from 'crypto'
import { clientIp, enforceRateLimit } from '@/lib/rate-limit-db'

const leadSchema = z.object({
  slug: z.string().min(1),
  name: z.string().min(2, 'Nombre muy corto'),
  phone: z.string().optional(),
  email: z.string().email('Email inválido').optional(),
  message: z.string().max(1000).optional(),
  source: z.enum(['profile', 'go_landing', 'remate']).default('profile'),
  remateId: z.number().optional(),
})

/**
 * Intención con la que entra a la cola de Memola una consulta dirigida a una firma.
 * `consignar` es la más cercana de las que acepta `producer_leads` (el CHECK de la
 * tabla no tiene una "consulta a una firma") y no hace falta migración para usarla.
 */
const INTENT_CONSULTA_FIRMA = 'consignar'

/** Nombre que lleva la fila de conteo en `consignataria_leads` (la columna es NOT NULL). */
const NOMBRE_FILA_CONTEO = 'Consulta'

/** `source` en `producer_leads`: `consulta_firma:<origen>:<slug>`, con el tope de 80 del endpoint hermano. */
function sourceConsultaFirma(origen: string, slug: string): string {
  return `consulta_firma:${origen}:${slug}`.slice(0, 80)
}

// producer_leads todavía no está en database.types → cliente sin tipar.
function db(): SupabaseClient {
  return requireServiceClient() as unknown as SupabaseClient
}

/**
 * POST /api/leads
 *
 * Consulta de un productor desde el perfil de una firma, su página (`go_landing`) o la
 * ficha de un remate.
 *
 * DESDE EL 25-12-2026 LOS DATOS NO LE LLEGAN A LA FIRMA (decisión legal «opción A»,
 * 22-12-2026). Antes la consulta se guardaba completa en `consignataria_leads` y la
 * firma recibía un mail con el nombre, el teléfono, el email y el mensaje (completos
 * si era PRO). Ahora:
 *
 *  1. La consulta entra a la cola de Memola, `producer_leads`, igual que las del
 *     formulario corto (`/api/producer-leads`): triage, aviso a Memola y acuse de
 *     recibo al productor si dejó email. La trabaja consignatarias.com.
 *  2. En `consignataria_leads` queda una fila SIN datos personales (sin nombre real,
 *     teléfono, email ni mensaje) para que la firma vea el total de consultas que
 *     generó su ficha. Esa fila también sostiene el tope de 3 consultas por IP y por
 *     firma por día.
 *  3. A la firma no se le manda nada.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const parsed = leadSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Datos inválidos', details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      )
    }

    const { slug, name, phone, email, message, source, remateId } = parsed.data

    // At least phone or email required
    if (!phone && !email) {
      return NextResponse.json(
        { error: 'Necesitamos al menos un teléfono o email para contactarte' },
        { status: 400 }
      )
    }

    // El tope de abajo es por firma: cambiando el slug se evitaba y cada consulta manda
    // un correo. Este es por IP, para todas las firmas juntas.
    const tope = await enforceRateLimit({ action: 'leads', identity: `ip:${clientIp(req)}`, limit: 15, windowSeconds: 3600 })
    if (!tope.ok) {
      return NextResponse.json({ error: 'Demasiadas consultas. Intentá de nuevo más tarde.' }, { status: 429 })
    }

    const forwarded = req.headers.get('x-forwarded-for')
    const ip = forwarded?.split(',')[0] || 'unknown'
    const ipHash = crypto.createHash('sha256').update(ip + slug).digest('hex').slice(0, 16)

    const supabase = db()

    // Rate limit: max 3 leads per IP per consignataria per day
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
    const { count } = await supabase
      .from('consignataria_leads')
      .select('*', { count: 'exact', head: true })
      .eq('consignataria_slug', slug)
      .eq('ip_hash', ipHash)
      .gte('created_at', oneDayAgo)

    if ((count ?? 0) >= 3) {
      return NextResponse.json(
        { error: 'Demasiadas consultas. Intentá de nuevo mañana.' },
        { status: 429 }
      )
    }

    // 1 · COLA DE MEMOLA. Mismo triage que /api/producer-leads: lo dudoso entra en
    // `needs_review` y lo mira una persona; nunca se descarta solo. Una consulta a una
    // firma casi nunca trae provincia ni cabezas, así que lo normal es que entre en
    // revisión: no se inventa la zona del productor con la de la firma.
    const triage = triageLead({ intent: INTENT_CONSULTA_FIRMA, message, name, email, phone })
    const destino = `Consulta dirigida a la firma ${slug}${remateId ? ` (remate ${remateId})` : ''}.`
    const { data: inserted, error } = await supabase
      .from('producer_leads')
      .insert({
        intent: INTENT_CONSULTA_FIRMA,
        name,
        phone: phone || null,
        email: email || null,
        message: message || null,
        source: sourceConsultaFirma(source, slug),
        status: triage.status,
        notes: triage.motivo ? `${triage.motivo} · ${destino}` : destino,
        ip_hash: ipHash,
      })
      .select('id')
      .single()

    if (error || !inserted) {
      console.error('Lead insert error:', error)
      return NextResponse.json({ error: 'Error al guardar consulta' }, { status: 500 })
    }
    const leadId = (inserted as { id: number }).id

    // 2 · CONTEO PARA LA FIRMA, sin datos personales. Best-effort: si falla, la
    // consulta ya está guardada en la cola y el productor no tiene por qué enterarse.
    const { error: errorConteo } = await supabase.from('consignataria_leads').insert({
      consignataria_slug: slug,
      name: NOMBRE_FILA_CONTEO,
      phone: null,
      email: null,
      message: null,
      source,
      remate_id: remateId || null,
      ip_hash: ipHash,
    })
    if (errorConteo) console.error('[leads] no se pudo sumar la consulta al total de la firma:', errorConteo)

    // 3 · AVISOS. A Memola, con el contacto completo (es alerta interna) y la firma
    // como candidata para rutear; al productor, el acuse de recibo si dejó email. A la
    // firma, nada.
    try {
      const { data: cons } = await supabase
        .from('consignatarias')
        .select('display_name, province, location, phone, whatsapp')
        .eq('canonical_slug', slug)
        .maybeSingle()
      const firma = cons as {
        display_name?: string | null
        province?: string | null
        location?: string | null
        phone?: string | null
        whatsapp?: string | null
      } | null
      const { isPro } = await getConsignatariaPlanStatus(slug)
      const waText = `Hola, tengo un productor que consultó por tu firma en consignatarias.com. ¿Te lo paso?`

      enviarEnSegundoPlano(
        sendProducerLeadOps({
          leadId,
          intent: INTENT_CONSULTA_FIRMA,
          source: sourceConsultaFirma(source, slug),
          lead: { name, phone, email, message },
          matches: [
            {
              displayName: firma?.display_name || slug,
              slug,
              province: firma?.province ?? null,
              location: firma?.location ?? null,
              featured: isPro,
              contactable: !!(firma?.phone || firma?.whatsapp),
              phone: firma?.phone ?? null,
              waLink: whatsappLink(firma?.whatsapp || firma?.phone, waText),
            },
          ],
        }),
      )
    } catch (e) {
      console.error('Lead alert error:', e)
    }

    if (email) {
      enviarEnSegundoPlano(
        sendProducerLeadConfirmation({ to: email, name, intent: INTENT_CONSULTA_FIRMA }),
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Recibimos tu consulta. Te respondemos desde consignatarias.com por el contacto que dejaste.'
    })
  } catch (error) {
    console.error('Lead API error:', error)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}
