import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { DIAS_PREGUNTA_FRENADA, PLANTILLAS_PREGUNTA, PREGUNTAS_ACTIVAS, notaPreguntaFrenada, preguntaFrenada } from './preguntas'
import { trabajarCampos, type LeadCampo } from './campos-agente'
import { pedirConfirmaciones } from './confirmacion'

const ahora = new Date('2026-10-21T15:00:00Z') // 12:00 ART, día hábil
const en7 = new Date(ahora.getTime() + DIAS_PREGUNTA_FRENADA * 86_400_000).toISOString()

const SIGUEN = [
  'oferta',
  'recordatorio_oferta',
  'oferta_campo',
  'aviso_ofreciendo',
  'sin_contraparte',
  'lote_chico',
  'presentacion',
  'presentacion_campo',
  'traslado_contraparte',
  'traslado_productor',
  'respuesta_contacto',
  'baja',
  'aviso_comision',
]

describe('interruptor AGENTE_PREGUNTAS', () => {
  it('apagado salvo que esté en on (en las pruebas no está)', () => {
    expect(PREGUNTAS_ACTIVAS).toBe(false)
  })
  it('son exactamente las 7 plantillas pedidas', () => {
    expect([...PLANTILLAS_PREGUNTA].sort()).toEqual(
      ['campo_arrendamiento', 'campo_campo', 'campo_recordatorio', 'campo_tasacion', 'confirmacion', 'pedir_datos', 'seguimiento'].sort(),
    )
  })
  for (const p of PLANTILLAS_PREGUNTA) {
    it(`${p}: apagado no sale, prendido sí`, () => {
      expect(preguntaFrenada(p, false)).toBe(true)
      expect(preguntaFrenada(p, true)).toBe(false)
    })
  }
  for (const p of SIGUEN) {
    it(`${p}: sale igual con las preguntas apagadas`, () => {
      expect(preguntaFrenada(p, false)).toBe(false)
    })
  }
  it('la nota dice qué no salió y cuándo se vuelve a mirar', () => {
    expect(notaPreguntaFrenada('pedir_datos', new Date(en7))).toBe(
      'No mandé pedir_datos: las preguntas al lead están apagadas (AGENTE_PREGUNTAS). Se vuelve a mirar el 2026-10-28.',
    )
  })
})

/** Base falsa: lo justo para las consultas de trabajarCampos. */
function dbFalsa(tablas: { producer_leads: unknown[]; agente_casos: unknown[] }) {
  const insertados: Record<string, unknown>[] = []
  const updates: Record<string, unknown>[] = []
  const q = (rows: unknown[]) => {
    const b: Record<string, unknown> = {}
    const self = () => b
    for (const m of ['select', 'in', 'eq', 'order', 'lte', 'limit']) b[m] = self
    b.then = (r: (v: { data: unknown[] }) => unknown) => r({ data: rows })
    b.maybeSingle = async () => ({ data: rows[0] ?? null })
    return b
  }
  return {
    insertados,
    updates,
    db: {
      from: (t: 'producer_leads' | 'agente_casos') => ({
        ...q(tablas[t]),
        insert: async (row: Record<string, unknown>) => { insertados.push(row); return { error: null } },
        update: (row: Record<string, unknown>) => { updates.push(row); return { eq: async () => ({ error: null }) } },
      }),
    },
  }
}

const lead = (o: Partial<LeadCampo>): LeadCampo => ({
  id: 10, intent: 'arrendar_busco', name: 'Juan', email: 'm@x.com', province: 'Buenos Aires', zona: null, hectareas: 100, category: null, ...o,
})

function ctx(db: unknown) {
  const enviados: string[] = []
  const notas: string[] = []
  const avisos: string[] = []
  return {
    enviados,
    notas,
    avisos,
    c: {
      db: db as never,
      ahora,
      dryRun: false,
      mandar: async (o: { plantilla: string }) => { enviados.push(o.plantilla); return 'id' },
      bitacora: async (_id: number, body: string) => { notas.push(body) },
      avisar: async (t: string) => { avisos.push(t) },
      nota: () => {},
      preguntas: false,
    },
  }
}

describe('campos con las preguntas apagadas', () => {
  const casos: Array<[string, Partial<LeadCampo>]> = [
    ['campo_arrendamiento', { intent: 'arrendar_busco', category: null }],
    ['campo_tasacion', { intent: 'tasar', hectareas: null }],
    ['campo_campo', { intent: 'vender_campo', hectareas: null }],
  ]
  for (const [plantilla, o] of casos) {
    it(`${plantilla}: toma el caso sin mandar, a 7 días, sin pasar a José y con una sola nota`, async () => {
      const { db, insertados } = dbFalsa({ producer_leads: [lead({ id: 5, ...o })], agente_casos: [] })
      const { c, enviados, notas, avisos } = ctx(db)
      await trabajarCampos(c, true)
      expect(enviados).toEqual([])
      expect(avisos).toEqual([])
      expect(insertados).toHaveLength(1)
      expect(insertados[0]).toMatchObject({ estado: 'pidiendo_datos', proximo_at: en7 })
      expect(notas).toEqual([notaPreguntaFrenada(plantilla, new Date(en7))])
    })
  }
  it('campo_recordatorio: no sale, no suma recordatorio, no duerme ni escala, pasa a 7 días', async () => {
    const caso = { lead_id: 82, estado: 'pidiendo_datos', recordatorios: 1, proximo_at: '2026-10-20T00:00:00Z', datos: { tipo: 'arrendamiento', hectareas: 100 } }
    const { db, updates } = dbFalsa({ producer_leads: [lead({ id: 82, intent: 'arrendar_ofrezco' })], agente_casos: [caso] })
    const { c, enviados, notas, avisos } = ctx(db)
    await trabajarCampos(c, true)
    expect(enviados).toEqual([])
    expect(avisos).toEqual([])
    expect(updates).toEqual([{ proximo_at: en7, actualizado_at: ahora.toISOString() }])
    expect(notas).toEqual([notaPreguntaFrenada('campo_recordatorio', new Date(en7))])
  })
})

describe('confirmacion con las preguntas apagadas', () => {
  it('no consulta la base ni manda nada, aunque el doble opt-in esté prendido', async () => {
    const db = new Proxy({}, { get: () => { throw new Error('no debería consultar') } })
    const enviados: string[] = []
    const notas: string[] = []
    await pedirConfirmaciones(
      { db: db as never, ahora, dryRun: false, bajas: new Set(), mandar: async (o) => { enviados.push(o.plantilla); return 'id' }, bitacora: async () => null, nota: (n) => notas.push(n), preguntas: false },
      true,
    )
    expect(enviados).toEqual([])
    expect(notas).toHaveLength(1)
  })
})

describe('motor: pedir_datos y seguimiento se frenan antes de mandar()', () => {
  const src = readFileSync(new URL('./motor.ts', import.meta.url), 'utf8').replace(/\r\n/g, '\n')
  for (const p of ['pedir_datos', 'seguimiento'] as const) {
    it(`${p}: el chequeo va antes del envío, corre proximo_at 7 días y deja una nota`, () => {
      const chequeo = src.indexOf(`if (preguntaFrenada('${p}')) {`)
      const envio = src.indexOf(`plantilla: '${p}' })`)
      expect(chequeo).toBeGreaterThan(0)
      expect(envio).toBeGreaterThan(chequeo)
      const bloque = src.slice(chequeo, src.indexOf('continue', chequeo))
      expect(bloque).toContain('enDias(ahora, DIAS_PREGUNTA_FRENADA)')
      expect(bloque).toContain(p === 'pedir_datos' ? 'guardarCaso(lead.id, { proximo_at: hasta.toISOString() })' : 'guardarOferta(o.id, { proximo_at: hasta.toISOString() })')
      expect(bloque).toContain(`notaPreguntaFrenada('${p}', hasta)`)
      expect(bloque).not.toMatch(/recordatorios|dormido|escalar|pasarAJose|estado:/)
      // Hay un solo envío de esta plantilla en el motor: no queda otro camino sin el chequeo.
      expect(src.split(`plantilla: '${p}'`).length - 1).toBe(1)
    })
  }
})
