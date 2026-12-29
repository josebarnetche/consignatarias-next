/**
 * Interruptor de los correos con preguntas al lead (decisión de José, 29-12-2026).
 *
 * El agente deja de escribirle al lead para preguntarle algo y sigue con los que ofrecen
 * hacienda. Apagado salvo que `AGENTE_PREGUNTAS` esté en 'on'. Apagado, NO salen las
 * plantillas de `PLANTILLAS_PREGUNTA`: el chequeo va antes de llamar a `mandar()`, el caso
 * (o la oferta, en el seguimiento) conserva su estado y su `proximo_at` pasa a
 * `DIAS_PREGUNTA_FRENADA` días, sin sumar recordatorio, sin dormir, sin pasar a José ni
 * escalar, con una sola nota en la bitácora.
 *
 * No cambian: oferta, recordatorio_oferta, oferta_campo, aviso_ofreciendo, sin_contraparte,
 * lote_chico, presentacion, presentacion_campo, traslado_*, respuesta_contacto, baja,
 * aviso_comision ni el acuse.
 */
export const PREGUNTAS_ACTIVAS = (process.env.AGENTE_PREGUNTAS ?? 'off').toLowerCase() === 'on'

export const PLANTILLAS_PREGUNTA = [
  'pedir_datos',
  'campo_tasacion',
  'campo_arrendamiento',
  'campo_campo',
  'campo_recordatorio',
  'seguimiento',
  'confirmacion',
] as const

export const DIAS_PREGUNTA_FRENADA = 7

/** true si esta plantilla NO tiene que salir porque las preguntas están apagadas. */
export function preguntaFrenada(plantilla: string, activo: boolean = PREGUNTAS_ACTIVAS): boolean {
  return !activo && (PLANTILLAS_PREGUNTA as readonly string[]).includes(plantilla)
}

/** Texto único de la nota de bitácora cuando una pregunta queda frenada. */
export function notaPreguntaFrenada(plantilla: string, hasta: Date): string {
  return `No mandé ${plantilla}: las preguntas al lead están apagadas (AGENTE_PREGUNTAS). Se vuelve a mirar el ${hasta.toISOString().slice(0, 10)}.`
}
