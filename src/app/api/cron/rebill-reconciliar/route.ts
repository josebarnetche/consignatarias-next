import { NextRequest, NextResponse } from 'next/server'
import { requireServiceClient } from '@/lib/supabase'
import { logEvent } from '@/lib/ops'
import {
  sendEnterpriseWelcome,
  sendGuiaPurchaseDelivery,
  sendInformePurchaseDelivery,
  sendProductoSubscriptionWelcome,
} from '@/lib/email'
import { getProducto } from '@/lib/productos-datos'
import { getGuiaPremium } from '@/lib/guias-premium'
import { getCanonicalSlug } from '@/lib/data/consignataria-slugs'
import { asegurarReclamoPorPago } from '@/lib/claims/reclamo-por-pago'
import { cubreHasta, enterpriseAplicado, esTierApi, periodoCubierto, sinMails } from '@/lib/rebill-reconciliar'
import { revalidatePath } from 'next/cache'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * Reconciliación contra Rebill: el pago manda, el webhook es sólo el camino rápido.
 *
 * POR QUÉ EXISTE. El 05-10-2026 Jose pagó un informe de su bolsillo y no le llegó
 * nada. El webhook había entrado firmado y nuestro endpoint lo rechazó con 401
 * porque `REBILL_WEBHOOK_SECRET` no coincide con el secret del panel de Rebill.
 * Al revisar, **ningún webhook de Rebill validó nunca**: `informe_purchases`,
 * `guia_purchases` y `processed_webhook_events` estaban vacías desde que existen.
 * Es decir: durante meses, cualquiera que pagara no recibía nada, y la única
 * manera de enterarse era que alguien lo notara.
 *
 * Un webhook es un único punto de falla sin red: si el secret se desalinea, si
 * Rebill agota los reintentos, o si un deploy toma el request a mitad de camino,
 * el cliente pagó y se quedó sin su producto. Esto cierra ese agujero: cada 10
 * minutos pregunta a Rebill qué cobró de verdad y otorga lo que falte.
 *
 * Es idempotente por `rebill_payment_id`: si el webhook ya lo procesó, acá no
 * pasa nada. Y no cobra, no reembolsa y no toca Rebill: solo lee.
 */

const REBILL_API = 'https://api.rebill.com/v3'
/** Ventana de pagos a revisar. Amplia a propósito: un pago perdido no caduca. */
const DIAS = 7

type PagoRebill = {
  id: string
  createdAt: string
  amount: number
  currency: string
  status: string
  customer?: { id?: string; email?: string; firstName?: string }
  metadata?: Record<string, string>
}

async function pagosAprobados(secretKey: string): Promise<PagoRebill[]> {
  const res = await fetch(`${REBILL_API}/payments?limit=100`, {
    headers: { 'x-api-key': secretKey },
    cache: 'no-store',
  })
  if (!res.ok) throw new Error(`Rebill respondió ${res.status}`)
  const body = await res.json()
  const corte = Date.now() - DIAS * 86_400_000
  return (body?.records || []).filter(
    (p: PagoRebill) => p?.status === 'approved' && Date.parse(p.createdAt) >= corte,
  )
}

export async function POST(req: NextRequest) {
  const cronSecret = req.headers.get('x-cron-secret') || req.nextUrl.searchParams.get('secret')
  const envSecret = process.env.CRON_SECRET?.replace(/\r\n$/, '').trim()
  if (!envSecret || cronSecret !== envSecret) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const secretKey = process.env.REBILL_SECRET_KEY
  if (!secretKey) {
    return NextResponse.json({ error: 'REBILL_SECRET_KEY sin configurar' }, { status: 503 })
  }

  const sb = requireServiceClient()
  const otorgados: string[] = []
  const yaEstaban: string[] = []
  const errores: string[] = []

  let pagos: PagoRebill[] = []
  try {
    pagos = await pagosAprobados(secretKey)
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'error desconocido'
    logEvent({ eventType: 'rebill_reconciliar', status: 'error', route: '/api/cron/rebill-reconciliar',
               metadata: { motivo: 'no se pudo leer Rebill', detalle: msg } })
    return NextResponse.json({ error: msg }, { status: 502 })
  }

  for (const p of pagos) {
    // SUSCRIPCIÓN PRO de una firma (revisión del 17-10-2026). Antes esta red sólo
    // cubría informes y guías: si el webhook fallaba con una suscripción, la firma
    // pagaba y no pasaba a PRO. El link de suscripción lleva entityType/entitySlug en
    // la metadata (lib/rebill.ts). Idempotente: sólo extiende si el período registrado
    // no cubre ya este pago.
    const entityType = p.metadata?.entityType
    const entitySlug = p.metadata?.entitySlug
    if ((entityType === 'consignataria' || entityType === 'frigorifico') && entitySlug && !p.metadata?.kind) {
      try {
        const slug = entityType === 'consignataria' ? getCanonicalSlug(entitySlug) || entitySlug : entitySlug
        const cubreHasta = Date.parse(p.createdAt) + 30 * 86_400_000
        const { data: sub } = await sb
          .from('subscriptions')
          .select('status, current_period_end')
          .eq('entity_type', entityType)
          .eq('entity_slug', slug)
          .maybeSingle()
        const finActual = sub?.current_period_end ? Date.parse(sub.current_period_end) : 0
        // Un día de margen: el webhook calcula el período desde que lo recibe, no
        // desde el pago.
        if (sub && sub.status === 'active' && finActual >= cubreHasta - 86_400_000) {
          yaEstaban.push(p.id)
          continue
        }
        if (sub?.status === 'cancelled' && finActual >= cubreHasta - 86_400_000) {
          // Cancelada después de este pago: la gracia ya está registrada, no se reactiva.
          yaEstaban.push(p.id)
          continue
        }
        const { error } = await sb.from('subscriptions').upsert(
          {
            entity_type: entityType,
            entity_slug: slug,
            plan_name: entityType === 'frigorifico' ? 'frigo_pro' : 'pro',
            status: 'active',
            current_period_end: new Date(cubreHasta).toISOString(),
            rebill_customer_id: p.customer?.id || null,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'entity_type,entity_slug' },
        )
        if (error) throw new Error(error.message)
        if (entityType === 'consignataria') {
          await asegurarReclamoPorPago(sb as unknown as Parameters<typeof asegurarReclamoPorPago>[0], slug, p.customer?.email || p.metadata?.customerEmail)
          try {
            revalidatePath(`/consignatarias/${slug}`)
            revalidatePath(`/go/${slug}`)
            revalidatePath('/consignatarias')
          } catch { /* fuera de un request de Next */ }
        }
        otorgados.push(`${p.id} · PRO ${entityType} ${slug} hasta ${new Date(cubreHasta).toISOString().slice(0, 10)}`)
      } catch (e) {
        errores.push(`${p.id}: ${sinMails(e instanceof Error ? e.message : 'error')}`)
      }
      continue
    }

    const kind = p.metadata?.kind
    const email = (p.customer?.email || p.metadata?.customerEmail || '').toLowerCase().trim()
    if (!kind || !email) continue

    try {
      if (kind === 'informe_purchase') {
        const slug = p.metadata?.productoSlug
        const variante = p.metadata?.variante || ''
        if (!slug) continue
        const { data: existe } = await sb
          .from('informe_purchases')
          .select('id, delivery_email_at')
          .eq('rebill_payment_id', p.id)
          .maybeSingle()
        // Con la compra guardada pero sin acuse del mail, se reintenta la entrega.
        if (existe?.delivery_email_at) { yaEstaban.push(p.id); continue }

        const producto = getProducto(slug)
        const { error } = existe ? { error: null } : await sb.from('informe_purchases').insert({
          producto_slug: slug,
          variante_slug: variante,
          variante_label: p.metadata?.varianteLabel || null,
          email,
          status: 'paid',
          amount_ars: p.currency === 'ARS' ? p.amount : null,
          rebill_payment_id: p.id,
          rebill_customer_id: p.customer?.id || null,
          purchased_at: p.createdAt,
          meta: { alta: 'reconciliacion', motivo: 'el webhook no otorgó este pago' },
        })
        if (error) throw new Error(error.message)

        if (producto) {
          await sendInformePurchaseDelivery({
            to: email,
            producto: { slug: producto.slug, nombre: producto.nombre, tagline: (producto as { tagline?: string }).tagline || '' },
            variante: variante || null,
            varianteLabel: p.metadata?.varianteLabel || null,
          })
          await sb.from('informe_purchases')
            .update({ delivery_email_at: new Date().toISOString() })
            .eq('rebill_payment_id', p.id)
        }
        otorgados.push(`${p.id} · informe ${slug}${variante ? `/${variante}` : ''}`)
      } else if (kind === 'guia_purchase') {
        const slug = p.metadata?.guiaSlug || p.metadata?.productoSlug
        if (!slug) continue
        const { data: existe } = await sb
          .from('guia_purchases')
          .select('id')
          .eq('rebill_payment_id', p.id)
          .maybeSingle()
        if (existe) { yaEstaban.push(p.id); continue }

        const { error } = await sb.from('guia_purchases').insert({
          guia_slug: slug,
          email,
          status: 'paid',
          amount_ars: p.currency === 'ARS' ? p.amount : null,
          rebill_payment_id: p.id,
          purchased_at: p.createdAt,
          meta: { alta: 'reconciliacion', motivo: 'el webhook no otorgó este pago' },
        })
        if (error) throw new Error(error.message)

        const guia = getGuiaPremium(slug)
        if (guia) await sendGuiaPurchaseDelivery({ to: email, guia: { slug: guia.slug, title: guia.title, tagline: guia.tagline } })
        otorgados.push(`${p.id} · guía ${slug}`)
      } else if (kind === 'producto_subscription') {
        const producto = getProducto(String(p.metadata?.productoSlug || ''))
        if (!producto) throw new Error('producto_subscription sin producto conocido')
        const { data: sub } = await sb
          .from('producto_subscriptions')
          .select('status, current_period_end')
          .eq('producto_slug', producto.slug)
          .eq('email', email)
          .maybeSingle()
        if (periodoCubierto(sub, p.createdAt)) { yaEstaban.push(p.id); continue }

        const { error } = await sb.from('producto_subscriptions').upsert(
          {
            producto_slug: producto.slug,
            email,
            status: 'active',
            current_period_end: cubreHasta(p.createdAt).toISOString(),
            amount_ars: p.currency === 'ARS' ? p.amount : null,
            rebill_customer_id: p.customer?.id || null,
            cancelled_at: null,
            factura_razon_social: p.metadata?.razonSocial || null,
            factura_cuit: p.metadata?.cuit || null,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'producto_slug,email' },
        )
        if (error) throw new Error(error.message)
        otorgados.push(`${p.id} · suscripción ${producto.slug}`)
        if (!sub) await sendProductoSubscriptionWelcome({ to: email, producto })
      } else if (kind === 'user_pro_subscription') {
        const userId = p.metadata?.userId
        if (!userId) throw new Error('user_pro_subscription sin userId')
        const { data: sub } = await sb
          .from('user_subscriptions')
          .select('email, tier, status, current_period_end')
          .eq('user_id', userId)
          .maybeSingle()
        if (sub?.tier === 'pro' && periodoCubierto(sub, p.createdAt)) { yaEstaban.push(p.id); continue }

        const { error } = await sb.from('user_subscriptions').upsert(
          {
            user_id: userId,
            email: sub?.email || email,
            tier: 'pro',
            status: 'active',
            current_period_end: cubreHasta(p.createdAt).toISOString(),
            rebill_customer_id: p.customer?.id || null,
            upgraded_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id' },
        )
        if (error) throw new Error(error.message)
        otorgados.push(`${p.id} · PRO usuario`)
      } else if (kind === 'enterprise_subscription' || kind === 'enterprise_starter_subscription') {
        const userId = p.metadata?.userId
        const tier = p.metadata?.api_tier
        if (!userId || !esTierApi(tier)) throw new Error('enterprise sin userId o api_tier válido')
        const { data: sub } = await sb
          .from('user_subscriptions')
          .select('email, tier, api_tier, api_tier_activated_at, api_tier_cancelled_at')
          .eq('user_id', userId)
          .maybeSingle()
        if (enterpriseAplicado(sub, tier, p.createdAt)) { yaEstaban.push(p.id); continue }

        const { error } = await sb.from('user_subscriptions').upsert(
          {
            user_id: userId,
            email: sub?.email || email,
            tier: sub?.tier ?? 'free',
            api_tier: tier,
            api_tier_activated_at: new Date().toISOString(),
            rebill_customer_id: p.customer?.id || null,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id' },
        )
        if (error) throw new Error(error.message)
        otorgados.push(`${p.id} · Enterprise ${tier}`)
        await sendEnterpriseWelcome({ to: email, plan: tier })
      }
    } catch (e) {
      errores.push(`${p.id}: ${sinMails(e instanceof Error ? e.message : 'error')}`)
    }
  }

  // Se registra SIEMPRE, incluso sin trabajo: una corrida que no encuentra nada es
  // la prueba de que el webhook está haciendo su parte, y eso también hay que verlo.
  logEvent({
    eventType: 'rebill_reconciliar',
    status: errores.length ? 'error' : 'ok',
    route: '/api/cron/rebill-reconciliar',
    metadata: { revisados: pagos.length, otorgados: otorgados.length, ya_estaban: yaEstaban.length, errores },
  })

  // Sin mails de compradores: el workflow imprime esta respuesta en un log público.
  return NextResponse.json({
    ok: errores.length === 0,
    revisados: pagos.length,
    otorgados,
    ya_estaban: yaEstaban.length,
    errores,
  })
}
