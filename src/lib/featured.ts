import { createServiceClient } from '@/lib/supabase'

/**
 * Firmas con PRO vigente: de acá salen el sello ★ PRO y el orden preferente en todo el
 * sitio (directorio, provincias, muro, calendario, newsletter, ficha, /go).
 *
 * La ÚNICA condición es una suscripción con acceso vigente: `status='active'` con
 * período vigente o sin período, o `status='cancelled'` aún DENTRO del período pagado
 * (gracia hasta fin de mes — Rebill cancela inmediato y sin gracia nativa).
 *
 * `consignatarias.featured` NO cuenta desde el 14-12-2026: era un destaque manual que le
 * ponía el sello a firmas que no pagan. La columna sigue en la base, pero no da sello,
 * ni orden, ni funciones. Misma regla que `getConsignatariaPlanStatus` (features.ts).
 *
 * Devuelve los canonical_slug. Ante cualquier error devuelve un Set vacío: las páginas
 * que la llaman nunca fallan por esto.
 */
// Memo SÓLO durante el build (17-10-2026): desde que el calendario, las fichas de
// remate y las provincias marcan a las firmas PRO, el build estático llama esto en
// ~1.000 páginas, ~2.000 consultas para un dato que no cambia en esos minutos. En
// runtime no se memoriza: cuando el webhook revalida una página tras un pago, la
// regeneración tiene que leer el estado nuevo, no uno de hace un minuto.
const EN_BUILD = process.env.NEXT_PHASE === 'phase-production-build'
let memo: { hasta: number; valor: Promise<Set<string>> } | null = null

export function getFeaturedSlugs(): Promise<Set<string>> {
  if (!EN_BUILD) return leerFeaturedSlugs()
  const ahora = Date.now()
  if (memo && memo.hasta > ahora) return memo.valor.then((s) => new Set(s))
  // Un fallo no se memoriza: devuelve vacío esta vez y reintenta en la próxima. Un
  // "cero firmas PRO" leído bien SÍ se memoriza: es un estado normal.
  const lectura = consultarVigentes()
  const valor = lectura.then((s) => s ?? new Set<string>())
  memo = { hasta: ahora + 60_000, valor }
  lectura.then((s) => { if (s === null && memo?.valor === valor) memo = null })
  return valor.then((s) => new Set(s))
}

async function leerFeaturedSlugs(): Promise<Set<string>> {
  return (await consultarVigentes()) ?? new Set()
}

/** Las firmas con suscripción vigente, o null si no se pudo leer. */
async function consultarVigentes(): Promise<Set<string> | null> {
  try {
    const supabase = createServiceClient()
    if (!supabase) return null

    const { data, error } = await supabase
      .from('subscriptions')
      .select('entity_slug, status, current_period_end')
      .eq('entity_type', 'consignataria')
      .in('status', ['active', 'cancelled'])

    if (error) return null

    const now = Date.now()
    const vigentes = (data || [])
      .filter(d => {
        const periodValid = !!d.current_period_end && new Date(d.current_period_end).getTime() > now
        // active: vigente o sin período. cancelled: solo en gracia (período vigente).
        return d.status === 'active' ? !d.current_period_end || periodValid : periodValid
      })
      .map(d => d.entity_slug)

    return new Set(vigentes)
  } catch {
    return null
  }
}
