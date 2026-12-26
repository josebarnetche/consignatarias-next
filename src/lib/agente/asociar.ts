/**
 * ¿De quién es este correo? Lo que el motor no podía contestar (22-12-2026).
 *
 * Dos fallas medidas en la base:
 *  1. El hilo nunca coincidía: de 15 respuestas con In-Reply-To, 0 se asociaron por
 *     hilo. El proveedor reemplaza nuestro Message-ID por uno propio
 *     (…@sa-east-1.amazonses.com), así que el que guardamos no es el que ve quien
 *     responde. El real llega por el webhook y queda en `email_events`.
 *  2. Los dueños de campos publicados (`campos.contacto_email`) no estaban entre los
 *     lugares donde se busca al remitente: contestaban "sigue disponible" y a José le
 *     llegaba "Correo sin caso", sin decir de qué campo se trataba.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { leerReferencia } from './reglas'

export interface CampoDuenio {
  id: number
  slug: string | null
  operacion: string | null
  hectareas: number | null
  partido: string | null
  provincia: string | null
  status: string | null
  precio_usd_ha: number | null
  precio_kg_ha_mes: number | null
  contacto_nombre: string | null
  contacto_telefono: string | null
}

export interface Hilo {
  leadId: number
  ofertaId: number | null
  plantilla: string | null
}

const COLS_CAMPO = 'id,slug,operacion,hectareas,partido,provincia,status,precio_usd_ha,precio_kg_ha_mes,contacto_nombre,contacto_telefono'

/** Asunto del aviso de publicación: la respuesta es sobre el campo aunque la persona tenga otro caso. */
export function hablaDelCampoPublicado(asunto: string): boolean {
  return /tu campo ya est[aá] publicado/i.test(asunto)
}

/** El hilo por el Message-ID real, el que puso el proveedor y guardó el webhook. */
export async function hiloPorMessageId(db: SupabaseClient, ids: string[]): Promise<Hilo | null> {
  for (const id of ids) {
    const { data: ev } = await db.from('email_events').select('subject,recipient').eq('raw->data->>message_id', id).limit(1)
    const e = ev?.[0] as { subject: string | null; recipient: string | null } | undefined
    if (!e?.subject) continue
    const { data: ms } = await db
      .from('agente_mensajes')
      .select('lead_id,oferta_id,clasificacion')
      .eq('dir', 'out')
      .eq('asunto', e.subject)
      .ilike('para', `%${e.recipient ?? ''}%`)
      .not('lead_id', 'is', null)
      .order('creado_at', { ascending: false })
      .limit(1)
    const m = ms?.[0] as { lead_id: number; oferta_id: number | null; clasificacion: { plantilla?: string } | null } | undefined
    if (m) return { leadId: m.lead_id, ofertaId: m.oferta_id, plantilla: m.clasificacion?.plantilla ?? null }
    const ref = leerReferencia(e.subject)
    if (ref) return { ...ref, plantilla: null }
  }
  return null
}

/** Los campos cargados por quien escribe, el más nuevo primero. */
export async function camposDe(db: SupabaseClient, email: string): Promise<CampoDuenio[]> {
  if (!email) return []
  const { data, error } = await db.from('campos').select(COLS_CAMPO).eq('contacto_email', email.toLowerCase()).order('id', { ascending: false }).limit(5)
  if (error) throw new Error(`no pude buscar los campos de quien escribe: ${error.message}`)
  return (data ?? []) as CampoDuenio[]
}

/** Teléfono que la persona escribió en el mensaje: en el correo de Néstor venía ahí, y no era el del formulario. */
export function telefonoEnTexto(texto: string): string | null {
  for (const m of texto.matchAll(/\+?\d[\d\s().-]{6,18}\d/g)) {
    const dig = m[0].replace(/\D/g, '')
    if (dig.length >= 10 && dig.length <= 13) return m[0].trim()
  }
  return null
}

/** Una línea por campo, en castellano. */
export function resumenCampoPublicado(c: CampoDuenio): string {
  const op = c.operacion === 'ambos' ? 'venta o arrendamiento' : c.operacion ?? 'operación sin dato'
  const precios = [
    c.precio_usd_ha != null ? `US$ ${Number(c.precio_usd_ha).toLocaleString('es-AR')}/ha` : null,
    c.precio_kg_ha_mes != null ? `${Number(c.precio_kg_ha_mes).toLocaleString('es-AR')} kg de novillo/ha por mes` : null,
  ].filter(Boolean)
  const lugar = [c.partido, c.provincia].filter(Boolean).join(', ')
  return `Campo #${c.id}: ${Number(c.hectareas ?? 0).toLocaleString('es-AR')} ha en ${lugar || 'zona sin dato'}, ${op}, ${precios.join(' y ') || 'sin precio'} (${c.status ?? 'sin estado'})`
}

/** El aviso a José: quién es, qué campo, a qué teléfono, qué escribió. */
export function avisoDuenioDeCampo(o: { de: string; asunto: string; texto: string; campos: CampoDuenio[]; baja?: boolean }): { titulo: string; cuerpo: string } {
  const c = o.campos[0]
  const quien = c.contacto_nombre?.trim() || o.de
  const escrito = telefonoEnTexto(o.texto)
  return {
    titulo: `${quien} ${o.baja ? 'pidió no recibir más correos' : 'contestó'} por el campo #${c.id} (${Number(c.hectareas ?? 0).toLocaleString('es-AR')} ha, ${c.partido ?? c.provincia ?? 'zona sin dato'})`,
    cuerpo: [
      ...o.campos.map(resumenCampoPublicado),
      c.slug ? `https://www.consignatarias.com.ar/campos/${c.slug}` : null,
      escrito ? `Teléfono que escribió ahora: ${escrito}` : null,
      c.contacto_telefono ? `Teléfono del formulario: ${c.contacto_telefono}` : null,
      '',
      `De: ${o.de}`,
      `Asunto: ${o.asunto}`,
      '',
      o.texto,
      '',
      o.baja ? 'Ya quedó en la lista de bajas: el agente no le escribe más. Decidí si el aviso sigue publicado.' : `Si respondés este correo, le llega directo a ${o.de}.`,
    ]
      .filter((l) => l !== null)
      .join('\n'),
  }
}
