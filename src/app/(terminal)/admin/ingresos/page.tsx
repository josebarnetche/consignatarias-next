import type { Metadata } from 'next'
import { createAdminClient } from '@/lib/supabase-server'
import { AdminPageHeader, AdminSection, AdminEmpty, KpiRow, KpiCell } from '@/components/admin/kit'
import Stat from '@/components/ui/Stat'
import Badge, { type BadgeTone } from '@/components/ui/Badge'
import { hashEmail, ipValida, normalizarEmail, RETENCION_DIAS, type ResultadoLogin } from '@/lib/login-intentos'

export const dynamic = 'force-dynamic'
export const revalidate = 0
export const metadata: Metadata = { title: 'Ingresos al login · Admin' }

/**
 * /admin/ingresos — registro de intentos de ingreso al login (tabla `login_attempts`).
 * El gate de admin lo hace el layout padre. Filtros por URL: ?email= (se busca por su
 * hash, el correo no está guardado en claro) e ?ip=.
 */

const TZ = 'America/Argentina/Buenos_Aires'
const LIMITE = 200
const nf = (n: number) => n.toLocaleString('es-AR')

const RESULTADO: Record<ResultadoLogin, { label: string; tone: BadgeTone }> = {
  ok: { label: 'Ingresó', tone: 'positive' },
  clave_incorrecta: { label: 'Contraseña incorrecta', tone: 'warning' },
  usuario_inexistente: { label: 'Usuario inexistente', tone: 'warning' },
  bloqueado: { label: 'Bloqueado', tone: 'negative' },
  magic_link_pedido: { label: 'Pidió enlace', tone: 'accent' },
  error: { label: 'Error', tone: 'neutral' },
}

const METODO: Record<string, string> = {
  password: 'Contraseña',
  magic_link: 'Enlace por mail',
  google: 'Google',
}

interface Fila {
  id: number
  created_at: string
  metodo: string
  resultado: string
  email_mascara: string | null
  email_dominio: string | null
  user_id: string | null
  detalle: string | null
  ip: unknown
  pais: string | null
  user_agent: string | null
}

function fecha(iso: string): string {
  return new Date(iso).toLocaleString('es-AR', {
    timeZone: TZ,
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

export default async function IngresosPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string; ip?: string }>
}) {
  const sp = await searchParams
  const emailFiltro = normalizarEmail(sp.email)
  const ipFiltro = ipValida((sp.ip ?? '').trim())
  const secreto = process.env.LOGIN_INTENTOS_SECRETO
  const hashFiltro = emailFiltro ? hashEmail(emailFiltro, secreto) : null

  const admin = createAdminClient()
  const desde7 = new Date(Date.now() - 7 * 86_400_000).toISOString()

  let query = admin
    .from('login_attempts')
    .select('id, created_at, metodo, resultado, email_mascara, email_dominio, user_id, detalle, ip, pais, user_agent')
    .order('created_at', { ascending: false })
    .limit(LIMITE)
  if (hashFiltro) query = query.eq('email_hash', hashFiltro)
  if (ipFiltro) query = query.eq('ip', ipFiltro)

  const [{ data: filas, error }, { data: semana }] = await Promise.all([
    emailFiltro && !hashFiltro ? Promise.resolve({ data: [] as Fila[], error: null }) : query,
    admin.from('login_attempts').select('resultado, ip').gte('created_at', desde7).limit(10_000),
  ])

  const lista = (filas ?? []) as Fila[]
  const s = semana ?? []
  const cuenta = (r: ResultadoLogin) => s.filter((x) => x.resultado === r).length
  const fallidos = cuenta('clave_incorrecta') + cuenta('usuario_inexistente')
  const ips = new Set(s.map((x) => String(x.ip ?? ''))).size

  return (
    <>
      <AdminPageHeader
        title="Ingresos al login"
        description={`Cada intento de entrar: con contraseña, por enlace o con Google. Se guarda ${RETENCION_DIAS} días; el correo va enmascarado y hasheado.`}
        meta={`últimos ${LIMITE}`}
      />

      <AdminSection title="Últimos 7 días">
        <KpiRow cols={5}>
          <KpiCell><Stat label="Intentos" value={nf(s.length)} /></KpiCell>
          <KpiCell><Stat label="Ingresaron" value={nf(cuenta('ok'))} tone="positive" /></KpiCell>
          <KpiCell><Stat label="Fallidos" value={nf(fallidos)} tone={fallidos > 0 ? 'warning' : undefined} /></KpiCell>
          <KpiCell><Stat label="Bloqueados" value={nf(cuenta('bloqueado'))} tone={cuenta('bloqueado') > 0 ? 'negative' : undefined} /></KpiCell>
          <KpiCell><Stat label="IPs distintas" value={nf(ips)} /></KpiCell>
        </KpiRow>
      </AdminSection>

      <AdminSection title="Buscar">
        <form method="get" className="flex flex-wrap gap-2 text-data font-terminal">
          <input
            name="email"
            type="email"
            defaultValue={sp.email ?? ''}
            placeholder="correo exacto"
            className="bg-zinc-900 border border-zinc-800 rounded px-2 py-1 text-zinc-200 min-w-[16rem]"
          />
          <input
            name="ip"
            defaultValue={sp.ip ?? ''}
            placeholder="IP"
            className="bg-zinc-900 border border-zinc-800 rounded px-2 py-1 text-zinc-200"
          />
          <button type="submit" className="border border-zinc-700 rounded px-3 py-1 text-zinc-300 hover:text-ink">
            Filtrar
          </button>
          {(sp.email || sp.ip) && (
            <a href="/admin/ingresos" className="px-2 py-1 text-zinc-500 hover:text-zinc-300">Limpiar</a>
          )}
        </form>
        {emailFiltro && !hashFiltro && (
          <p className="mt-2 text-xxs text-warning font-terminal">
            Falta la variable LOGIN_INTENTOS_SECRETO: sin ella no se guarda el hash y no se puede buscar por correo.
          </p>
        )}
      </AdminSection>

      <AdminSection title="Intentos" flush>
        {error ? (
          <AdminEmpty>No se pudo leer el registro ({error.message}). ¿Está aplicada la migración 20261222_registro_intentos_login?</AdminEmpty>
        ) : lista.length === 0 ? (
          <AdminEmpty>Sin intentos registrados{emailFiltro || ipFiltro ? ' para ese filtro' : ''}.</AdminEmpty>
        ) : (
          <div className="overflow-x-auto">
            <table className="terminal-table">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Correo</th>
                  <th>Método</th>
                  <th>Resultado</th>
                  <th>IP</th>
                  <th>País</th>
                  <th className="hidden md:table-cell">Navegador</th>
                </tr>
              </thead>
              <tbody>
                {lista.map((f) => {
                  const r = RESULTADO[f.resultado as ResultadoLogin] ?? { label: f.resultado, tone: 'neutral' as BadgeTone }
                  const ip = f.ip ? String(f.ip) : null
                  return (
                    <tr key={f.id}>
                      <td className="text-xxs text-zinc-400 tabular-nums whitespace-nowrap">{fecha(f.created_at)}</td>
                      <td className="text-zinc-300">{f.email_mascara ?? '—'}</td>
                      <td className="text-zinc-400">{METODO[f.metodo] ?? f.metodo}</td>
                      <td>
                        <span title={f.detalle ?? undefined}><Badge tone={r.tone}>{r.label}</Badge></span>
                      </td>
                      <td className="tabular-nums">
                        {ip ? (
                          <a href={`/admin/ingresos?ip=${encodeURIComponent(ip)}`} className="text-zinc-300 hover:text-ink">{ip}</a>
                        ) : '—'}
                      </td>
                      <td className="text-zinc-400">{f.pais ?? '—'}</td>
                      <td className="hidden md:table-cell max-w-[18rem] truncate text-xxs text-zinc-500" title={f.user_agent ?? undefined}>
                        {f.user_agent ?? '—'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </AdminSection>
    </>
  )
}
