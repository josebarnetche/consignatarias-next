import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { requireServiceClient } from '@/lib/supabase'
import {
  sendEnterpriseWelcome,
  sendConsignatariaProWelcome,
  sendGuiaPurchaseDelivery,
  sendInformePurchaseDelivery,
  sendProductoSubscriptionWelcome,
} from '@/lib/email'
import { getGuiaPremium } from '@/lib/guias-premium'
import { getProducto } from '@/lib/productos-datos'
import { eventWeight } from '@/lib/value-events'
import { getCanonicalSlug, getProfile } from '@/lib/data/consignataria-slugs'
import crypto from 'crypto'
import { logEvent } from '@/lib/ops'
import { asegurarReclamoPorPago } from '@/lib/claims/reclamo-por-pago'
import { formaDelSecret } from '@/lib/rebill-firma'
import { normalizarEventoRebill } from '@/lib/rebill-webhook-evento'

// Verify Rebill webhook signature (HMAC-SHA256)
/**
 * Verifica la firma del webhook probando los ESQUEMAS conocidos, no uno asumido.
 *
 * Historia: durante 203 días este endpoint rechazó todos los webhooks de Rebill
 * con 401. Primero se sospechó del encoding; el diagnóstico del 05-10-2026 mostró
 * que la firma que llega y la que calculábamos tienen el mismo formato y el mismo
 * largo (hex, 64) y distinto valor. Después se verificó que el secret guardado en
 * producción es exactamente el del panel (35 caracteres, prefijo `we_`). Si la
 * clave es la correcta y el algoritmo también, lo que difiere es **qué string se
 * firma** — y el prefijo `we_` es el de los esquemas estilo Stripe, que firman
 * `timestamp.cuerpo` y no el cuerpo solo.
 *
 * Así que en vez de adivinar uno, se prueban los que existen. Sigue siendo
 * fail-closed: si ninguno coincide, 401. Lo que cambia es que ahora el rechazo
 * dice qué esquemas se probaron y qué cabeceras llegaron, así el próximo reintento
 * lo resuelve en un renglón de /admin/ops en vez de en otra investigación.
 *
 * Corrección del 30-10-2026: la hipótesis de arriba estaba mal. Según la doc
 * oficial (docs.rebill.com/guides/webhooks) Rebill firma HMAC-SHA256 del cuerpo
 * crudo, en hex, sin timestamp ni prefijo, con el signing secret `whsec_` + 64 hex
 * (70 caracteres) como clave. Un valor de 35 caracteres con prefijo `we_` es el
 * ID del webhook (`webhook.id`), no su secret. El esquema `secret+cuerpo+hex` ya
 * se prueba acá: lo que falla es la clave configurada. El diagnóstico ahora anota
 * la forma del secret para que esto se vea sin investigar.
 */

/** Las cabeceras que podrían traer el timestamp del esquema `ts.cuerpo`. */
function timestamps(req: NextRequest): { nombre: string; valor: string }[] {
  const out: { nombre: string; valor: string }[] = []
  req.headers.forEach((valor, nombre) => {
    const n = nombre.toLowerCase()
    if (/(timestamp|^x-.*-ts$|request-time|webhook-time)/.test(n) && /^\d{10,13}$/.test(valor.trim())) {
      out.push({ nombre: n, valor: valor.trim() })
    }
  })
  return out
}

/** Los candidatos a firmar, en orden de probabilidad. */
function candidatos(rawBody: string, secret: string, req: NextRequest): { nombre: string; firma: string }[] {
  const claves = [
    { k: secret, etiqueta: "secret" },
    // Algunos proveedores firman con el secret sin su prefijo identificador.
    ...(secret.includes("_") ? [{ k: secret.slice(secret.indexOf("_") + 1), etiqueta: "secret sin prefijo" }] : []),
  ]
  const cuerpos = [
    { p: rawBody, etiqueta: "cuerpo" },
    ...timestamps(req).map((t) => ({ p: `${t.valor}.${rawBody}`, etiqueta: `${t.nombre}.cuerpo` })),
  ]
  const out: { nombre: string; firma: string }[] = []
  for (const { k, etiqueta: ek } of claves) {
    for (const { p, etiqueta: ep } of cuerpos) {
      for (const enc of ["hex", "base64", "base64url"] as const) {
        out.push({
          nombre: `${ek}+${ep}+${enc}`,
          firma: crypto.createHmac("sha256", k).update(p).digest(enc),
        })
      }
    }
  }
  return out
}

function igualSeguro(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  try {
    return crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b))
  } catch {
    return false
  }
}

/** Devuelve el nombre del esquema que validó, o null. */
function esquemaValido(rawBody: string, signature: string | null, secret: string, req: NextRequest): string | null {
  if (!signature || !secret) return null
  const limpia = signature.trim().replace(/^sha256=/i, "").trim()
  // Formato `t=...,v1=...` (estilo Stripe): se extrae el v1 y el t se usa como timestamp.
  const v1 = limpia.match(/(?:^|,)\s*v1=([A-Za-z0-9+/=_-]+)/)?.[1]
  const objetivo = v1 || limpia
  for (const c of candidatos(rawBody, secret, req)) {
    if (igualSeguro(objetivo, c.firma)) return c.nombre
    if (/^[0-9a-f]+$/i.test(objetivo) && igualSeguro(objetivo.toLowerCase(), c.firma.toLowerCase())) return c.nombre
  }
  return null
}

/**
 * Qué anotar cuando ninguno coincide. NUNCA el secreto ni la firma completa:
 * largo, prefijo, forma, las cabeceras que llegaron y qué esquemas se probaron.
 */
function diagnosticoFirma(rawBody: string, signature: string | null, secret: string, req: NextRequest) {
  const limpia = (signature || "").trim().replace(/^sha256=/i, "").trim()
  const cabeceras = [...req.headers.keys()].filter((h) => h.startsWith("x-") || /signature|timestamp/i.test(h))
  return {
    motivo: "firma_invalida",
    con_header: Boolean(signature),
    firma_largo: limpia.length,
    firma_prefijo: limpia.slice(0, 7),
    firma_forma: /^[0-9a-f]+$/i.test(limpia) ? "hex" : /^[A-Za-z0-9+/=_-]+$/.test(limpia) ? "base64" : "otra",
    tenia_prefijo_sha256: /^sha256=/i.test((signature || "").trim()),
    body_bytes: Buffer.byteLength(rawBody, "utf8"),
    // Forma (prefijo público + largo) del secret configurado, nunca su valor. Rebill
    // firma con `whsec_` + 64 hex; si acá aparece `id_de_webhook` (we_ + 32 hex), la
    // variable tiene el id del webhook y no el signing secret: es configuración.
    ...formaDelSecret(secret),
    // Lo que faltaba para cerrar el caso: qué manda Rebill y qué probamos nosotros.
    cabeceras_recibidas: cabeceras,
    esquemas_probados: candidatos(rawBody, secret, req).map((c) => `${c.nombre}:${c.firma.slice(0, 7)}`),
  }
}

export async function POST(request: NextRequest) {
  // Fila de dedup insertada para este evento. Si el otorgamiento posterior falla,
  // la borramos en el catch para que el reintento de Rebill NO la vea como
  // "duplicate" y pueda re-procesar (si no, un cliente que pagó queda sin acceso).
  let dedupEventId: string | null = null
  try {
    // Get raw body for signature verification
    const rawBody = await request.text()
    
    // Verify webhook signature — FAIL CLOSED. The secret must be configured and
    // every payload must carry a valid signature. Previously this was gated on
    // `webhookSecret &&`, so an unset secret (new env / preview deploy / rotation)
    // silently disabled verification and let anyone forge subscription/payment
    // events and self-grant paid tiers via the service-role writes below.
    const signature = request.headers.get('x-rebill-signature')
      || request.headers.get('x-webhook-signature')
    const webhookSecret = process.env.REBILL_WEBHOOK_SECRET

    // Un webhook rechazado NO dejaba rastro en ninguna tabla: ni `ops_events`, ni
    // `processed_webhook_events` (que se escribe después). Con 0 compras en la
    // historia, no había forma de distinguir "nadie compró nunca" de "Rebill viene
    // reintentando hace meses contra una firma que no validamos". Ahora cada rechazo
    // queda escrito, y se ve en /admin/ops como lo que es: una falla nuestra.
    if (!webhookSecret) {
      console.error('REBILL_WEBHOOK_SECRET is not configured — rejecting webhook')
      logEvent({
        eventType: 'webhook_received',
        status: 'error',
        route: '/api/webhooks/rebill',
        statusCode: 503,
        metadata: { motivo: 'secret_sin_configurar' },
      })
      return NextResponse.json({ error: 'not_configured' }, { status: 503 })
    }
    const esquema = esquemaValido(rawBody, signature, webhookSecret, request)
    if (!esquema) {
      console.error('Webhook signature verification failed')
      logEvent({
        eventType: 'webhook_received',
        status: 'error',
        route: '/api/webhooks/rebill',
        statusCode: 401,
        metadata: diagnosticoFirma(rawBody, signature, webhookSecret, request),
      })
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 })
    }
    logEvent({
      eventType: 'webhook_received',
      status: 'ok',
      route: '/api/webhooks/rebill',
      statusCode: 200,
      // Se guarda QUÉ esquema validó: el día que Rebill lo cambie, el cambio se ve.
      metadata: { motivo: 'firma_valida', esquema },
    })
    
    const payload = JSON.parse(rawBody)
    // Rebill v3 manda `{ data, webhook: { event, logId } }` con `payment.created`;
    // el handler se escribió para `{ event, data }` con `payment.success`. La
    // normalización acepta las dos formas y exige pago aprobado antes de otorgar
    // (ver src/lib/rebill-webhook-evento.ts).
    const normalizado = normalizarEventoRebill(payload)
    if (!normalizado.procesar) {
      logEvent({
        eventType: 'webhook_received',
        status: 'ok',
        route: '/api/webhooks/rebill',
        statusCode: 200,
        metadata: {
          motivo: 'evento_ignorado',
          evento: normalizado.eventoOriginal,
          formato: normalizado.formato,
          detalle: normalizado.motivo,
        },
      })
      return NextResponse.json({ received: true, ignored: normalizado.motivo })
    }
    const event = normalizado.evento
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- el switch de abajo lee el contrato viejo sin tipar
    const data: any = normalizado.datos

    const service = requireServiceClient()

    // Idempotency: dedup events. Rebill may retry on transient failures,
    // and we never want to double-process. La clave la arma la normalización:
    // en v3, el id del pago (payment.created) o `webhook.logId`; en el formato
    // viejo, la misma cadena de antes.
    const eventId: string = normalizado.eventId

    const { error: dedupError } = await service
      .from('processed_webhook_events')
      .insert({
        event_id: eventId,
        source: 'rebill',
        event_type: normalizado.eventoOriginal,
      })

    if (dedupError) {
      // 23505 = unique_violation → already processed; ack and stop.
      // Postgrest surfaces the code at top-level for insert conflicts.
      const code = (dedupError as { code?: string }).code
      if (code === '23505') {
        return NextResponse.json({ received: true, ignored: 'duplicate' })
      }
      // Any other dedup-table error: bubble up so Rebill retries.
      console.error('Webhook dedup insert error:', dedupError)
      return NextResponse.json(
        { error: 'internal_error', message: 'dedup_failed' },
        { status: 500 },
      )
    }
    // Dedup insertado OK: a partir de acá, si algo falla hay que revertirlo (catch).
    dedupEventId = eventId

    // Server-side plan_id → api_tier map. Trust the plan_id reference
    // from Rebill, never the metadata.api_tier claim (attacker-controlled
    // if their account is compromised at signup).
    const PLAN_ID_TO_API_TIER: Record<string, 'starter' | 'growth' | 'scale'> = {}
    if (process.env.REBILL_STARTER_PLAN_ID)
      PLAN_ID_TO_API_TIER[process.env.REBILL_STARTER_PLAN_ID] = 'starter'
    if (process.env.REBILL_GROWTH_PLAN_ID)
      PLAN_ID_TO_API_TIER[process.env.REBILL_GROWTH_PLAN_ID] = 'growth'
    if (process.env.REBILL_SCALE_PLAN_ID)
      PLAN_ID_TO_API_TIER[process.env.REBILL_SCALE_PLAN_ID] = 'scale'

    switch (event) {
      case 'subscription.created':
      case 'payment.success': {
        const { subscription_id, customer_id, plan_id, metadata } = data
        const kind = metadata?.kind

        // Conversión (la plata): registrar subscription_paid en el ledger de
        // value_events — SOLO en el PRIMER cobro de cada suscripción. Rebill
        // dispara payment.success también en las renovaciones mensuales; sin este
        // dedup, cada mes sumaba 100 al value-index por el mismo cliente
        // (conversiones infladas en renovaciones). Best-effort: nunca frena el
        // otorgamiento de entitlement.
        {
          const isGuia = kind === 'guia_purchase'
          const entitySlug: string | null = isGuia
            ? (metadata?.guiaSlug ?? null)
            : (metadata?.entitySlug ?? metadata?.userId ?? null)
          const entityType: string = isGuia
            ? 'guia'
            : metadata?.entityType ?? (kind && String(kind).startsWith('enterprise') ? 'global' : 'consignataria')
          // ¿Ya registramos la conversión de ESTA suscripción? (renovación → skip)
          let alreadyCounted = false
          if (subscription_id) {
            const { count } = await service
              .from('value_events')
              .select('id', { count: 'exact', head: true })
              .eq('event', 'subscription_paid')
              .filter('meta->>subscription_id', 'eq', String(subscription_id))
            alreadyCounted = (count ?? 0) > 0
          }
          if (!alreadyCounted) {
            const { error } = await service
              .from('value_events')
              .insert({
                event: isGuia ? 'guia_purchased' : 'subscription_paid',
                // El peso lo manda el catálogo (src/lib/value-events.ts), no un
                // literal acá: dos fuentes de verdad para lo mismo se despegan.
                weight: eventWeight(isGuia ? 'guia_purchased' : 'subscription_paid'),
                entity_type: entityType,
                entity_slug: entitySlug ? String(entitySlug).slice(0, 200) : null,
                source: 'direct',
                path: null,
                meta: { kind: kind ?? null, subscription_id: subscription_id ?? null, plan_id: plan_id ?? null },
              })
            if (error) console.error('value_event subscription_paid insert error:', error.message)
          }
        }

        // Branch 1b — Enterprise API subscription (Starter for now)
        if (kind === 'enterprise_starter_subscription' || kind === 'enterprise_subscription') {
          const userId = metadata?.userId
          const customerEmail = metadata?.customerEmail
          const claimedTier = metadata?.api_tier as 'starter' | 'growth' | 'scale' | undefined
          const planDerivedTier = plan_id ? PLAN_ID_TO_API_TIER[plan_id] : undefined
          // Preferimos plan_id si el env REBILL_*_PLAN_ID está configurado (planes
          // estables). PERO los payment-links se crean POR-CHECKOUT para llevar el
          // userId en metadata → el price/plan_id es dinámico (cada link genera un
          // `plp_` nuevo) y no se puede pre-configurar. Por eso el fallback es
          // metadata.api_tier, que es SEGURO:
          //  - el payment-link se crea 100% server-side con REBILL_SECRET_KEY (el
          //    cliente NO puede crear un link ni forjar su metadata);
          //  - el webhook verifica la firma (REBILL_WEBHOOK_SECRET);
          //  - el checkout self-serve sólo emite Starter (createEnterpriseStarterLink
          //    hardcodea el tier); Growth/Scale son links que creamos a mano en la
          //    venta. metadata.api_tier siempre lo pone nuestro server.
          if (planDerivedTier && claimedTier && planDerivedTier !== claimedTier) {
            console.warn(
              `Rebill webhook: metadata.api_tier (${claimedTier}) != plan_id-derived (${planDerivedTier}) para plan ${plan_id}. Uso plan_id.`,
            )
          }
          const VALID_TIERS: ReadonlyArray<'starter' | 'growth' | 'scale'> = ['starter', 'growth', 'scale']
          const apiTier: 'starter' | 'growth' | 'scale' | undefined =
            planDerivedTier ?? (claimedTier && VALID_TIERS.includes(claimedTier) ? claimedTier : undefined)
          if (!apiTier) {
            console.error(
              `Rebill webhook: sin plan_id mapeable (${plan_id}) ni metadata.api_tier válido (${claimedTier}). No se otorga acceso.`,
            )
            break
          }
          if (!userId) break

          // Read existing email/tier so we don't overwrite PRO Usuario state
          const { data: existing } = await service
            .from('user_subscriptions')
            .select('email, tier')
            .eq('user_id', userId)
            .maybeSingle()

          {
            // supabase-js NO tira ante un write fallido: devuelve { error }. Hay que
            // chequearlo y throw, para que corra el rollback del dedup y Rebill reintente
            // (si no, el cliente que pagó queda sin acceso y el retry lo ve como duplicado).
            const { error: grantErr } = await service
              .from('user_subscriptions')
              .upsert(
                {
                  user_id: userId,
                  email: existing?.email || customerEmail || '',
                  tier: existing?.tier ?? 'free',
                  api_tier: apiTier,
                  rebill_enterprise_subscription_id: subscription_id,
                  rebill_customer_id: customer_id,
                  api_tier_activated_at: new Date().toISOString(),
                  updated_at: new Date().toISOString(),
                },
                { onConflict: 'user_id' },
              )
            if (grantErr) throw new Error(`enterprise entitlement grant failed: ${grantErr.message}`)
          }

          // Welcome email (best-effort, non-blocking failure)
          if (customerEmail) {
            try {
              await sendEnterpriseWelcome({
                to: customerEmail,
                plan: apiTier as 'starter' | 'growth' | 'scale',
              })
            } catch (err) {
              console.error('Enterprise welcome email failed:', err)
            }
          }

          break
        }

        // Branch 3 — compra única de una guía premium (PDF pago).
        // No otorga tier ni suscripción: deja la fila de `guia_purchases` que ES
        // el entitlement de descarga. Anclada al email porque el checkout es
        // email-first (sin cuenta); si después el comprador se loguea con ese
        // mismo email, /cuenta/guias se la atribuye.
        if (kind === 'guia_purchase') {
          const guiaSlug = metadata?.guiaSlug
          const customerEmail = metadata?.customerEmail
          if (!guiaSlug || !customerEmail) {
            console.error('Rebill webhook: guia_purchase sin guiaSlug o customerEmail', { guiaSlug, customerEmail })
            break
          }

          const guia = getGuiaPremium(String(guiaSlug))
          if (!guia) {
            console.error(`Rebill webhook: guia_purchase con slug desconocido (${guiaSlug}). No se otorga.`)
            break
          }

          const email = String(customerEmail).trim().toLowerCase()
          {
            const { error: grantErr } = await service
              .from('guia_purchases')
              .upsert(
                {
                  guia_slug: guia.slug,
                  email,
                  status: 'paid',
                  amount_ars: guia.priceArs,
                  rebill_payment_id: data?.id ?? subscription_id ?? null,
                  rebill_customer_id: customer_id ?? null,
                  purchased_at: new Date().toISOString(),
                  // Datos de factura A si el comprador los cargó. Quedan acá para
                  // que la emisión desde Memola no dependa de buscar el mail.
                  meta: (metadata?.razonSocial || metadata?.cuit)
                    ? {
                        facturacion: {
                          razonSocial: metadata?.razonSocial ?? null,
                          cuit: metadata?.cuit ?? null,
                        },
                      }
                    : null,
                },
                { onConflict: 'guia_slug,email' },
              )
            if (grantErr) throw new Error(`guia entitlement grant failed: ${grantErr.message}`)
          }

          // Mail de entrega (best-effort): el comprador tiene que poder bajar el
          // PDF sin volver a buscar la pestaña del checkout.
          try {
            await sendGuiaPurchaseDelivery({ to: email, guia })
          } catch (err) {
            console.error('Guia delivery email failed:', err)
          }

          break
        }

        // Branch 3b — compra única de un INFORME DE DATOS (catálogo en
        // `productos-datos.ts`). Igual que la guía en la mecánica, con una diferencia:
        // el mismo producto tiene muchas variantes (una por zona, departamento o
        // provincia), así que el entitlement lleva una coordenada más y el índice único
        // que sostiene este upsert es (producto, variante, email). Comprar el informe de
        // Mercedes no habilita el de Curuzú Cuatiá.
        if (kind === 'informe_purchase') {
          const productoSlug = metadata?.productoSlug
          const customerEmail = metadata?.customerEmail
          if (!productoSlug || !customerEmail) {
            console.error('Rebill webhook: informe_purchase sin productoSlug o customerEmail', {
              productoSlug,
              customerEmail,
            })
            break
          }

          const producto = getProducto(String(productoSlug))
          if (!producto) {
            console.error(`Rebill webhook: informe_purchase con slug desconocido (${productoSlug}). No se otorga.`)
            break
          }

          const email = String(customerEmail).trim().toLowerCase()
          // Cadena vacía y no null: `variante_slug` es NOT NULL y forma parte del índice
          // único. Un producto sin variantes usa '' como su única coordenada.
          const varianteSlug = metadata?.variante ? String(metadata.variante) : ''
          const varianteLabel = metadata?.varianteLabel ? String(metadata.varianteLabel) : null

          const { error: grantErr } = await service.from('informe_purchases').upsert(
            {
              producto_slug: producto.slug,
              variante_slug: varianteSlug,
              variante_label: varianteLabel,
              email,
              status: 'paid',
              amount_ars: producto.precio,
              rebill_payment_id: data?.id ?? subscription_id ?? null,
              rebill_customer_id: customer_id ?? null,
              purchased_at: new Date().toISOString(),
              // Los datos de factura van en columnas y no en `meta`: así la cola de
              // facturas pendientes es una consulta y no una lectura de jsonb a ojo.
              factura_razon_social: metadata?.razonSocial ? String(metadata.razonSocial) : null,
              factura_cuit: metadata?.cuit ? String(metadata.cuit) : null,
              factura_tipo: metadata?.cuit ? 'A' : null,
            },
            { onConflict: 'producto_slug,variante_slug,email' },
          )
          if (grantErr) throw new Error(`informe entitlement grant failed: ${grantErr.message}`)

          // Mail de entrega (best-effort) + acuse de que salió. Si el cupo de Resend
          // está agotado, `delivery_email_at` queda en null y la consulta de
          // "pagaron y no se enteraron" los encuentra.
          try {
            await sendInformePurchaseDelivery({
              to: email,
              producto,
              variante: varianteSlug || null,
              varianteLabel,
            })
            await service
              .from('informe_purchases')
              .update({ delivery_email_at: new Date().toISOString() })
              .eq('producto_slug', producto.slug)
              .eq('variante_slug', varianteSlug)
              .eq('email', email)
          } catch (err) {
            console.error('Informe delivery email failed:', err)
          }

          // El evento de conversión, con el valor real cobrado.
          try {
            await service.from('value_events').insert({
              event: 'informe_purchased',
              entity_type: 'global',
              entity_slug: producto.slug,
              weight: eventWeight('informe_purchased'),
              meta: { producto: producto.slug, variante: varianteSlug, amount_ars: producto.precio },
            })
          } catch (err) {
            console.error('informe value_event failed:', err)
          }

          break
        }

        // Branch 3c — SUSCRIPCIÓN a un producto de datos (parte semanal, etc).
        //
        // El mismo evento sirve para el alta y para cada renovación: Rebill manda
        // `payment.success` en cada ciclo y acá se corre `current_period_end` un mes
        // hacia adelante. El upsert contra el índice (producto, email) hace que una
        // renovación actualice la fila en vez de crear otra.
        if (kind === 'producto_subscription') {
          const productoSlug = metadata?.productoSlug
          const customerEmail = metadata?.customerEmail
          if (!productoSlug || !customerEmail) {
            console.error('Rebill webhook: producto_subscription sin datos', { productoSlug, customerEmail })
            break
          }

          const producto = getProducto(String(productoSlug))
          if (!producto) {
            console.error(`Rebill webhook: producto_subscription desconocido (${productoSlug}). No se otorga.`)
            break
          }

          const email = String(customerEmail).trim().toLowerCase()
          // Un mes desde hoy. Si Rebill deja de renovar, esta fecha vence sola y el
          // acceso cae sin que haya que enterarse de nada.
          const periodEnd = new Date()
          periodEnd.setMonth(periodEnd.getMonth() + 1)

          const { error: subErr } = await service.from('producto_subscriptions').upsert(
            {
              producto_slug: producto.slug,
              email,
              status: 'active',
              current_period_end: periodEnd.toISOString(),
              amount_ars: producto.precio,
              rebill_subscription_id: subscription_id ?? null,
              rebill_customer_id: customer_id ?? null,
              updated_at: new Date().toISOString(),
              // Una renovación después de una cancelación limpia la marca: si volvió a
              // pagar, no está cancelada.
              cancelled_at: null,
              factura_razon_social: metadata?.razonSocial ? String(metadata.razonSocial) : null,
              factura_cuit: metadata?.cuit ? String(metadata.cuit) : null,
            },
            { onConflict: 'producto_slug,email' },
          )
          if (subErr) throw new Error(`producto subscription grant failed: ${subErr.message}`)

          try {
            await sendProductoSubscriptionWelcome({ to: email, producto })
          } catch (err) {
            console.error('Producto subscription welcome failed:', err)
          }

          try {
            await service.from('value_events').insert({
              event: 'subscription_paid',
              entity_type: 'global',
              entity_slug: producto.slug,
              weight: eventWeight('subscription_paid'),
              meta: { kind: 'producto_subscription', producto: producto.slug, amount_ars: producto.precio },
            })
          } catch (err) {
            console.error('producto subscription value_event failed:', err)
          }

          break
        }

        // Branch 1 — user PRO subscription (productor / contador / broker)
        if (kind === 'user_pro_subscription') {
          const userId = metadata?.userId
          const customerEmail = metadata?.customerEmail
          if (!userId) break

          const periodEnd = new Date()
          periodEnd.setDate(periodEnd.getDate() + 30)

          {
            const { error: grantErr } = await service
              .from('user_subscriptions')
              .upsert(
                {
                  user_id: userId,
                  email: customerEmail || '',
                  tier: 'pro',
                  rebill_subscription_id: subscription_id,
                  rebill_customer_id: customer_id,
                  status: 'active',
                  current_period_end: periodEnd.toISOString(),
                  upgraded_at: new Date().toISOString(),
                  updated_at: new Date().toISOString(),
                },
                { onConflict: 'user_id' }
              )
            if (grantErr) throw new Error(`user PRO entitlement grant failed: ${grantErr.message}`)
          }

          break
        }

        // Branch 2 — entity subscription (consignataria / frigorifico) — legacy
        const entitySlug = metadata?.entitySlug
        const entityType = metadata?.entityType
        if (!entitySlug || !entityType) break

        const planName =
          plan_id === process.env.REBILL_PRO_PLAN_ID
            ? 'pro'
            : plan_id === process.env.REBILL_FRIGO_PLAN_ID
              ? 'frigo_pro'
              : 'pro'

        const periodEnd = new Date()
        periodEnd.setDate(periodEnd.getDate() + 30)

        {
          const { error: grantErr } = await service
            .from('subscriptions')
            .upsert(
              {
                entity_type: entityType,
                entity_slug: entitySlug,
                plan_name: planName,
                rebill_subscription_id: subscription_id,
                rebill_customer_id: customer_id,
                status: 'active',
                current_period_end: periodEnd.toISOString(),
                updated_at: new Date().toISOString(),
              },
              { onConflict: 'entity_type,entity_slug' }
            )
          if (grantErr) throw new Error(`entity entitlement grant failed: ${grantErr.message}`)
        }

        if (entityType === 'consignataria') {
          // `featured` NO se toca al cobrar (revisión del 17-10-2026). Es el destaque
          // MANUAL y getConsignatariaPlanStatus lo trata como PRO permanente: prenderlo
          // acá hacía que un pago dejara a la firma PRO para siempre aunque dejara de
          // pagar (past_due o fin de período sin renovar). El PRO pagado lo gobierna
          // sólo la fila de `subscriptions` con su current_period_end.

          // El perfil es estático (revalidate=false) → sin esto, el PRO recién se vería
          // en el próximo deploy. Revalidamos on-demand para que el hero PRO (logo
          // destacado + video del último remate) aparezca al instante de suscribirse.
          try {
            const cslug = getCanonicalSlug(entitySlug) || entitySlug
            revalidatePath(`/consignatarias/${cslug}`)
            // La landing /go (QR/flyers) también es estática → sin esto el QR seguiría
            // mostrando FREE tras pagar. Se revalida junto con el perfil.
            revalidatePath(`/go/${cslug}`)
            // Directorio (PRO primero + sello) y muro de la home (17-10-2026).
            revalidatePath('/consignatarias')
            revalidatePath('/')
          } catch (err) {
            console.error('revalidatePath consignataria PRO (activación) failed:', err)
          }

          // Quien pagó tiene que poder abrir el panel: si la ficha no es suya todavía,
          // queda un reclamo pendiente a su nombre (no la ficha: pagar no prueba ser
          // la firma). Ver lib/claims/reclamo-por-pago.ts.
          try {
            const reclamo = await asegurarReclamoPorPago(
              service as unknown as Parameters<typeof asegurarReclamoPorPago>[0],
              getCanonicalSlug(entitySlug) || entitySlug,
              metadata?.customerEmail,
            )
            if (reclamo === 'creado' || reclamo === 'error' || reclamo === 'otro_dueno') {
              logEvent({ eventType: reclamo === 'creado' ? 'webhook_received' : 'error', status: reclamo === 'creado' ? 'ok' : 'error', route: '/api/webhooks/rebill',
                         metadata: { motivo: 'reclamo_por_pago', resultado: reclamo, slug: entitySlug } })
            }
          } catch (err) {
            console.error('reclamo por pago falló:', err)
          }

          // Welcome email (best-effort, non-blocking). Tier=pro is already granted
          // by the subscriptions upsert above; this just confirms it to the firm.
          const welcomeTo = metadata?.customerEmail
          if (welcomeTo) {
            try {
              const profile = getProfile(getCanonicalSlug(entitySlug) || entitySlug)
              await sendConsignatariaProWelcome(
                welcomeTo,
                profile?.displayName || entitySlug,
                entitySlug,
              )
            } catch (err) {
              console.error('Consignataria welcome email failed:', err)
            }
          }
        }

        if (entityType === 'frigorifico') {
          // El plan PRO ya está otorgado por el upsert de subscriptions (getFrigorifico
          // PlanStatus lo lee), así que la vitrina de carne se habilita aunque no exista
          // fila de perfil. Si el frigorífico reclamó, prendemos también featured.
          // Igual que consignataria: `featured` es el destaque manual, no se escribe al cobrar.
          // El perfil es estático → revalidar para que la vitrina + RFQ aparezcan ya.
          try {
            revalidatePath(`/frigorificos/${entitySlug}`)
          } catch (err) {
            console.error('revalidatePath frigorifico PRO (activación) failed:', err)
          }
        }

        break
      }

      case 'payment.failure': {
        const { subscription_id } = data
        if (!subscription_id) break

        // Try entity table first
        const { data: entSub } = await service
          .from('subscriptions')
          .select('id')
          .eq('rebill_subscription_id', subscription_id)
          .maybeSingle()

        if (entSub) {
          await service
            .from('subscriptions')
            .update({ status: 'past_due', updated_at: new Date().toISOString() })
            .eq('rebill_subscription_id', subscription_id)
          // past_due ya no cuenta como PRO (getFeaturedSlugs): directorio y muro
          // dejan de ponerla primera al instante (17-10-2026).
          try {
            revalidatePath('/consignatarias')
            revalidatePath('/')
          } catch (err) {
            console.error('revalidatePath (pago fallido) failed:', err)
          }
        } else {
          // Try user PRO Usuario first, then Enterprise
          const updates = { status: 'past_due', updated_at: new Date().toISOString() }
          const { data: proRow } = await service
            .from('user_subscriptions')
            .update(updates)
            .eq('rebill_subscription_id', subscription_id)
            .select('user_id')
          if (!proRow || proRow.length === 0) {
            await service
              .from('user_subscriptions')
              .update(updates)
              .eq('rebill_enterprise_subscription_id', subscription_id)
          }
        }

        break
      }

      case 'subscription.cancelled': {
        const { subscription_id } = data
        if (!subscription_id) break

        // Suscripción a un producto de datos. Se marca cancelada pero NO se toca
        // `current_period_end`: el período está pagado y el acceso se honra hasta ahí
        // (ver `src/lib/informes/acceso.ts`). Misma gracia que el resto del repo.
        const { data: prodSub } = await service
          .from('producto_subscriptions')
          .select('id')
          .eq('rebill_subscription_id', subscription_id)
          .maybeSingle()
        if (prodSub) {
          await service
            .from('producto_subscriptions')
            .update({
              status: 'cancelled',
              cancelled_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            })
            .eq('id', prodSub.id)
          break
        }

        // Try entity table first
        const { data: entSub } = await service
          .from('subscriptions')
          .select('entity_type, entity_slug')
          .eq('rebill_subscription_id', subscription_id)
          .maybeSingle()

        if (entSub) {
          // Gracia hasta fin de mes: marcamos status='cancelled' pero NO tocamos
          // current_period_end. El helper period-aware (getConsignatariaPlanStatus /
          // getFeaturedSlugs) honra una sub cancelada mientras el período pagado siga
          // vigente, y recién ahí cae a FREE. Rebill cancela inmediato y no manda evento
          // al vencer, así que el flip lo hace el rebuild diario del scraper (~24h).
          await service
            .from('subscriptions')
            .update({ status: 'cancelled', updated_at: new Date().toISOString() })
            .eq('rebill_subscription_id', subscription_id)

          if (entSub.entity_type === 'consignataria') {
            // `featured` no se toca: es el destaque manual (si la firma lo tenía antes de
            // pagar, lo conserva). La gracia la gobierna current_period_end de la sub.
            // Revalidar perfil + landing /go para que dejen de mostrar el hero PRO al instante.
            try {
              const cslug = getCanonicalSlug(entSub.entity_slug) || entSub.entity_slug
              revalidatePath(`/consignatarias/${cslug}`)
              revalidatePath(`/go/${cslug}`)
              revalidatePath('/consignatarias')
              revalidatePath('/')
            } catch (err) {
              console.error('revalidatePath consignataria (cancelación) failed:', err)
            }
          }

          if (entSub.entity_type === 'frigorifico') {
            // Misma gracia que consignataria: el helper honra la sub cancelada hasta
            // current_period_end; `featured` (destaque manual) no se toca.
            try {
              revalidatePath(`/frigorificos/${entSub.entity_slug}`)
            } catch (err) {
              console.error('revalidatePath frigorifico (cancelación) failed:', err)
            }
          }
        } else {
          // Try matching as PRO Usuario subscription first
          const { data: proRows } = await service
            .from('user_subscriptions')
            .update({
              // Keep tier='pro' on cancel — access is honored until current_period_end
              // (getCurrentSession gates on the period). Setting tier='free' here dropped
              // access the instant the user cancelled, even though they paid the month.
              status: 'cancelled',
              cancelled_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            })
            .eq('rebill_subscription_id', subscription_id)
            .select('user_id')

          if (!proRows || proRows.length === 0) {
            // Enterprise subscription cancelled — drop api_tier to none,
            // keep tier untouched (user could still be PRO Usuario)
            await service
              .from('user_subscriptions')
              .update({
                api_tier: 'none',
                api_tier_cancelled_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
              })
              .eq('rebill_enterprise_subscription_id', subscription_id)
          }
        }

        break
      }
    }

    return NextResponse.json({ received: true })
  } catch (err) {
    // Return 500 so Rebill retries — silent 200s mask real failures and
    // we end up with partially-applied subscription state.
    console.error('Webhook error:', err)
    // Revertir el dedup: si ya lo habíamos marcado como procesado pero el
    // otorgamiento falló, borrar la fila para que el retry re-procese (si no,
    // el evento queda "procesado" sin haber otorgado el acceso al que pagó).
    if (dedupEventId) {
      try {
        await requireServiceClient()
          .from('processed_webhook_events')
          .delete()
          .eq('event_id', dedupEventId)
          .eq('source', 'rebill')
      } catch (rollbackErr) {
        console.error('Webhook dedup rollback failed:', rollbackErr)
      }
    }
    const message = err instanceof Error ? err.message : 'unknown'
    return NextResponse.json(
      { error: 'internal_error', message },
      { status: 500 },
    )
  }
}
