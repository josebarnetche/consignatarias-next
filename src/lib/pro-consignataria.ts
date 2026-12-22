/**
 * PRO Consignataria: LA fuente única del producto (nombre, precio, qué trae, qué no y
 * cómo se pide). Decisión del 14-12-2026: PRO deja de ser "tu firma primero en el
 * directorio" a ARS 45.000 y pasa a ser dos hojas por mes del mercado con la marca de
 * la firma, listas para mandar por WhatsApp a sus propios clientes, con El Corredor
 * completo de respaldo.
 *
 * Toda superficie que nombre el plan (portada, /planes, /para-consignatarias, la
 * propuesta, los mails, /api/planes, llms.txt, el servidor MCP, el agente) lee de acá.
 * Si cambia el precio o el contenido, se cambia en este archivo.
 *
 * Reglas de texto que valen en todas esas superficies:
 *  - No se prometen consultas, clientes ni cantidades.
 *  - No se dice que PRO influya en lo que responden las IA.
 *  - El contacto del productor que deja sus datos en el sitio no es parte del plan.
 *  - No incluye datos de Australia ni precio de ternero (el MAG no los opera).
 *
 * NO confundir con el PRO abierto de ARS 9.900 (src/lib/plan-pro.ts): ese es personal,
 * para cualquiera, y da series completas, CSV y alertas.
 *
 * Sin imports de servidor: la usan componentes de cliente.
 */

export const CONTACTO_PRO_CONSIGNATARIA = 'agro@memola.com.ar'

const ASUNTO = 'El Corredor con mi marca'

/** mailto con asunto (y la firma, si se sabe cuál es). Es la ÚNICA vía para pedir el plan. */
export function enlaceMuestraPro(firma?: string): string {
  const asunto = encodeURIComponent(firma ? `${ASUNTO} - ${firma}` : ASUNTO)
  return `mailto:${CONTACTO_PRO_CONSIGNATARIA}?subject=${asunto}`
}

export const PRO_CONSIGNATARIA = {
  nombre: 'PRO Consignataria',
  subtitulo: 'El Corredor con tu marca',
  /** Una frase, para metadatos y listados. */
  resumen:
    'Dos hojas por mes del mercado ganadero con la marca, los colores y el contacto de tu firma, listas para mandar por WhatsApp a tus clientes.',
  precioArs: 150_000,
  moneda: 'ARS',
  periodo: 'mensual',
  permanencia: false,
  incluye: [
    'Dos hojas por mes con el logo, los colores y el contacto de tu firma',
    'Listas para mandar por WhatsApp o por correo a tus propios clientes',
    'Precios por categoría y peso, con lo que se pagó en el Mercado Agroganadero de Cañuelas',
    'Estacionalidad: cómo viene el precio para esta época del año',
    'Tres números del mes, explicados en una frase',
    'Solo los remates de tu firma, con fecha y lugar',
    'El Corredor completo como respaldo, con la fuente y la fecha de cada dato',
  ],
  noIncluye: [
    'No prometemos clientes nuevos ni consultas: sirve para estar presente con los que tu firma ya tiene',
    'No incluye datos de contacto de productores ni de otras firmas',
    'No te pedimos tu lista de clientes: el envío lo hace tu firma',
    'No incluye precio de ternero: el Mercado Agroganadero no lo opera',
  ],
  contacto: CONTACTO_PRO_CONSIGNATARIA,
} as const

/** "ARS 150.000" */
export const PRECIO_PRO_CONSIGNATARIA = `ARS ${PRO_CONSIGNATARIA.precioArs.toLocaleString('es-AR')}`
/** "ARS 150.000 + IVA por mes" */
export const PRECIO_PRO_CONSIGNATARIA_MES = `${PRECIO_PRO_CONSIGNATARIA} + IVA por mes`
/** "ARS 150.000 + IVA por mes, sin permanencia" */
export const CONDICION_PRO_CONSIGNATARIA = `${PRECIO_PRO_CONSIGNATARIA_MES}, sin permanencia`

/**
 * Lo que cualquier firma usa gratis con su ficha reclamada. Cada línea está abierta en
 * el código sin mirar el plan (14-12-2026): ficha y /go/[slug] (QR), alta de remates y
 * resultados del panel, /api/widget/[slug] y las visitas del panel.
 */
export const FICHA_GRATUITA = [
  'Tu ficha con teléfono, web y próximos remates',
  'Panel para cargar tus remates y sus resultados',
  'Página propia con código QR, para imprimir o compartir',
  'Cartel con tus próximos remates para pegar en tu web',
  'Cuántas visitas tuvo tu ficha y desde dónde llegaron',
] as const

/**
 * ¿Se puede pagar el plan por internet? Hoy NO, por ninguna vía: falta un permiso de
 * datos antes de cobrarlo. Mientras sea false, el servidor rechaza el alta en
 * /api/consignataria/checkout-public, /api/subscribe (consignataria), /api/x402/pro y
 * /api/redeem-points, y lib/rebill no crea enlaces para este plan. No toca webhooks,
 * conciliación, bajas ni suscripciones que ya existan.
 *
 * Antes de ponerla en true hay que cambiar el monto: el código de cobro conserva el de
 * la PRO anterior (REBILL_CONSIGNATARIA_PRO_AMOUNT, ARS 45.000).
 */
export const VENTA_ONLINE_PRO_CONSIGNATARIA: boolean = false

export const CODIGO_SIN_VENTA_ONLINE = 'pro_consignataria_sin_venta_online'
export const MENSAJE_SIN_VENTA_ONLINE =
  `PRO Consignataria no se contrata ni se paga por internet. Escribinos a ${CONTACTO_PRO_CONSIGNATARIA} y te mostramos una edición.`

/** Cuerpo del error (con estado 410) que devuelven las rutas de cobro de este plan. */
export const ERROR_SIN_VENTA_ONLINE = {
  error: MENSAJE_SIN_VENTA_ONLINE,
  code: CODIGO_SIN_VENTA_ONLINE,
  contacto: CONTACTO_PRO_CONSIGNATARIA,
} as const
