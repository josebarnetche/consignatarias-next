import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/admin-auth'
import { createPaymentLink } from '@/lib/rebill'
import { ERROR_SIN_VENTA_ONLINE, VENTA_ONLINE_PRO_CONSIGNATARIA } from '@/lib/pro-consignataria'

export async function POST(request: NextRequest) {
  const auth = await requireAuth()
  if (!auth.authorized) return auth.response!

  try {
    const { planId, entitySlug, entityType } = await request.json()

    if (!planId || !entitySlug || !entityType) {
      return NextResponse.json(
        { error: 'Faltan campos requeridos: planId, entitySlug, entityType' },
        { status: 400 }
      )
    }

    if (entityType !== 'consignataria' && entityType !== 'frigorifico') {
      return NextResponse.json(
        { error: 'entityType debe ser "consignataria" o "frigorifico"' },
        { status: 400 }
      )
    }

    // El plan no se vende por internet (ver lib/pro-consignataria.ts): se corta antes de
    // tocar al cobrador. El código de abajo queda para cuando se habilite.
    if (entityType === 'consignataria' && !VENTA_ONLINE_PRO_CONSIGNATARIA) {
      return NextResponse.json(ERROR_SIN_VENTA_ONLINE, { status: 410 })
    }

    const checkout = await createPaymentLink(planId, auth.email!, entitySlug, entityType)

    return NextResponse.json({ url: checkout.url })
  } catch (err) {
    console.error('Subscribe error:', err)
    const errorMessage = err instanceof Error ? err.message : 'Error desconocido'
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    )
  }
}
