import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireServiceClient } from '@/lib/supabase'
import { enforceRateLimit, clientIp, rateLimitedResponse } from '@/lib/rate-limit-db'
import { sendProducerLeadOps, sendValuacionAlDueno, sendBusquedaConfirmada } from '@/lib/email'
import { tierraDe, valuarCampo } from '@/lib/valuacion-campos'
import { controlarProvincia, slugProvincia } from '@/lib/provincia-de-zona'
import { contactoDeRelleno } from '@/lib/leads/triage'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * POST /api/campos/lead — captación propia del embudo de campos.
 *
 * Dos lados de la misma pinza, y los dos leads son NUESTROS:
 *
 *  · `busco`  — alguien busca campo para arrendar o comprar. Vale incluso con la
 *    sección vacía: es una lista de espera de demanda real, y es el argumento
 *    para conseguir oferta ("tengo doce productores buscando en tu zona").
 *  · `tengo`  — el dueño de un campo que quiere saber cuánto vale. Llega desde el
 *    tasador, que es donde ya puso provincia, superficie y canon.
 *
 * La relación no se deriva a nadie: entra a producer_leads y la conecta Jose.
 */
const schema = z.object({
  tipo: z.enum(['busco', 'tengo']),
  operacion: z.enum(['arrendar', 'comprar']).optional().nullable(),
  provincia: z.string().min(2).max(80),
  zona: z.string().max(120).optional().nullable(),
  hectareas: z.coerce.number().positive().max(1_000_000).optional().nullable(),
  nombre: z.string().min(2).max(120),
  telefono: z.string().min(6).max(40),
  email: z.string().email().optional().nullable().or(z.literal('')),
  mensaje: z.string().max(500).optional().nullable(),
  origen: z.string().max(60).optional().nullable(),
})

export async function POST(req: NextRequest) {
  const ip = clientIp(req)
  const rl = await enforceRateLimit({
    action: 'campos_lead',
    identity: `ip:${ip}`,
    limit: 8,
    windowSeconds: 86_400,
  })
  if (!rl.ok) return rateLimitedResponse(rl.retryAfter)

  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Datos inválidos.' }, { status: 400 })
  const d = parsed.data

  // El intent tiene CHECK en la base: solo estos valores entran.
  const intent =
    d.tipo === 'tengo' ? 'tasar' : d.operacion === 'comprar' ? 'comprar' : 'arrendar_busco'

  // ¿La zona es de la provincia que escribió? El campo de provincia es texto
  // libre: el 21-12 entró «Saladas» con «BUENOS AIRES» desde la página de
  // Corrientes y la tasación salió con el valor de Buenos Aires. Si la página de
  // origen confirma la provincia de la zona, se corrige; si no, el lead va a
  // revisión y no sale ningún valor automático (mejor ninguno que uno errado).
  const control = controlarProvincia(d.provincia, d.zona ?? null)
  const corregible =
    control.provinciaDeLaZona !== null && d.origen === `prov-${slugProvincia(control.provinciaDeLaZona)}`
  const provincia = corregible ? (control.provinciaDeLaZona as string) : d.provincia.trim()
  const dudaProvincia = control.motivo !== null && !corregible
  const notaProvincia = control.motivo
    ? corregible
      ? `Provincia corregida a ${provincia}: ${control.motivo} y llegó desde su página.`
      : `Revisar provincia: ${control.motivo}.`
    : null

  // Contacto de relleno (aaa@aaa.aaa, 1111111111): entra, pero a revisión.
  const relleno = contactoDeRelleno(d.email, d.telefono)
  const emailUtil = d.email && !contactoDeRelleno(d.email, null) ? d.email : null
  const status = relleno || dudaProvincia ? 'needs_review' : 'new'
  const notes = [relleno, notaProvincia].filter(Boolean).join(' · ') || null

  // Guardamos la referencia de valor del momento: dentro de seis meses el lead
  // sigue diciendo contra qué número lo miramos, y eso no se puede reconstruir.
  const ref = dudaProvincia ? null : tierraDe(provincia, d.zona ?? null)
  const referencia = ref
    ? `Referencia al alta: US$${Math.round(ref.usd_ha).toLocaleString('es-AR')}/ha en ${ref.zona ?? ref.provincia}.`
    : ''

  const resumen =
    d.tipo === 'tengo'
      ? `Tiene un campo${d.hectareas ? ` de ${d.hectareas} ha` : ''} en ${d.zona ? `${d.zona}, ` : ''}${provincia} y quiere saber cuánto vale.`
      : `Busca campo para ${d.operacion === 'comprar' ? 'comprar' : 'arrendar'}${d.hectareas ? `, ~${d.hectareas} ha` : ''} en ${d.zona ? `${d.zona}, ` : ''}${provincia}.`

  try {
    const db = requireServiceClient()
    const { data: lead, error } = await db
      .from('producer_leads')
      .insert({
        intent,
        province: provincia,
        zona: d.zona?.trim() || null,
        hectareas: d.hectareas ?? null,
        name: d.nombre.trim(),
        phone: d.telefono.trim(),
        email: d.email?.trim().toLowerCase() || null,
        message: [resumen, d.mensaje?.trim(), referencia].filter(Boolean).join(' '),
        source: `campos:${d.tipo}${d.origen ? `:${d.origen}` : ''}`,
        status,
        notes,
        ip_hash: ip,
      })
      .select('id')
      .single()

    if (error) {
      console.error('[campos/lead] insert:', error.message)
      return NextResponse.json({ error: 'No se pudo registrar.' }, { status: 500 })
    }

    // Lo que le prometimos en la página, cumplido en el acto. Si esto queda para
    // hacerlo a mano, el formulario promete algo que no entrega.
    // Con la provincia en duda no sale nada automático: ref ya es null para la
    // tasación, y la confirmación de búsqueda también llevaría la provincia errada.
    if (emailUtil && !dudaProvincia) {
      const url = ref
        ? `https://www.consignatarias.com.ar/campos/valor-hectarea/${ref.provincia
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-z0-9]+/g, '-')}`
        : null
      if (d.tipo === 'tengo' && ref) {
        const v = valuarCampo({
          hectareas: d.hectareas ?? 1,
          provincia,
          zona: d.zona ?? null,
          kgHaMes: ref.kg_ha_mes_canon ?? null,
        })
        void sendValuacionAlDueno({
          to: emailUtil.trim().toLowerCase(),
          nombre: d.nombre.trim(),
          provincia: ref.provincia,
          zona: ref.zona ?? null,
          hectareas: d.hectareas ?? null,
          usdHa: v.usdHa,
          p25: ref.p25,
          p75: ref.p75,
          usdTotal: d.hectareas ? v.usdHa * d.hectareas : null,
          referencia: v.referenciaUsada ?? ref.provincia,
          canonKgHaMes: ref.kg_ha_mes_canon ?? null,
          esAgricola: v.esAgricola,
          fuente: ref.fuente ?? null,
        }).catch(() => {})
      } else if (d.tipo === 'busco') {
        void sendBusquedaConfirmada({
          to: emailUtil.trim().toLowerCase(),
          nombre: d.nombre.trim(),
          provincia,
          zona: d.zona?.trim() || null,
          hectareas: d.hectareas ?? null,
          operacion: d.operacion === 'comprar' ? 'comprar' : 'arrendar',
          usdHa: ref?.usd_ha ?? null,
          canonKgHaMes: ref?.kg_ha_mes_canon ?? null,
          referencia: url,
        }).catch(() => {})
      }
    }

    await sendProducerLeadOps({
      leadId: lead.id,
      intent,
      hectareas: d.hectareas ?? null,
      province: provincia,
      zona: d.zona?.trim() || null,
      source: `campos:${d.tipo}`,
      // Sin matches a propósito: el aviso interno es para que lo trabaje Jose,
      // no para proponer a quién derivarlo. La relación no se reparte.
      matches: [],
      lead: {
        name: d.nombre.trim(),
        phone: d.telefono.trim(),
        email: d.email?.trim().toLowerCase() || null,
        message: [resumen, referencia, notes].filter(Boolean).join(' '),
      },
    }).catch(() => {})

    return NextResponse.json({ ok: true, id: lead.id })
  } catch (e) {
    console.error('[campos/lead]', e)
    return NextResponse.json({ error: 'Error del servidor.' }, { status: 500 })
  }
}
