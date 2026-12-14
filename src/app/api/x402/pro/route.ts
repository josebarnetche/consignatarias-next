import { NextRequest, NextResponse } from 'next/server'
import { ERROR_SIN_VENTA_ONLINE, PRO_CONSIGNATARIA, VENTA_ONLINE_PRO_CONSIGNATARIA } from '@/lib/pro-consignataria'
import { handlePaidTool } from '@/lib/x402-handler'
import { activarProX402, cotizarProUsdCents, proArsMensual, proMeses, validarSlugPro } from '@/lib/pro-x402'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * CERRADO desde el 14-12-2026: devuelve 410 (nunca un 402 con monto) mientras
 * VENTA_ONLINE_PRO_CONSIGNATARIA sea false. Antes activaba la PRO anterior con USDC
 * (Base), al mismo precio en pesos que Rebill cotizado al blue del día.
 * GET/POST ?slug=<consignataria>&meses=1..12 → 402 con el monto exacto → pago
 * → activación inmediata (sello PRO, primer lugar) y extensión si ya tenía.
 */
const SPEC = {
  resource: 'https://www.consignatarias.com.ar/api/x402/pro',
  description:
    `PRO Consignataria: ${PRO_CONSIGNATARIA.resumen} Params: slug (consignataria del directorio), meses (1-12, default 1).`,
  usdCents: (args: Record<string, unknown>) => cotizarProUsdCents(proMeses(args.meses)),
  validate: (args: Record<string, unknown>) => {
    if (!validarSlugPro(args.slug)) {
      return 'slug inválido: tiene que ser una consignataria del directorio. Buscala en https://www.consignatarias.com.ar/consignatarias o con el tool MCP buscar_consignataria.'
    }
    try {
      proMeses(args.meses)
    } catch (e) {
      return e instanceof Error ? e.message : 'meses inválido.'
    }
    return null
  },
  run: async (args: Record<string, unknown>, pago: { payer: string; transaction: string }) => {
    const firma = validarSlugPro(args.slug)!
    const meses = proMeses(args.meses)
    const { hasta } = await activarProX402({
      canonical: firma.canonical,
      meses,
      payer: pago.payer,
      transaction: pago.transaction,
    })
    return {
      texto:
        `PRO activado para ${firma.nombre} hasta el ${hasta} (${meses} mes${meses > 1 ? 'es' : ''}, ` +
        `ARS ${(proArsMensual() * meses).toLocaleString('es-AR')} pagados en USDC). ` +
        `Perfil: https://www.consignatarias.com.ar/consignatarias/${firma.canonical}`,
      data: { slug: firma.canonical, nombre: firma.nombre, meses, pro_hasta: hasta },
    }
  },
}

/** El plan no se vende por internet: ni siquiera se cotiza. */
const cerrado = () => NextResponse.json(ERROR_SIN_VENTA_ONLINE, { status: 410 })

export async function GET(req: NextRequest) {
  if (!VENTA_ONLINE_PRO_CONSIGNATARIA) return cerrado()
  return handlePaidTool(req, SPEC)
}
export async function POST(req: NextRequest) {
  if (!VENTA_ONLINE_PRO_CONSIGNATARIA) return cerrado()
  return handlePaidTool(req, SPEC)
}
