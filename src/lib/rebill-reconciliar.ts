/**
 * Reglas de la reconciliación con Rebill para lo que se paga por período.
 * El webhook es el camino rápido; si falla, la reconciliación otorga con esto.
 */

const DIA = 86_400_000

/** Hasta cuándo cubre un pago mensual. */
export const cubreHasta = (pagoCreado: string) => new Date(Date.parse(pagoCreado) + 30 * DIA)

/**
 * ¿El período registrado ya cubre este pago? Tres días de margen: el webhook suma un mes
 * de calendario a los productos, y el de febrero tiene 28 días, no 30. Vale también para una suscripción cancelada después de
 * pagar (la gracia ya está registrada y no se reactiva), pero no para una impaga.
 */
export function periodoCubierto(
  sub: { status: string; current_period_end: string | null } | null | undefined,
  pagoCreado: string,
): boolean {
  if (!sub?.current_period_end || !['active', 'cancelled'].includes(sub.status)) return false
  return Date.parse(sub.current_period_end) >= cubreHasta(pagoCreado).getTime() - 3 * DIA
}

/**
 * Enterprise no guarda período: un pago ya se aplicó si el plan se activó, o se canceló,
 * después de cobrarlo. Una renovación del mismo plan activo tampoco cambia nada.
 */
export function enterpriseAplicado(
  sub: { api_tier: string; api_tier_activated_at: string | null; api_tier_cancelled_at: string | null } | null | undefined,
  tier: string,
  pagoCreado: string,
): boolean {
  if (!sub) return false
  const pago = Date.parse(pagoCreado)
  const despues = (f: string | null) => !!f && Date.parse(f) >= pago
  return sub.api_tier === tier || despues(sub.api_tier_activated_at) || despues(sub.api_tier_cancelled_at)
}

/**
 * Tapa los mails de un texto. El workflow imprime la respuesta en un log público, y un
 * error de Resend o de la base puede traer el mail del comprador adentro.
 */
export const sinMails = (texto: string) => texto.replace(/[^\s@<>()"'=,;:]+@[^\s@<>()"'=,;:]+/g, '[mail]')

export const TIERS_API = ['starter', 'growth', 'scale'] as const
export type TierApi = (typeof TIERS_API)[number]
export const esTierApi = (t: unknown): t is TierApi => TIERS_API.includes(t as TierApi)
