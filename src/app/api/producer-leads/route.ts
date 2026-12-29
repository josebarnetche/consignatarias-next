import { NextRequest, NextResponse } from 'next/server'
import type { SupabaseClient } from '@supabase/supabase-js'
import { requireServiceClient } from '@/lib/supabase'
import { enforceRateLimit, clientIp, rateLimitedResponse } from '@/lib/rate-limit-db'
import { estimateOperation, matchConsignatarias, whatsappLink, DEFAULT_FEE_PCT } from '@/lib/leads/routing'
import { triageLead, dedupeKey, mismoPedido, DEDUPE_WINDOW_HOURS } from '@/lib/leads/triage'
import { sendProducerLeadOps, sendProducerLeadConfirmation, sendFrigorificoLeadAlert, sendFleteAlert, sendPedidoServicioAlert } from '@/lib/email'
import { pedidoServicio } from '@/lib/pedido-servicio'
import { puedeFaenarBovinos } from '@/lib/frigorificos/faena'
import { getFrigorificoProfile } from '@/lib/dal/frigorificos'
import { z } from 'zod'
import { cuitValido, formatearCuit } from '@/lib/cuit'
import { CATEGORIAS_FORM, esFormularioCorto, PROVINCIAS_FORM } from '@/lib/leads/contexto-pagina'
import { AUTORIZACION_FLETE, hoyArgentina } from '@/lib/flete'
import { TITULARIDADES } from '@/lib/leads/titularidad'
import crypto from 'crypto'

export const runtime = 'nodejs'

/**
 * POST /api/producer-leads
 *
 * Captura de intención de PRODUCTOR desde las herramientas gratis (arrendamiento,
 * valuation, mercado, remates). Es el top-of-funnel de la máquina de lead-gen a
 * performance: guardamos el lead, estimamos el valor de la operación + fee 1%,
 * matcheamos consignatarias de la zona y disparamos el ops-alert a Jose para que
 * lo rutee por WhatsApp/teléfono (las firms no usan la web). Cobramos al cierre.
 *
 * Distinto de /api/leads (ese es una consulta atada a un perfil ya elegido).
 */

const schema = z.object({
  // `contactar_frigorifico` existe porque la mitad de los "leads de compra" más
  // grandes no eran hacienda: eran gente usando la ficha de una planta para llegar
  // a ella (uno pedía hablar con Oscar, otro ofrecía cabras, otro vendía
  // maquinaria). Mezclados con las operaciones, el motor los valuaba con precio de
  // novillo y el lead más caro del tablero resultó ser una consulta. Separado, cada
  // uno va a su embudo y el volumen vuelve a significar algo.
  intent: z.enum(['vender', 'comprar', 'arrendar', 'consignar', 'tasar', 'arrendar_ofrezco', 'arrendar_busco', 'contactar_frigorifico']),
  category: z.string().max(40).optional(),
  headCount: z.number().int().positive().max(100000).optional(),
  hectareas: z.number().int().positive().max(1000000).optional(),
  desiredPriceArs: z.number().positive().max(1e12).optional(),
  province: z.string().max(60).optional(),
  zona: z.string().max(120).optional(),
  // Opcional desde el 29-12-2026: exigirla frenaba al que ofrece hacienda ajena.
  razonSocial: z.string().max(160).optional(),
  titularidad: z.enum(TITULARIDADES).optional(),
  cuit: z.string().max(20).optional(),
  name: z.string().min(2, 'Nombre muy corto').max(120),
  phone: z.string().max(40).optional(),
  email: z.string().email('Email inválido').max(160).optional(),
  message: z.string().max(1000).optional(),
  source: z.string().max(80).default('producer-lead'),
})

// producer_leads todavía no está en database.types → cliente sin tipar.
function db(): SupabaseClient {
  return requireServiceClient() as unknown as SupabaseClient
}

const texto = z.string().trim().min(2).max(120).regex(/\p{L}/u)
const flete = z.strictObject({
  intent: z.literal('flete'),
  localidad: texto,
  provincia: z.enum(PROVINCIAS_FORM),
  destino: texto,
  categoria: z.string().refine(v => CATEGORIAS_FORM.some(c => c.value === v)),
  cabezas: z.number().int().positive().max(100000),
  fecha: z.iso.date().refine(v => v >= hoyArgentina()),
  pisos: z.union([z.literal(1), z.literal(2)]),
  nombre: texto,
  telefono: z.string().trim().max(40).regex(/^\+?[\d ().-]+$/)
    .refine(v => /^\d{8,15}$/.test(v.replace(/\D/g, ''))),
  consentimiento: z.literal(true),
  texto_consentimiento: z.literal(AUTORIZACION_FLETE),
})

export async function POST(req: NextRequest) {
  try {
    const ip = clientIp(req)
    const rl = await enforceRateLimit({ action: 'producer-lead', identity: `ip:${ip}`, limit: 6, windowSeconds: 3600 })
    if (!rl.ok) return rateLimitedResponse(rl.retryAfter)

    const body = await req.json().catch(() => null)
    if (body?.intent === 'pedido-servicio' || (body && typeof body === 'object' && 'servicio' in body)) {
      const pedido = pedidoServicio.safeParse(body)
      if (!pedido.success) {
        return NextResponse.json({ error: 'Revisá los datos del pedido, el teléfono y la autorización.' }, { status: 400 })
      }
      const { intent, ...datos } = pedido.data
      const { error } = await requireServiceClient().from('pedidos_servicio').insert(datos)
      if (error) return NextResponse.json({ error: 'No pudimos registrar el pedido.' }, { status: 500 })
      await sendPedidoServicioAlert(datos)
      return NextResponse.json({ success: true, intent })
    }

    // No dejar que un pedido híbrido caiga en el circuito de hacienda.
    if (body?.intent === 'flete' || (body && typeof body === 'object' &&
      ('pisos' in body || 'texto_consentimiento' in body || 'consentimiento' in body))) {
      const pedido = flete.safeParse(body)
      if (!pedido.success) {
        return NextResponse.json({ error: 'Revisá los datos del viaje, el teléfono y la autorización.' }, { status: 400 })
      }
      const { intent, ...datos } = pedido.data
      const { error } = await requireServiceClient().from('cotizaciones_flete').insert(datos)
      if (error) return NextResponse.json({ error: 'No pudimos registrar el pedido.' }, { status: 500 })
      await sendFleteAlert(datos)
      return NextResponse.json({ success: true, intent })
    }

    const parsed = schema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: 'Datos inválidos', details: parsed.error.flatten().fieldErrors }, { status: 400 })
    }
    const d = parsed.data

    // El CUIT, si viene, tiene que ser un CUIT. Un número cualquiera en ese campo
    // es peor que el campo vacío: hace creer que el chequeo crediticio se puede hacer.
    if (d.cuit && !cuitValido(d.cuit)) {
      return NextResponse.json({ error: 'El CUIT no es válido' }, { status: 400 })
    }
    // En el formulario corto el CUIT es obligatorio (José, 22-10): la operación se
    // trabaja a nombre de alguien y sin CUIT no se puede verificar a la contraparte.
    if (!d.cuit && esFormularioCorto(d.source) && (d.intent === 'vender' || d.intent === 'comprar')) {
      return NextResponse.json({ error: 'Necesitamos el CUIT de quien vende o compra' }, { status: 400 })
    }

    // Necesitamos una vía de contacto: teléfono o email.
    if (!d.phone && !d.email) {
      return NextResponse.json({ error: 'Dejanos un teléfono o email para que te contacten' }, { status: 400 })
    }

    // El estimador de valor/fee es de VENTA de hacienda (cabezas × peso × INMAG).
    // En arrendamiento NO aplica (el "80" son hectáreas, no vacas) → sin valor de
    // hacienda; el negocio ahí es el canon/spread, que se evalúa con hectáreas +
    // precio deseado.
    const isArrendamiento = d.intent.startsWith('arrendar')
    // Una consulta a una planta NO se valúa: no hay hacienda. Valuarla con precio
    // de novillo es lo que puso un pedido de "necesito hablar con Oscar" arriba de
    // todo el tablero, con 2.599 millones estimados.
    const esContacto = d.intent === 'contactar_frigorifico'
    const { estimatedValueArs, feeArs, feePct } = isArrendamiento || esContacto
      ? { estimatedValueArs: null as number | null, feeArs: null as number | null, feePct: DEFAULT_FEE_PCT }
      : estimateOperation({ headCount: d.headCount, category: d.category })
    const ipHash = crypto.createHash('sha256').update(ip + d.name).digest('hex').slice(0, 16)

    const supabase = db()

    // DEDUP — el mismo contacto, con la misma intención, dentro de las 24 h es un
    // solo lead. Pasó de verdad: el par 13/14 (mismo mail, mismo pedido, mismo día)
    // y el 11/12. Se responde 200 con el id existente para que el formulario no le
    // muestre un error a alguien que simplemente apretó enviar dos veces.
    const dkey = dedupeKey({ email: d.email, phone: d.phone, intent: d.intent })
    if (dkey) {
      const desde = new Date(Date.now() - DEDUPE_WINDOW_HOURS * 3600 * 1000).toISOString()
      const { data: previos } = await supabase
        .from('producer_leads')
        .select('id, email, phone, intent, category, head_count, province, zona')
        .eq('intent', d.intent)
        .gte('created_at', desde)
        .limit(50)

      // Misma persona y misma intención no alcanza: tiene que ser el mismo pedido.
      const pedido = { category: d.category ?? null, head_count: d.headCount ?? null, province: d.province ?? null, zona: d.zona ?? null }
      const yaEsta = (previos || []).find(
        (p: { email: string | null; phone: string | null; intent: string; category: string | null; head_count: number | null; province: string | null; zona: string | null }) =>
          dedupeKey({ email: p.email, phone: p.phone, intent: p.intent }) === dkey && mismoPedido(p, pedido),
      ) as { id: number } | undefined

      if (yaEsta) {
        // Queda registro del descarte (sin datos personales) para poder auditarlo.
        console.info(`[producer-leads] repetido: igual a la consulta ${yaEsta.id} (${d.intent})`)
        // La MISMA respuesta que un alta nueva: distinguirlas le decía a cualquiera si
        // un email ajeno había dejado un pedido en las últimas 24 h (y su id).
        return NextResponse.json({ success: true, message: 'Listo. Te contactamos a la brevedad.' })
      }
    }

    // TRIAGE — lo que no se puede rutear no entra como 'new', entra como
    // 'needs_review' para que lo mire una persona. Ni el Ovejero ni el ruteo
    // automático tocan un lead en revisión. Nunca se descarta solo.
    const triage = triageLead({
      intent: d.intent,
      province: d.province,
      zona: d.zona,
      headCount: d.headCount,
      hectareas: d.hectareas,
      message: d.message,
      name: d.name,
      email: d.email,
      phone: d.phone,
    })

    const { data: inserted, error } = await supabase
      .from('producer_leads')
      .insert({
        intent: d.intent,
        category: d.category ?? null,
        head_count: isArrendamiento || esContacto ? null : (d.headCount ?? null),
        hectareas: isArrendamiento ? (d.hectareas ?? d.headCount ?? null) : (d.hectareas ?? null),
        desired_price_ars: d.desiredPriceArs ?? null,
        province: d.province ?? null,
        zona: d.zona ?? null,
        razon_social: d.razonSocial?.trim() || null,
        titularidad: d.titularidad ?? null,
        cuit: d.cuit ? formatearCuit(d.cuit) : null,
        name: d.name,
        phone: d.phone ?? null,
        email: d.email ?? null,
        message: d.message ?? null,
        source: d.source,
        estimated_value_ars: estimatedValueArs,
        fee_pct: feePct,
        fee_ars: feeArs,
        status: triage.status,
        notes: triage.motivo,
        ip_hash: ipHash,
      })
      .select('id')
      .single()

    if (error || !inserted) {
      console.error('producer_lead insert error:', error)
      return NextResponse.json({ error: 'No pudimos guardar tu consulta' }, { status: 500 })
    }
    const leadId = (inserted as { id: number }).id

    // Acuse de recibo al productor (si dejó email): confirma que la recibimos,
    // que lo contactamos por email, y le deja el WhatsApp directo del founder.
    // reply-to = agro@memola.com.ar. No bloquea la respuesta.
    if (d.email) {
      sendProducerLeadConfirmation({
        to: d.email,
        name: d.name,
        intent: d.intent,
        zona: d.zona,
        province: d.province,
      }).catch((e) => console.error('producer_lead confirmation error:', e))
    }

    // Re-ruteo automático a la planta si el lead es para un frigorífico específico
    // (source=frigorifico:<cuit>): la planta se entera sola, con el contacto del
    // productor GATEADO. Para avanzar responde el mail → cae en agro@ y conectamos
    // (queda la comisión). Menos intervención manual. No bloquea.
    if (d.source.startsWith('frigorifico:')) {
      // `frigorifico:<cuit>:otra-consulta` también es de la planta: el sufijo no es parte del CUIT.
      const cuit = d.source.split(':')[1] ?? ''
      getFrigorificoProfile(cuit)
        .then((prof) => {
          // Orden: el mail del dueño que reclamó la ficha, después el que la planta
          // publica, y recién después el que relevamos nosotros de fuentes públicas.
          // Una planta que no está faenando NO recibe derivaciones: Vicentin Faenas
          // está cerrada y dada de baja por RENSPA, mandarle un productor sería
          // hacerle perder el viaje.
          const to = prof?.claimedByEmail || prof?.email || prof?.emailRuteo
          if (!prof || !to || prof.opera === false) return
          // Y tampoco recibe derivaciones la planta cuyo rubro de faena bovina no
          // está habilitado en el registro de SENASA. Brekan es ciclo I y figura en
          // el padrón —pasaba todos los filtros— pero tiene la faena SUSPENDIDA: el
          // productor que le escribía no tenía a quién escribirle. `false` es dato
          // verificado; `null` es que no la relevamos, y ahí no se bloquea nada.
          // Si sólo quiere contactar a la planta, se le pasa igual: el que no
          // puede recibir es el que viene a vender hacienda.
          if (!esContacto && puedeFaenarBovinos(prof.matricula) === false) return
          return sendFrigorificoLeadAlert({
            to,
            frigorificoName: prof.name || 'tu frigorífico',
            lead: {
              category: d.category,
              headCount: d.headCount,
              province: d.province,
              zona: d.zona,
              desiredPriceArs: d.desiredPriceArs,
              message: d.message,
            },
          })
        })
        .catch((err) => console.error('frigorifico lead re-route error:', err))
    }

    // Match de firmas de la zona + ops-alert a Jose (driver del ruteo).
    // No bloquea la respuesta al usuario si el mail falla.
    //
    // Un lead en revisión NO dispara el alert: el alert existe para prearmar el
    // WhatsApp a una consignataria, y no se le prearma un mensaje a una firma por
    // un lead que todavía no sabemos si es un lead. Queda visible en /admin/leads
    // con su motivo en `notes`, que es donde se revisa.
    if (triage.status === 'new') {
      try {
        const matches = await matchConsignatarias(supabase, { province: d.province, zona: d.zona, limit: 5 })
        const waText = `Hola, tengo un productor interesado (${d.intent}${d.headCount ? `, ${d.headCount} cab` : ''}${d.zona ? `, ${d.zona}` : ''}) vía consignatarias.com. ¿Te lo paso?`
        await sendProducerLeadOps({
          leadId,
          intent: d.intent,
          category: d.category,
          headCount: isArrendamiento ? undefined : d.headCount,
          hectareas: isArrendamiento ? (d.hectareas ?? d.headCount) : d.hectareas,
          desiredPriceArs: d.desiredPriceArs,
          province: d.province,
          zona: d.zona,
          titularidad: d.titularidad ?? null,
          source: d.source,
          lead: { name: d.name, phone: d.phone, email: d.email, message: d.message },
          estimatedValueArs,
          feeArs,
          feePct,
          matches: matches.map((m) => ({
            displayName: m.displayName,
            slug: m.slug,
            province: m.province,
            location: m.location,
            featured: m.featured,
            contactable: m.contactable,
            phone: m.phone,
            waLink: whatsappLink(m.whatsapp || m.phone, waText),
          })),
        })
      } catch (e) {
        console.error('producer_lead ops-alert error:', e)
      }
    }

    return NextResponse.json({ success: true, message: 'Listo. Te contactamos a la brevedad.' })
  } catch (e) {
    console.error('producer-leads API error:', e)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}
