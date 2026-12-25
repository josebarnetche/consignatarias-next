/**
 * value-events.ts — Registro único de EVENTOS DE VALOR del sistema interno de conteo.
 *
 * Qué es un "evento de valor": una acción del usuario que señala valor/intención real
 * a lo largo del journey (recurrencia, lead, engagement, funnel de pago, conversión,
 * descubrimiento AI, B2B). No es un pageview genérico — es un hecho con VALOR ATRIBUIBLE.
 *
 * Cada evento tiene un PESO = proximidad a la plata / fuerza de la señal. El sistema
 * cuenta eventos por tipo/entidad/fuente/día y computa un "índice de valor" ponderado
 * (Σ count×peso). Así una suscripción al calendario (recurrencia) o un clic de WhatsApp
 * (lead) pesan mucho más que ver el muro PRO, y podemos atribuir valor por canal
 * (ej. cuánto valor generan las sesiones que vienen de ChatGPT).
 *
 * Esta es la ÚNICA fuente de verdad: la usan el helper cliente (trackValueEvent), el
 * beacon (/api/track/event, que deriva el peso de acá y NO confía en el cliente) y los
 * reportes. Agregar un evento = agregar una línea acá.
 */

export type ValueEventGroup =
  | 'recurrencia' // crea visitas repetidas → la palanca de monetización #1
  | 'lead' // intención directa de contacto
  | 'engagement' // interacción con un remate puntual
  | 'funnel' // escalones del embudo de pago
  | 'conversion' // la plata de verdad
  | 'discovery' // origen estratégico (AI)
  | 'b2b' // intención de la consignataria (reclamar/PRO)

export interface ValueEventDef {
  weight: number
  group: ValueEventGroup
  label: string
}

export const VALUE_EVENTS = {
  // --- Recurrencia (lo que nos faltaba: que el anónimo vuelva) ---
  calendar_subscribe: { weight: 12, group: 'recurrencia', label: 'Suscripción a calendario' },
  calendar_download: { weight: 6, group: 'recurrencia', label: 'Descargó .ics de un remate' },
  newsletter_subscribe: { weight: 8, group: 'recurrencia', label: 'Suscripción a newsletter' },
  alert_create: { weight: 8, group: 'recurrencia', label: 'Alerta creada' },
  // La alerta del novillo en dólares. Pesa más que `alert_create` a propósito: aquélla
  // exige que el usuario fije un umbral —y tiene 0 usos en 48 usuarios—, ésta sólo pide
  // el mail. Es la señal de recurrencia más barata que tenemos.
  alerta_novillo_subscribe: { weight: 12, group: 'recurrencia', label: 'Se anotó a la alerta del novillo en USD' },

  // --- Lead / contacto (intención directa) ---
  contact_whatsapp: { weight: 10, group: 'lead', label: 'Clic WhatsApp' },
  contact_phone: { weight: 6, group: 'lead', label: 'Clic teléfono' },
  contact_email: { weight: 6, group: 'lead', label: 'Clic email' },
  contact_web: { weight: 4, group: 'lead', label: 'Clic sitio web' },
  // Form "pedí que te contacten" enviado (firmas sin contacto público). Lead
  // capturado de verdad — pesa como un WhatsApp.
  lead_form: { weight: 10, group: 'lead', label: 'Form de contacto enviado' },
  // Pidió que un proveedor de la guía lo contacte. Pesa como un lead directo: es una
  // intención de compra hacia un tercero, con datos propios entregados.
  proveedor_contacto: { weight: 10, group: 'lead', label: 'Pidió contacto con un proveedor' },
  // Motor de lead-gen a performance (herramientas gratis → producer_lead ruteado).
  lead_capture_open: { weight: 4, group: 'lead', label: 'Abrió "que me contacten"' },
  lead_capture_error: { weight: 0, group: 'lead', label: 'Error al enviar el formulario' },
  // Se fue con el formulario abierto y sin enviar. Lleva los NOMBRES de los campos
  // completos y del último que tocó, nunca los valores (src/lib/leads/abandono.ts).
  lead_capture_abandon: { weight: 0, group: 'lead', label: 'Dejó el formulario a medias' },
  lead_capture_submit: { weight: 12, group: 'lead', label: 'Lead de productor enviado' },
  // Calculó el valor de su lote en el tasador (/valuar-hacienda). Peso bajo: es
  // intención de vender, no un contacto. Lleva categoría, cabezas y kilos, nada personal.
  tasador_calculo: { weight: 3, group: 'lead', label: 'Tasó su lote' },

  // --- Engagement con un remate ---
  catalog_click: { weight: 5, group: 'engagement', label: 'Abrir catálogo' },
  live_click: { weight: 5, group: 'engagement', label: 'Abrir transmisión en vivo' },
  // Latido del muro de /remates/en-vivo: uno cada 5 minutos con la pestaña visible y
  // al menos un player en pantalla, con `meta.minutos` acumulados. Existe porque
  // `time_on_page` dispara una sola vez, al primer cambio de pestaña, y DESCARTA todo
  // lo que pase de una hora: en una página de remates de tres horas, las mejores
  // sesiones eran justo las que nunca se registraban. El máximo de `minutos` por
  // sesión es la permanencia real mirando hacienda.
  live_watch: { weight: 1, group: 'engagement', label: 'Siguió mirando el muro en vivo (5 min)' },
  youtube_channel_click: { weight: 3, group: 'engagement', label: 'Abrir canal de YouTube' },

  // --- Señales de engagement pasivo (first-party, ligadas al visitor_id) ---
  scroll_depth: { weight: 1, group: 'engagement', label: 'Scroll profundo (≥75%)' },
  time_on_page: { weight: 1, group: 'engagement', label: 'Tiempo en página' },
  tool_used: { weight: 4, group: 'engagement', label: 'Usó una herramienta' },

  // --- Funnel de pago ---
  pro_prompt_view: { weight: 1, group: 'funnel', label: 'Vio el muro PRO' },
  pro_prompt_click: { weight: 6, group: 'funnel', label: 'Clic en el muro PRO' },
  planes_view: { weight: 8, group: 'funnel', label: 'Vio /planes' },
  // Los muros de PRO abierto. `view` mide qué función topea con el límite y `click` cuál
  // de esas paredes empuja de verdad — sin los dos, no hay forma de saber si se está
  // gateando lo que la gente quiere o lo que a nosotros nos parece.
  premium_gate_view: { weight: 2, group: 'funnel', label: 'Topó con un muro PRO' },
  premium_gate_click: { weight: 10, group: 'funnel', label: 'Clic desde un muro PRO' },
  signup: { weight: 15, group: 'funnel', label: 'Alta de cuenta' },
  // El puente entre el alta y el segundo dia, que es donde hoy se pierde el 91 %.
  // `paso_click` pesa mas que la vista porque es la primera accion real de la cuenta.
  onboarding_view: { weight: 1, group: 'funnel', label: 'Vio los primeros pasos' },
  onboarding_paso_click: { weight: 6, group: 'funnel', label: 'Hizo un primer paso' },
  // Se bajo el informe completo de muestra. Es el escalon mas alto del embudo gratuito:
  // esa persona ya tiene el producto en la mano y sabe exactamente que se vende.
  informe_muestra_descarga: { weight: 14, group: 'funnel', label: 'Bajo el informe de muestra' },
  checkout_start: { weight: 30, group: 'funnel', label: 'Inició checkout' },

  // --- Funnel de la guía paga (compra única, ARS 100.000) ---
  // Nota: NO hay evento de clic en el banner. El banner es un server component en
  // landers SSG y no vale mandarles JS por un clic: el arribo al sales page con
  // ?ref=banner-* ES la medición del clic, y es la que importa.
  guia_view: { weight: 6, group: 'funnel', label: 'Vio el sales page de la guía' },
  guia_checkout_start: { weight: 30, group: 'funnel', label: 'Inició checkout de la guía' },

  // --- Funnel de los informes de datos (catálogo en `productos-datos.ts`) ---
  // Mismos pesos que la guía: son el mismo escalón del embudo con distinto producto.
  // `informe_view` pesa poco porque el sales page se ve mucho y decide poco; el
  // checkout pesa 30 porque ahí el visitante ya escribió su mail y llegó a Rebill.
  // Las 478 fichas publicas de productividad. Pesan poco por unidad —son tráfico de
  // búsqueda, no intención— pero son el escalón que alimenta todo el embudo, y sin
  // medirlas el activo entero es invisible para nuestra propia medición.
  ficha_productividad_view: { weight: 2, group: 'discovery', label: 'Vio una ficha de productividad' },
  // El clic de una ficha al informe. ES el número que dice si las fichas trabajan para
  // el producto o sólo traen visitas que se van.
  informe_cta_click: { weight: 8, group: 'funnel', label: 'Clic al informe desde una ficha' },
  informe_view: { weight: 6, group: 'funnel', label: 'Vio el sales page de un informe' },
  // La salida de una página-respuesta. Esas páginas rankean primeras y terminan en 93-95%
  // de sesiones de una sola vista: contestan tan bien que nadie sigue. Este evento es el
  // único que dice si el bloque de "con tus números" abre el callejón o no.
  siguiente_paso_click: { weight: 6, group: 'funnel', label: 'Pasó de una respuesta a la herramienta' },
  // Cuántos campos liquida por mes quien deja su contrato. No es una conversión: es la
  // pregunta que decide si existe un producto de cartera. La mediana declarada hasta hoy
  // es de 68,5 ha —un campo, un canon— y ése no paga suscripción; el que liquida veinte,
  // tal vez sí. Sin este dato, construirlo sería adivinar.
  cartera_declarada: { weight: 4, group: 'discovery', label: 'Declaró cuántos campos liquida' },
  // Dejó el mail en un producto que todavía no se entrega. Pesa como una suscripción
  // al newsletter (8): es la misma acción, con intención de compra declarada encima.
  informe_waitlist: { weight: 10, group: 'recurrencia', label: 'Se anotó a la espera de un informe' },
  // El escalón que faltaba: entre ver el sales page y escribir el mail hay que elegir
  // zona. Sin esto, 25 vistas y 0 checkouts no dicen SI la zona es la barrera.
  informe_variante_select: { weight: 10, group: 'funnel', label: 'Eligió zona del informe' },
  informe_checkout_start: { weight: 30, group: 'funnel', label: 'Inició checkout de un informe' },
  // Apretó comprar y el checkout no abrió (nuestra API o Rebill fallaron). Pesa casi nada
  // porque no es valor: es la alarma. Entre el 31-ago y el 17-sep el checkout devolvió 500
  // en cada intento y no quedó rastro, porque el start se emitía recién después del éxito.
  informe_checkout_error: { weight: 1, group: 'funnel', label: 'El checkout de un informe no abrió' },

  // --- Conversión (la plata) ---
  subscription_paid: { weight: 100, group: 'conversion', label: 'Pago confirmado' },
  guia_purchased: { weight: 100, group: 'conversion', label: 'Guía paga comprada' },
  informe_purchased: { weight: 100, group: 'conversion', label: 'Informe de datos comprado' },

  // --- Descubrimiento (origen AI — la tesis de citabilidad) ---
  ai_referral: { weight: 3, group: 'discovery', label: 'Llegó desde un motor de IA' },

  // --- B2B (la consignataria sobre su propio perfil) ---
  claim_cta_click: { weight: 4, group: 'b2b', label: 'Clic en reclamar perfil' },
  // Clic en la burbuja global de WhatsApp que nos escribe a NOSOTROS
  // (intención de sumarse como consignataria a la plataforma). Peso alto:
  // es un lead B2B directo hacia nuestro número.
  whatsapp_lead: { weight: 12, group: 'b2b', label: 'Clic WhatsApp — quiere ser consignataria' },
} as const satisfies Record<string, ValueEventDef>

export type ValueEvent = keyof typeof VALUE_EVENTS

export function isValueEvent(e: string): e is ValueEvent {
  return Object.prototype.hasOwnProperty.call(VALUE_EVENTS, e)
}

export function eventWeight(e: ValueEvent): number {
  return VALUE_EVENTS[e].weight
}

/** Entidades a las que se atribuye un evento. */
export type ValueEntityType = 'consignataria' | 'frigorifico' | 'categoria' | 'remate' | 'global'

/** Fuentes de tráfico para atribución (derivadas client-side). */
export type ValueSource = 'ai' | 'organic' | 'direct' | 'referral' | 'social' | 'unknown'
