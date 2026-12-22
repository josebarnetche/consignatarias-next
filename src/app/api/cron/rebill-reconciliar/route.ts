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
import { leer, marcarTurno, soltarTurno, tomarTurno } from '@/lib/rebill-turno'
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
 * Cada pago se aplica una sola vez, lo haga esto o el webhook (lib/rebill-turno.ts).
 * El mail va aparte: si falla, se reintenta solo el mail. Y no cobra, no reembolsa y no toca Rebill: solo lee.
 */

const REBILL_API = 'https://api.rebill.com/v3'
/** Ventana de pagos a revisar. Amplia a propósito: un pago perdido no caduca. */
const DIAS = 7
const LIMITE = 100

type PagoRebill = {
  id: string
  createdAt: string
  amount: number
  currency: string
  status: string
  subscriptionId?: string | null
  customer?: { id?: string; email?: string; firstName?: string }
  metadata?: Record<string, string>
}

type Db = ReturnType<typeof requireServiceClient>

async function pagosAprobados(secretKey: string): Promise<{ pagos: PagoRebill[]; incompleta: boolean }> {
  const res = await fetch(`${REBILL_API}/payments?limit=${LIMITE}`, {
    headers: { 'x-api-key': secretKey },
    cache: 'no-store',
  })
  if (!res.ok) throw new Error(`Rebill respondió ${res.status}`)
  const body = await res.json()
  if (!Array.isArray(body?.records)) throw new Error('Rebill respondió sin la lista de pagos')
  const records: PagoRebill[] = body.records
  const corte = Date.now() - DIAS * 86_400_000
  return {
    // Del más viejo al más nuevo: el último plan pagado es el que queda.
    pagos: records
      .filter((p) => p?.status === 'approved' && Date.parse(p.createdAt) >= corte)
      .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt)),
    incompleta: records.length >= LIMITE && records.every((p) => Date.parse(p.createdAt) >= corte),
  }
}

const KINDS = [
  'informe_purchase',
  'guia_purchase',
  'producto_subscription',
  'user_pro_subscription',
  'enterprise_subscription',
  'enterprise_starter_subscription',
]

/** La firma o el frigorífico que pagó su PRO. El link lo lleva en la metadata (lib/rebill.ts). */
function entidadDe(p: PagoRebill) {
  const tipo = p.metadata?.entityType
  const slug = p.metadata?.entitySlug
  if ((tipo !== 'consignataria' && tipo !== 'frigorifico') || !slug || p.metadata?.kind) return null
  return { tipo, slug: tipo === 'consignataria' ? getCanonicalSlug(slug) || slug : slug }
}

/**
 * A quién se le otorga. Manda el mail que puso nuestro checkout, igual que en el webhook:
 * el titular del medio de pago puede ser otra persona.
 */
const emailDe = (p: PagoRebill) => (p.metadata?.customerEmail || p.customer?.email || '').toLowerCase().trim()

const productoDe = (p: PagoRebill) => {
  const producto = getProducto(String(p.metadata?.productoSlug || ''))
  if (!producto) throw new Error('pago de un producto desconocido')
  return producto
}

const guiaDe = (p: PagoRebill) => {
  const guia = getGuiaPremium(String(p.metadata?.guiaSlug || p.metadata?.productoSlug || ''))
  if (!guia) throw new Error('pago de una guía desconocida')
  return guia
}

/**
 * Da el acceso que corresponde al pago. Devuelve qué otorgó, o null si ya estaba.
 * El texto sale en un log público: nada que haya escrito el comprador.
 */
async function otorgar(sb: Db, p: PagoRebill): Promise<string | null> {
  const ahora = new Date().toISOString()
  const hasta = cubreHasta(p.createdAt).toISOString()
  const cliente = { rebill_customer_id: p.customer?.id || null, updated_at: ahora }
  // Sin el id de la suscripción no hay botón de baja ni se reconoce una cancelación.
  const suscripcion = p.subscriptionId ? { rebill_subscription_id: p.subscriptionId } : {}

  const entidad = entidadDe(p)
  if (entidad) {
    const sub = leer(
      await sb
        .from('subscriptions')
        .select('status, current_period_end')
        .eq('entity_type', entidad.tipo)
        .eq('entity_slug', entidad.slug)
        .maybeSingle(),
    )
    if (periodoCubierto(sub, p.createdAt)) return null
    leer(
      await sb.from('subscriptions').upsert(
        {
          entity_type: entidad.tipo,
          entity_slug: entidad.slug,
          plan_name: entidad.tipo === 'frigorifico' ? 'frigo_pro' : 'pro',
          status: 'active',
          current_period_end: hasta,
          ...cliente,
          ...suscripcion,
        },
        { onConflict: 'entity_type,entity_slug' },
      ),
    )
    return `PRO ${entidad.tipo} ${entidad.slug} hasta ${hasta.slice(0, 10)}`
  }

  const kind = p.metadata?.kind
  const email = emailDe(p)
  const montoArs = p.currency === 'ARS' ? p.amount : null

  if (kind === 'informe_purchase') {
    const producto = productoDe(p)
    if (!email) throw new Error('compra de informe sin mail')
    const existe = leer(
      await sb.from('informe_purchases').select('id').eq('rebill_payment_id', p.id).maybeSingle(),
    )
    if (existe) return null
    // upsert como el webhook: quien vuelve a comprar después de un reembolso ya tiene fila.
    leer(
      await sb.from('informe_purchases').upsert(
        {
          producto_slug: producto.slug,
          variante_slug: p.metadata?.variante || '',
          variante_label: p.metadata?.varianteLabel || null,
          email,
          status: 'paid',
          amount_ars: montoArs,
          rebill_payment_id: p.id,
          rebill_customer_id: p.customer?.id || null,
          purchased_at: p.createdAt,
          delivery_email_at: null,
          meta: { alta: 'reconciliacion', motivo: 'el webhook no otorgó este pago' },
        },
        { onConflict: 'producto_slug,variante_slug,email' },
      ),
    )
    return `informe ${producto.slug}`
  }

  if (kind === 'guia_purchase') {
    const guia = guiaDe(p)
    if (!email) throw new Error('compra de guía sin mail')
    const existe = leer(await sb.from('guia_purchases').select('id').eq('rebill_payment_id', p.id).maybeSingle())
    if (existe) return null
    leer(
      await sb.from('guia_purchases').upsert(
        {
          guia_slug: guia.slug,
          email,
          status: 'paid',
          amount_ars: montoArs,
          rebill_payment_id: p.id,
          purchased_at: p.createdAt,
          meta: { alta: 'reconciliacion', motivo: 'el webhook no otorgó este pago' },
        },
        { onConflict: 'guia_slug,email' },
      ),
    )
    return `guía ${guia.slug}`
  }

  if (kind === 'producto_subscription') {
    const producto = productoDe(p)
    if (!email) throw new Error('suscripción a un producto sin mail')
    const sub = leer(
      await sb
        .from('producto_subscriptions')
        .select('status, current_period_end')
        .eq('producto_slug', producto.slug)
        .eq('email', email)
        .maybeSingle(),
    )
    if (periodoCubierto(sub, p.createdAt)) return null
    leer(
      await sb.from('producto_subscriptions').upsert(
        {
          producto_slug: producto.slug,
          email,
          status: 'active',
          current_period_end: hasta,
          amount_ars: montoArs,
          cancelled_at: null,
          factura_razon_social: p.metadata?.razonSocial || null,
          factura_cuit: p.metadata?.cuit || null,
          ...cliente,
          ...suscripcion,
        },
        { onConflict: 'producto_slug,email' },
      ),
    )
    return `suscripción ${producto.slug}`
  }

  const userId = p.metadata?.userId
  if (!userId) throw new Error(`${kind} sin userId`)
  const sub = leer(
    await sb
      .from('user_subscriptions')
      .select('email, tier, status, current_period_end, api_tier, api_tier_activated_at, api_tier_cancelled_at')
      .eq('user_id', userId)
      .maybeSingle(),
  )

  if (kind === 'user_pro_subscription') {
    if (sub?.tier === 'pro' && periodoCubierto(sub, p.createdAt)) return null
    leer(
      await sb.from('user_subscriptions').upsert(
        {
          user_id: userId,
          email: sub?.email || email,
          tier: 'pro',
          status: 'active',
          current_period_end: hasta,
          upgraded_at: ahora,
          ...cliente,
          ...suscripcion,
        },
        { onConflict: 'user_id' },
      ),
    )
    return 'PRO usuario'
  }

  const tier = p.metadata?.api_tier
  if (!esTierApi(tier)) throw new Error('enterprise sin api_tier válido')
  if (enterpriseAplicado(sub, tier, p.createdAt)) return null
  const plan = {
    api_tier: tier,
    // La fecha del pago, no la de esta corrida: si no, un plan pagado después parecería viejo.
    api_tier_activated_at: p.createdAt,
    ...cliente,
    ...(p.subscriptionId ? { rebill_enterprise_subscription_id: p.subscriptionId } : {}),
  }
  // Con la fila creada solo se toca el plan de API: el PRO del usuario va por otro lado.
  leer(
    sub
      ? await sb.from('user_subscriptions').update(plan).eq('user_id', userId)
      : await sb.from('user_subscriptions').insert({ user_id: userId, email, tier: 'free', ...plan }),
  )
  return `Enterprise ${tier}`
}

/** Lo que sigue al acceso: el mail, o el reclamo de la ficha. Si falla, se reintenta solo esto. */
async function entregar(sb: Db, p: PagoRebill): Promise<void> {
  const entidad = entidadDe(p)
  if (entidad) {
    if (entidad.tipo !== 'consignataria') return
    const r = await asegurarReclamoPorPago(sb as unknown as Parameters<typeof asegurarReclamoPorPago>[0], entidad.slug, emailDe(p))
    try {
      revalidatePath(`/consignatarias/${entidad.slug}`)
      revalidatePath(`/go/${entidad.slug}`)
      revalidatePath('/consignatarias')
    } catch { /* fuera de un request de Next */ }
    if (r === 'error') throw new Error('PRO otorgado, pero no se pudo registrar el reclamo de la ficha')
    return
  }

  const kind = p.metadata?.kind
  if (kind === 'informe_purchase') {
    const compra = leer(
      await sb
        .from('informe_purchases')
        .select('id, status, email, variante_slug, variante_label, delivery_email_at')
        .eq('rebill_payment_id', p.id)
        .maybeSingle(),
    )
    if (!compra || compra.status !== 'paid' || compra.delivery_email_at) return
    const producto = productoDe(p)
    await sendInformePurchaseDelivery({
      to: compra.email,
      producto: { slug: producto.slug, nombre: producto.nombre, tagline: (producto as { tagline?: string }).tagline || '' },
      variante: compra.variante_slug || null,
      varianteLabel: compra.variante_label,
    })
    // El mail ya salió: si falla el acuse no se reintenta, porque mandaría otro.
    const { error } = await sb
      .from('informe_purchases')
      .update({ delivery_email_at: new Date().toISOString() })
      .eq('id', compra.id)
    if (error) console.error('rebill-reconciliar: no se guardó el acuse de entrega:', error.message)
    return
  }

  const to = emailDe(p)
  if (kind === 'guia_purchase') {
    const guia = guiaDe(p)
    await sendGuiaPurchaseDelivery({ to, guia: { slug: guia.slug, title: guia.title, tagline: guia.tagline } })
  } else if (kind === 'producto_subscription') {
    await sendProductoSubscriptionWelcome({ to, producto: productoDe(p) })
  } else if (kind !== 'user_pro_subscription' && to) {
    const tier = p.metadata?.api_tier
    if (!esTierApi(tier)) return
    const r = await sendEnterpriseWelcome({ to, plan: tier })
    if (!r.success) throw new Error(r.error || 'no salió la bienvenida de Enterprise')
  }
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
    const lista = await pagosAprobados(secretKey)
    pagos = lista.pagos
    if (lista.incompleta) errores.push(`hay más de ${LIMITE} movimientos en ${DIAS} días: pueden quedar pagos sin revisar`)
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'error desconocido'
    logEvent({ eventType: 'rebill_reconciliar', status: 'error', route: '/api/cron/rebill-reconciliar',
               metadata: { motivo: 'no se pudo leer Rebill', detalle: msg } })
    return NextResponse.json({ error: msg }, { status: 502 })
  }

  for (const p of pagos) {
    if (!entidadDe(p) && !KINDS.includes(p.metadata?.kind ?? '')) continue
    try {
      const turno = await tomarTurno(sb, p.id)
      if (!turno) {
        yaEstaban.push(p.id)
        continue
      }

      let otorgado: string | null = null
      if (turno === 'aplicar') {
        try {
          otorgado = await otorgar(sb, p)
        } catch (e) {
          await soltarTurno(sb, p.id)
          throw e
        }
        if (otorgado) otorgados.push(`${p.id} · ${otorgado}`)
        else yaEstaban.push(p.id)
      }

      // El informe guarda si su mail salió, así que se revisa aunque la compra ya estuviera.
      if (otorgado || turno === 'entregar' || p.metadata?.kind === 'informe_purchase') {
        await marcarTurno(sb, p.id, 'entregando')
        try {
          await entregar(sb, p)
        } catch (e) {
          await marcarTurno(sb, p.id, 'falta_entrega')
          throw e
        }
      }
      await marcarTurno(sb, p.id, 'reconciliado')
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
