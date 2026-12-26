import { describe, expect, it } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'
import { avisoDuenioDeCampo, camposDe, hablaDelCampoPublicado, hiloPorMessageId, resumenCampoPublicado, telefonoEnTexto, type CampoDuenio } from './asociar'

/** Base mínima: filtra por eq/ilike y devuelve filas, como PostgREST. */
function baseFalsa(tablas: Record<string, Array<Record<string, unknown>>>): SupabaseClient {
  const leer = (fila: Record<string, unknown>, col: string): unknown =>
    col.split(/->>?/).reduce<unknown>((v, k) => (v as Record<string, unknown> | undefined)?.[k], fila)
  return {
    from(tabla: string) {
      let filas = [...(tablas[tabla] ?? [])]
      const q = {
        select: () => q,
        eq: (c: string, v: unknown) => ((filas = filas.filter((f) => leer(f, c) === v)), q),
        ilike: (c: string, v: string) => ((filas = filas.filter((f) => String(leer(f, c)).toLowerCase().includes(v.replace(/%/g, '').toLowerCase()))), q),
        not: (c: string) => ((filas = filas.filter((f) => leer(f, c) != null)), q),
        order: () => q,
        limit: (n: number) => Promise.resolve({ data: filas.slice(0, n), error: null }),
      }
      return q
    },
  } as unknown as SupabaseClient
}

const campo: CampoDuenio = {
  id: 11, slug: 'campo-15-ha-chaco-11', operacion: 'ambos', hectareas: 15, partido: 'Sáenz Peña', provincia: 'Chaco', status: 'publicado',
  precio_usd_ha: 999, precio_kg_ha_mes: 2.4, contacto_nombre: 'Persona Ejemplo', contacto_telefono: '364 4000000',
}
const REAL = '<0103-abc-000000@sa-east-1.amazonses.com>'

describe('de quién es el correo', () => {
  it('reconoce el hilo por el Message-ID que puso el proveedor', async () => {
    const db = baseFalsa({
      email_events: [{ subject: 'Tu consulta de hacienda', recipient: 'ana@example.com', raw: { data: { message_id: REAL } } }],
      agente_mensajes: [{ dir: 'out', asunto: 'Tu consulta de hacienda', para: 'ana@example.com', lead_id: 50, oferta_id: 90, clasificacion: { plantilla: 'oferta' } }],
    })
    expect(await hiloPorMessageId(db, [REAL])).toEqual({ leadId: 50, ofertaId: 90, plantilla: 'oferta' })
    expect(await hiloPorMessageId(db, ['<otro@x>'])).toBeNull()
  })

  it('un correo del mismo asunto a OTRA persona no presta su caso', async () => {
    const db = baseFalsa({
      email_events: [{ subject: 'Aviso', recipient: 'ana@example.com', raw: { data: { message_id: REAL } } }],
      agente_mensajes: [{ dir: 'out', asunto: 'Aviso', para: 'beto@example.com', lead_id: 7, oferta_id: null, clasificacion: null }],
    })
    expect(await hiloPorMessageId(db, [REAL])).toBeNull()
  })

  it('si el mensaje no está guardado, usa la referencia del asunto enviado', async () => {
    const db = baseFalsa({ email_events: [{ subject: 'Tasación [C-83]', recipient: 'ana@example.com', raw: { data: { message_id: REAL } } }] })
    expect(await hiloPorMessageId(db, [REAL])).toEqual({ leadId: 83, ofertaId: null, plantilla: null })
  })

  it('encuentra a quien cargó un campo, sin importar mayúsculas', async () => {
    const db = baseFalsa({ campos: [{ ...campo, contacto_email: 'ana@example.com' }] })
    expect((await camposDe(db, 'Ana@Example.com'))[0].id).toBe(11)
    expect(await camposDe(db, 'nadie@example.com')).toEqual([])
    expect(await camposDe(db, '')).toEqual([])
  })

  it('distingue la respuesta al aviso de publicación', () => {
    expect(hablaDelCampoPublicado('Re: Tu campo ya está publicado en consignatarias.com.ar')).toBe(true)
    expect(hablaDelCampoPublicado('Re: Tu consulta [C-50]')).toBe(false)
  })
})

describe('aviso a José', () => {
  it('dice quién, qué campo, y los dos teléfonos si son distintos', () => {
    const { titulo, cuerpo } = avisoDuenioDeCampo({ de: 'ana@example.com', asunto: 'Re: Tu campo', texto: 'sugiero una llamada telefónica 343.5000000', campos: [campo] })
    expect(titulo).toBe('Persona Ejemplo contestó por el campo #11 (15 ha, Sáenz Peña)')
    expect(titulo).not.toMatch(/sin caso/i)
    expect(cuerpo).toContain('Teléfono que escribió ahora: 343.5000000')
    expect(cuerpo).toContain('Teléfono del formulario: 364 4000000')
    expect(cuerpo).toContain('https://www.consignatarias.com.ar/campos/campo-15-ha-chaco-11')
  })

  it('una baja se dice como baja', () => {
    expect(avisoDuenioDeCampo({ de: 'a@b.c', asunto: '', texto: 'BAJA', campos: [campo], baja: true }).titulo).toContain('pidió no recibir más correos')
  })

  it('no confunde hectáreas, precios ni fechas con un teléfono', () => {
    expect(telefonoEnTexto('son 1.500 ha a US$ 2.500')).toBeNull()
    expect(telefonoEnTexto('el 22-12-2026 lo vemos')).toBeNull()
    expect(telefonoEnTexto('llamame al +54 9 3773 400000')).toBe('+54 9 3773 400000')
  })

  it('resume el campo con lo que haya', () => {
    expect(resumenCampoPublicado(campo)).toBe('Campo #11: 15 ha en Sáenz Peña, Chaco, venta o arrendamiento, US$ 999/ha y 2,4 kg de novillo/ha por mes (publicado)')
    expect(resumenCampoPublicado({ ...campo, precio_usd_ha: null, precio_kg_ha_mes: null })).toContain('sin precio')
  })
})
