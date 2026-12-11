import { describe, it, expect, vi, beforeEach } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

// Resend no lanza cuando la API rechaza: devuelve `{ error }`. El envío de El Corredor
// registra en el_corredor_envios solo lo que salió, y la continuación del día 2 retoma
// el resto. Si un rechazo (el tope diario, sin ir más lejos) se leyera como éxito, ese
// suscriptor quedaría marcado como enviado y no lo recibiría nunca.
const send = vi.fn()
vi.mock('resend', () => ({
  Resend: class {
    emails = { send }
  },
}))
vi.mock('./ops', () => ({ logEvent: vi.fn(), enviarEnSegundoPlano: vi.fn() }))
// El enlace de baja lleva una firma que depende del entorno: fijo, para comparar el mail entero.
vi.mock('@/lib/newsletter/baja', () => ({
  urlBaja: (e: string) => `https://x/baja?e=${e}`,
  urlBajaOneClick: (e: string) => `https://x/baja1?e=${e}`,
}))

describe('el envío de El Corredor', () => {
  beforeEach(() => {
    process.env.RESEND_API_KEY = 're_test'
    send.mockReset()
  })

  it('un rechazo de Resend es una falla, no un envío', async () => {
    send.mockResolvedValue({ data: null, error: { name: 'daily_quota_exceeded', message: 'tope diario' } })
    const { sendElCorredorDelivery } = await import('./email')
    const r = await sendElCorredorDelivery('a@ejemplo.com', 'Noviembre · 2026', 'https://x/el-corredor/noviembre-2026.pdf')
    expect(r.success).toBe(false)
    expect(r.error).toContain('daily_quota_exceeded')
  })

  it('un envío aceptado es un éxito', async () => {
    send.mockResolvedValue({ data: { id: 'em_1' }, error: null })
    const { sendElCorredorDelivery } = await import('./email')
    const r = await sendElCorredorDelivery('a@ejemplo.com', 'Noviembre · 2026', 'https://x/el-corredor/noviembre-2026.pdf')
    expect(r.success).toBe(true)
  })

  it('la corrección tampoco toma un rechazo por éxito', async () => {
    send.mockResolvedValue({ data: null, error: { name: 'rate_limit_exceeded', message: 'x' } })
    const { sendElCorredorCorreccion } = await import('./email')
    const r = await sendElCorredorCorreccion('a@ejemplo.com', 'Noviembre · 2026', 'https://x/el-corredor/noviembre-2026.pdf')
    expect(r.success).toBe(false)
  })
})

describe('el encabezado de los mails de El Corredor', () => {
  beforeEach(() => {
    process.env.RESEND_API_KEY = 're_test'
    send.mockReset()
    send.mockResolvedValue({ data: { id: 'em_1' }, error: null })
  })

  // El eyebrow es el del informe en el sitio; el inglés no vuelve por copiar un mail viejo.
  it('la entrega y la corrección llevan el eyebrow en castellano', async () => {
    const { sendElCorredorDelivery, sendElCorredorCorreccion } = await import('./email')
    await sendElCorredorDelivery('a@ejemplo.com', 'Noviembre · 2026', 'https://x/el-corredor/noviembre-2026.pdf')
    await sendElCorredorCorreccion('a@ejemplo.com', 'Noviembre · 2026', 'https://x/el-corredor/noviembre-2026.pdf')
    expect(send).toHaveBeenCalledTimes(2)
    for (const [msg] of send.mock.calls) {
      expect(msg.html).toContain('Mesa de hacienda &middot; cierre mensual')
      expect(msg.html).not.toMatch(/Decision Infrastructure/i)
    }
  })
})

// La co-edición agrega UNA línea debajo de la edición. Sin co-editora el mail es el de
// antes, letra por letra: el fixture se generó con email.ts antes del cambio (20209c06).
describe('la entrega de El Corredor con y sin co-editora', () => {
  const ED = 'Noviembre · 2026'
  const PDF = 'https://x/el-corredor/noviembre-2026.pdf'
  beforeEach(() => {
    process.env.RESEND_API_KEY = 're_test'
    send.mockReset()
    send.mockResolvedValue({ data: { id: 'em_1' }, error: null })
  })

  it('sin co-editora, el mail es exactamente el de antes', async () => {
    const antes = JSON.parse(readFileSync(join(__dirname, '__fixtures__/el-corredor-entrega-sin-coeditora.json'), 'utf8'))
    const { sendElCorredorDelivery } = await import('./email')
    await sendElCorredorDelivery('a@ejemplo.com', ED, PDF)
    await sendElCorredorDelivery('a@ejemplo.com', ED, PDF, null)
    await sendElCorredorDelivery('a@ejemplo.com', ED, PDF, '')
    for (const [msg] of send.mock.calls) {
      expect(msg.subject).toBe(antes.subject)
      expect(msg.html).toBe(antes.html)
      expect(msg.html).not.toContain('Co-edición')
    }
  })

  it('con co-editora, la única diferencia es la línea, con el nombre escapado', async () => {
    const { sendElCorredorDelivery } = await import('./email')
    await sendElCorredorDelivery('a@ejemplo.com', ED, PDF)
    await sendElCorredorDelivery('a@ejemplo.com', ED, PDF, 'Hacienda <Ejemplo> & Cía.')
    const [[sin], [con]] = send.mock.calls
    const linea = con.html.match(/<div[^>]*>Co-edición con [^<]*<\/div>/)![0]
    expect(linea).toContain('Co-edición con Hacienda &lt;Ejemplo&gt; &amp; Cía.')
    expect(con.html.replace(linea, '')).toBe(sin.html)
    expect(con.subject).toBe(sin.subject)
  })
})
