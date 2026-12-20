import { describe, expect, it } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'
import { vieneDelSitio, visitanteConocido } from './visita-robot'

const db = (r: { data: unknown; error: unknown }) =>
  ({ from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => r }) }) }) }) as unknown as SupabaseClient

describe('vieneDelSitio', () => {
  it.each([
    ['www.consignatarias.com.ar', true],
    ['https://www.consignatarias.com.ar/remates/x', true],
    ['consignatarias.com.ar', true],
    ['www.google.com', false],
    ['https://consignatarias.com.ar.evil.test/', false],
    ['', false],
    [null, false],
  ])('%s → %s', (ref, esperado) => expect(vieneDelSitio(ref)).toBe(esperado))
})

describe('visitanteConocido', () => {
  it('sin cid no es conocido', async () => expect(await visitanteConocido(db({ data: null, error: null }), null)).toBe(false))
  it('cid sin fila no es conocido', async () => expect(await visitanteConocido(db({ data: null, error: null }), 'a')).toBe(false))
  it('cid con fila es conocido', async () => expect(await visitanteConocido(db({ data: { cid: 'a' }, error: null }), 'a')).toBe(true))
  it('si la base falla, no descarta a nadie', async () => expect(await visitanteConocido(db({ data: null, error: { message: 'x' } }), 'a')).toBe(true))
})
