/**
 * Las reglas del agente que trabaja los leads de hacienda hasta el cierre.
 *
 * Nació el 19-10-2026, cuando José pidió «que puedas cerrar operaciones por tu
 * cuenta, no puedo supervisarlas»: el digest diario decía qué lead llevaba más
 * días esperando, pero nadie lo trabajaba. Este archivo es puro (sin red ni base)
 * para que cada límite tenga su test.
 *
 * LO QUE JOSÉ DEFINIÓ (19-10-2026):
 *  · Comisión: 1% del bruto de la operación concretada, a cargo de quien recibe
 *    el contacto (el comprador, o la firma que toma la hacienda o al comprador).
 *    El contacto del productor se entrega recién cuando la contraparte ACEPTA
 *    por escrito. Ese texto queda guardado como constancia.
 *  · El agente hace todo menos acordar precio y firmar: pregunta datos, busca
 *    contraparte, ofrece, presenta y hace seguimiento hasta el cierre. No somos
 *    consignatarios con matrícula RUCA: si negociáramos el precio estaríamos
 *    intermediando sin registro.
 *  · Contrapartes: leads que compran, frigoríficos de la base relevada y firmas PRO.
 *
 * A José se le escribe solo en dos casos: una operación cerrada (hay que facturar
 * la comisión) o algo que el agente no debe resolver solo (ver `debeEscalar`).
 */

export const COMISION_PCT = 1

/** Lo mínimo para poder ofrecer una hacienda: sin esto nadie contesta. */
export const DATOS_MINIMOS = ['cabezas', 'categoria', 'zona'] as const

/** Contrapartes nuevas por tanda. Pocas: es goteo, no un envío masivo. */
export const OFERTAS_POR_TANDA = 3
/** Cuántas contrapartes de reemplazo se prueban en una tanda cuando una oferta no sale. */
export const MAX_REEMPLAZOS_TANDA = 5
/** Tandas antes de decirle al productor que no apareció comprador. */
export const MAX_TANDAS = 3
/** Días que se espera a una contraparte antes de pasar a la siguiente tanda. */
export const DIAS_ESPERA_CONTRAPARTE = 4
/** Recordatorios al productor que no completó los datos antes de dormir el caso. */
export const MAX_RECORDATORIOS = 2
/**
 * Recordatorios a una contraparte que no contestó, en días desde la oferta: el correo
 * inicial (día 0) y UN solo recordatorio el día 7.
 *
 * Hasta v1.260.1 era [0, 3, 7, 14] (1 inicial + 3 seguimientos). Medido el 13-11-2026:
 * de 171 correos salientes, 77 fueron `recordatorio_oferta` y no trajeron ninguna
 * respuesta positiva; el único ACEPTO llegó a la hora del primer correo, y las dos
 * respuestas a recordatorios fueron negativas (una, "no insistir", terminó en baja).
 * Para volver atrás alcanza con restaurar este arreglo: el motor y `tocaRecordatorio`
 * leen solo de acá.
 */
export const CADENCIA_CONTRAPARTE_DIAS = [0, 7] as const
/**
 * Una oferta sin respuesta se da por perdida a los 17 días. Se dejó igual al pasar a un
 * solo recordatorio: marcarla perdida antes no ahorra correos y cambiaría otra cosa.
 */
export const DIAS_OFERTA_VIVA = 17
/** El recordatorio (compatibilidad con lo que lo importe). */
export const RECORDATORIO_CONTRAPARTE_DIAS = CADENCIA_CONTRAPARTE_DIAS[1]

/** ¿Toca otro recordatorio a esta oferta? `seguimientos` = recordatorios ya enviados. */
export function tocaRecordatorio(seguimientos: number, diasDesdeOferta: number): boolean {
  const proximo = CADENCIA_CONTRAPARTE_DIAS[seguimientos + 1]
  return proximo !== undefined && diasDesdeOferta >= proximo
}
/**
 * ¿Toca el recordatorio genérico a ESTA oferta? Lo mismo que `tocaRecordatorio`, más
 * una pausa: si la contraparte ya contestó algo en el hilo (`respondida_at`), el
 * "les reenvío la consulta" no tiene sentido (caso #50, oferta 90, 18-11-2026: la
 * firma pidió un teléfono y el próximo correo iba a ser el recordatorio genérico).
 * La oferta sigue viva: un ACEPTO posterior presenta igual y vence a los 17 días.
 */
export function tocaRecordatorioOferta(o: { seguimientos: number; enviada_at: string; respondida_at?: string | null }, ahora: Date): boolean {
  if (o.respondida_at) return false
  return tocaRecordatorio(o.seguimientos, (ahora.getTime() - new Date(o.enviada_at).getTime()) / 86_400_000)
}
/** Seguimiento de una presentación: días después de presentar en que se pregunta. */
export const SEGUIMIENTO_DIAS = [4, 10, 21, 35] as const
/** Tope de correos a contactos NUEVOS (contrapartes que no escribieron) por día. */
export const MAX_CONTACTOS_NUEVOS_DIA = 20

export type Lado = 'vende' | 'compra'
export type EstadoCaso =
  | 'nuevo'
  | 'pidiendo_datos'
  | 'ofreciendo'
  | 'presentado'
  | 'cerrado'
  | 'sin_contraparte'
  | 'dormido'
  | 'retirado'
  | 'descartado'
  | 'escalado'

export type EstadoOferta = 'enviada' | 'acepto' | 'rechazo' | 'sin_respuesta' | 'presentada' | 'cerrada' | 'caida'
export type TipoContraparte = 'frigorifico' | 'firma' | 'lead'

export interface DatosHacienda {
  cabezas?: number | null
  categoria?: string | null
  zona?: string | null
  provincia?: string | null
  peso_kg?: number | null
  disponible?: string | null
  precio_pedido_kg?: number | null
}

/** Qué dato falta para poder ofrecer. Vacío = se puede ofrecer. */
export function faltantes(d: DatosHacienda): string[] {
  const f: string[] = []
  if (!d.cabezas || d.cabezas <= 0) f.push('cabezas')
  if (!d.categoria?.trim()) f.push('categoria')
  if (!d.zona?.trim() && !d.provincia?.trim()) f.push('zona')
  return f
}

/** Une lo que ya se sabía con lo que contestó: lo nuevo pisa solo si trae valor. */
export function unirDatos(previos: DatosHacienda, nuevos: DatosHacienda): DatosHacienda {
  const r: DatosHacienda = { ...previos }
  for (const [k, v] of Object.entries(nuevos) as [keyof DatosHacienda, unknown][]) {
    if (v === null || v === undefined || v === '') continue
    ;(r as Record<string, unknown>)[k] = v
  }
  return r
}

/**
 * La categoría manda a quién se le ofrece. Un frigorífico compra hacienda
 * terminada para faena; la invernada (terneros, novillitos livianos) la compra
 * un invernador o la mueve una consignataria, no una planta.
 */
export function vaAFaena(categoria: string | null | undefined): boolean {
  const c = (categoria ?? '').toLowerCase()
  if (/terner|invernada|destete|cria|cría|reproduct|toro/.test(c)) return false
  return /novill|vaca|vaquillona|gordo|conserva|manufactura/.test(c)
}

/** Comisión en pesos sobre el bruto, redondeada. */
export function comisionArs(brutoArs: number): number {
  return Math.round((brutoArs * COMISION_PCT) / 100)
}

/** Bruto de un cierre: lo que digan, o cabezas × kg × precio si dieron las partes. */
export function brutoDeCierre(c: { bruto_ars?: number | null; cabezas?: number | null; peso_kg?: number | null; precio_kg?: number | null }): number | null {
  if (c.bruto_ars && c.bruto_ars > 0) return Math.round(c.bruto_ars)
  if (c.cabezas && c.peso_kg && c.precio_kg) return Math.round(c.cabezas * c.peso_kg * c.precio_kg)
  return null
}

export interface Intencion {
  tipo:
    | 'acepta'
    | 'rechaza'
    | 'pregunta'
    | 'datos'
    | 'cerrada'
    | 'caida'
    | 'avanzando'
    | 'retira'
    | 'baja'
    | 'automatica'
    | 'otro'
  /** El modelo marca lo que no corresponde resolver solo. */
  escalar?: boolean
  motivo?: string
}

/**
 * Lo que el agente NO resuelve solo. Escalar es caro (José no puede mirar), así
 * que la lista es corta y concreta:
 *  · el modelo dudó o marcó algo raro (enojo, reclamo, tema legal);
 *  · alguien pide negociar precio o condiciones de la comisión;
 *  · un "otro" que no es un mensaje automático.
 */
export function debeEscalar(i: Intencion, texto: string, asunto = ''): boolean {
  if (i.escalar) return true
  if (i.tipo === 'otro') return true
  const t = texto.toLowerCase()
  if (/abogad|denuncia|carta documento|estafa|fraude|demanda judicial/.test(t)) return true
  if (i.tipo === 'pregunta' && /(comisi[oó]n|el 1 ?%|uno por ciento)/.test(t)) return true
  // El aviso puede venir solo en el asunto («Nuevo CBU», cuerpo «ver adjunto»).
  if (avisaCambioDeFirma(`${asunto}\n${texto}`)) return true
  return false
}

/**
 * Aviso de que la firma cambió de razón social, CUIT, correos, domicilio o cuenta
 * bancaria. Parece un envío masivo y el modelo lo leía como «automatica» sin escalar,
 * pero es un dato que hay que pasar al directorio (y un cambio de cuenta bancaria es
 * además el patrón típico de fraude). Caso real: 04-12-2026, Haciendas Villaguay SRL →
 * Urioste Canessa SRL con correos nuevos; quedó en la base y nadie lo vio.
 */
export function avisaCambioDeFirma(texto: string): boolean {
  const t = texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ')
  return [
    /\b(cambi\w*|modific\w*|nueva|actualiz\w*)\b.{0,30}\brazon social\b/,
    /\brazon social\b.{0,40}\b(cambi\w*|modific\w*|nueva|ahora es|pasa a ser|paso a ser)\b/,
    /\bnuev[oa]s? (vias de comunicacion|direcciones de (correo|mail)|direccion de (correo|mail)|correos?( electronicos?)?|mails?|casillas?|cuit|domicilio|cbu|alias|cuenta bancaria|datos bancarios)\b/,
    /\bcambio de (domicilio|cuit|correo|mail|cbu|alias|cuenta bancaria|datos bancarios)\b/,
  ].some((re) => re.test(t))
}

/**
 * ¿La contraparte pide el contacto del productor/comprador (teléfono, WhatsApp, mail,
 * "pasame el contacto", "con quién hablo")? Eso no se traslada al lead: el contacto se
 * entrega solo después de un ACEPTO escrito, así que se le contesta a la firma (caso
 * #50, oferta 90, 18-11-2026: "¿Pueden pasar un número de teléfono de contacto?" llegó
 * al comprador como si fuera una pregunta sobre la hacienda).
 * Sin tildes y en minúsculas; "número de cabezas/tropa/RENSPA" no es un pedido de contacto.
 */
const MEDIO_CONTACTO = String.raw`(telefono|tel\b|celular|cel\b|movil|numero(?! de (cabezas|animales|tropa|renspa|lote|guia|dt|kilos|kg|hacienda|categoria|terneros|novillos|vacas|vaquillonas))|whats ?app|whatsapp|wsp|wpp|watsap|mail|e-?mail|correo|(?<!en )contacto|datos de contacto|datos del (productor|vendedor|comprador|due(n|ñ)o))`
const PIDE_CONTACTO: RegExp[] = [
  // "pasame / pásenme / pueden pasar / me mandan / necesito / quisiera ... el teléfono"
  // Verbos de pedido, no de primera persona que da ("les paso", "les mando un mail").
  new RegExp(
    String.raw`\b(pas(a|an|as|e|en|ame|anos|enme|ennos|ar|arme|arnos|arian|aria|aran|en)|mand(a|an|as|e|en|ame|anos|enme|ennos|ar|arme|arnos|arian|aria)|envi(a|an|as|e|en|ame|anos|enme|ennos|ar|arme|arnos|arian|aria)|dar(me|nos)?|den(me|nos)?|dame|danos|deme|facilit\w*|compart(e|an|ir|irme|irnos|irian|en)|necesit\w*|quisier\w*|quier\w*|tenes|tendr\w*|tenga\w*|tienen|tiene|podr\w*|pued\w*|indiqu\w*|indica(me|nos|r)|consegu\w*)\b.{0,60}?\b${MEDIO_CONTACTO}`,
  ),
  // "¿cuál es el teléfono del productor?" / "su whatsapp?"
  new RegExp(String.raw`\b(cual es|cuales son|me das|su|el|un)\s+${MEDIO_CONTACTO}\b.{0,40}\b(productor|vendedor|comprador|due(n|ñ)o|interesado|cliente)`),
  /\bcon quien (hablo|hablamos|me comunico|nos comunicamos|me contacto|nos contactamos|puedo hablar|podemos hablar|trato|tratamos|tengo que hablar|tenemos que hablar)\b/,
  /\bquien es (el|la) (productor|productora|vendedor|vendedora|comprador|compradora|due(n|ñ)o|due(n|ñ)a|cliente)\b/,
  /\b(comunicarme|comunicarnos|contactarme|contactarnos|hablar|llamar(lo|la|le)?) (directamente )?con (el|la) (productor|vendedor|comprador|due(n|ñ)o|cliente|interesado)\b/,
]
export function pidePasarContacto(texto: string): boolean {
  const t = texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
  return PIDE_CONTACTO.some((re) => re.test(t))
}

/**
 * ¿Al pedido de contacto de la contraparte se le contesta directo (sin trasladarlo al
 * lead ni escalarlo)? Solo si no hay nada que José deba ver: mismas reglas que
 * `debeEscalar` salvo el "otro" genérico (un pedido de teléfono que el modelo no supo
 * rotular igual tiene una sola respuesta posible: ACEPTO primero).
 */
export function respondeContactoDirecto(i: Intencion, texto: string): boolean {
  if (i.tipo !== 'pregunta' && i.tipo !== 'otro') return false
  if (!pidePasarContacto(texto)) return false
  return !debeEscalar({ ...i, tipo: 'pregunta' }, texto)
}

/**
 * ¿El pedido de contacto viene con una pregunta sobre la hacienda? Entonces la firma
 * recibe la respuesta del ACEPTO y José ve el correo para que la pregunta no se pierda
 * (no se traslada al lead: el texto trae el pedido de contacto).
 */
export function traePreguntaDeHacienda(texto: string): boolean {
  const t = texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  return /\b(peso|kilos|kg|sanidad|vacun\w*|aftosa|brucelosis|raza|pelaje|edad|denticion|plazo|entrega|flete|precio|pretend\w*|condicion corporal|destete|preñ\w*|pren\w*|categoria|cabezas|renspa|dt-?e)\b/.test(t)
}

/** ¿Dice ACEPTO? Respaldo determinista por si el modelo no está. */
export function pareceAceptacion(texto: string): boolean {
  const primera = texto.trim().split(/\n/)[0]?.toLowerCase() ?? ''
  return /^\s*(acepto|aceptamos|ok,? acepto|s[ií],? acepto|de acuerdo,? acepto)\b/.test(primera)
}

/**
 * Un ACEPTO que trae condiciones no es un ACEPTO (30-10-2026). El agente no pacta
 * precios ni comisiones: si junto al ACEPTO viene un porcentaje, una comisión, una
 * exclusividad, un monto o un "siempre que", no presenta a nadie y lo ve José.
 * Mira todo el texto (sin la cita), no solo la primera línea: la condición suele
 * venir abajo. Ante la duda escala: un falso positivo le cuesta a José leer un
 * correo; un falso negativo entrega el contacto con un compromiso que nadie aceptó.
 * Devuelve qué encontró, o null si es un ACEPTO limpio.
 */
const CONDICIONES: [RegExp, string][] = [
  [/%|\bpor ?ciento\b/, 'un porcentaje'],
  [/\bcomision|\bhonorario|\bcobra(mos|r|riamos|ria)\b|\bnos corresponde/, 'una comisión u honorario'],
  [/\bexclusiv/, 'exclusividad'],
  [/\$|\busd\b|\bdolar|\bpesos\b|\b\d[\d.,]*\s*(mil|millon(es)?|palos|k)\b|\bmillon(es)?\b/, 'un monto'],
  [/\bsiempre (que|y cuando)\b|\b(con la|a) condicion\b|\bcondicionad|\bnuestras condiciones\b|\bsujeto a\b|\bsolo si\b|\ben la medida (en )?que\b|\ba cambio de\b|\bprevio (pago|acuerdo)\b/, 'una condición'],
]

export function aceptacionConCondiciones(texto: string): string | null {
  const t = texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
  const hallados = CONDICIONES.filter(([re]) => re.test(t)).map(([, que]) => que)
  return hallados.length ? hallados.join(', ') : null
}

/** ¿Pide la baja? Respaldo determinista: siempre se respeta, con o sin modelo. */
export function pareceBaja(texto: string): boolean {
  const t = texto
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .slice(0, 300)
    // "Por favor NO insistir" (06-11-2026): el pedido viene después de la cortesía.
    .replace(/^(por favor|porfavor|x favor|le pido|les pido|les pedimos)[,.:]?\s+/, '')
  return /^(baja|no me escriban|no (me |nos )?escriban mas|no nos interesa,? no escriban|no (in|i)sist|no (nos |me )?(vuelvan a )?(escribir|contactar|molestar)|no nos molesten|desuscrib|unsubscribe|remove me)/.test(t)
}

/** Respuesta automática de vacaciones, fuera de oficina, etc. No es una respuesta. */
export function esAutomatica(asunto: string, texto: string, headers: Record<string, string | undefined> = {}): boolean {
  const auto = (headers['auto-submitted'] ?? '').toLowerCase()
  if (auto && auto !== 'no') return true
  if (headers['x-autoreply'] || headers['x-autorespond']) return true
  const s = `${asunto}\n${texto.slice(0, 300)}`.toLowerCase()
  return /(respuesta autom[aá]tica|fuera de (la )?oficina|out of office|automatic reply|auto(-| )?reply|vacaciones hasta|delivery status notification|undeliverable|no se pudo entregar|mail delivery failed)/.test(s)
}

/** Remitentes de sistemas (bienvenidas, notificaciones, rebotes): no son personas, no se escalan. */
export function esRemitenteSistema(de: string): boolean {
  const [local = '', dominio = ''] = de.toLowerCase().split('@')
  if (/^(no-?reply|do-?not-?reply|mailer-daemon|postmaster|notifications?|notificaciones|news(letter)?|marketing|bounce[s]?)([.+_-].*)?$/.test(local)) return true
  return /(^|\.)(hostinger\.com|email\.hostinger\.com|resend\.(com|dev)|amazonses\.com|google\.com|vercel\.com|github\.com)$/.test(dominio)
}

/** Lo que el productor escribió encima, sin la cita del correo anterior. */
export function sinCita(texto: string): string {
  const lineas = texto.replace(/\r\n/g, '\n').split('\n')
  const out: string[] = []
  for (const l of lineas) {
    if (/^\s*>/.test(l)) break
    if (/^\s*(El|On) .{4,120}(escribió|wrote):?\s*$/i.test(l)) break
    if (/^-{2,}\s*(Mensaje original|Original Message)/i.test(l)) break
    if (/^\s*(De|From):\s.+/i.test(l) && out.length > 0) break
    out.push(l)
  }
  return out.join('\n').trim()
}

/**
 * Un borrador que sale a una contraparte no puede llevar datos del productor
 * antes de la aceptación. Es la regla que más plata cuesta romper: el contacto
 * es lo único que vendemos. Devuelve el motivo del bloqueo, o null si pasa.
 */
export function filtraContacto(texto: string, productor: { email?: string | null; phone?: string | null; name?: string | null }): string | null {
  const t = texto.toLowerCase()
  if (productor.email && t.includes(productor.email.toLowerCase())) return 'lleva el mail del productor'
  const dig = (productor.phone ?? '').replace(/\D/g, '')
  if (dig.length >= 6 && texto.replace(/\D/g, '').includes(dig.slice(-6))) return 'lleva el teléfono del productor'
  const nombre = (productor.name ?? '').trim()
  if (nombre.length >= 4) {
    const apellido = nombre.split(/\s+/).filter((p) => p.length >= 4).pop()
    if (apellido && new RegExp(`\\b${apellido.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(texto)) return 'lleva el nombre del productor'
  }
  return null
}

/** Un borrador nunca compromete precio: no promete, no ofrece, no acepta montos. */
export function comprometePrecio(texto: string): boolean {
  const t = texto.toLowerCase()
  return /(te (lo )?(pagamos|ofrecemos|vendemos)|aceptamos (el|tu) precio|cerramos (en|a) \$|precio (final|acordado|cerrado))/.test(t)
}

/** Horario de envío de contactos nuevos: días hábiles de 8 a 19 en Argentina. */
export function horarioHabil(ahora: Date): boolean {
  const ar = new Date(ahora.getTime() - 3 * 3_600_000)
  const dia = ar.getUTCDay()
  const hora = ar.getUTCHours()
  return dia >= 1 && dia <= 5 && hora >= 8 && hora < 19
}

/** Respuestas a quien escribió: todos los días de 7 a 22. Nadie quiere un mail a las 3. */
export function horarioRespuesta(ahora: Date): boolean {
  const hora = new Date(ahora.getTime() - 3 * 3_600_000).getUTCHours()
  return hora >= 7 && hora < 22
}

export const DIA_MS = 86_400_000
export const enDias = (desde: Date, dias: number) => new Date(desde.getTime() + dias * DIA_MS)

/** Referencia que va en el asunto: así se reconoce el hilo aunque el cliente de correo pierda los encabezados. */
export function referencia(leadId: number, ofertaId?: number | null): string {
  return ofertaId ? `C-${leadId}-${ofertaId}` : `C-${leadId}`
}

export function leerReferencia(asunto: string): { leadId: number; ofertaId: number | null } | null {
  const m = /\bC-(\d{1,7})(?:-(\d{1,9}))?\b/.exec(asunto)
  if (!m) return null
  return { leadId: Number(m[1]), ofertaId: m[2] ? Number(m[2]) : null }
}

/**
 * A quién va la presentación cuando una contraparte acepta: el lead, la casilla de la
 * oferta y, si el ACEPTO llegó desde otra dirección (una persona de la firma desde su
 * correo propio), también esa persona. Antes iba solo a la casilla general y quien
 * había aceptado no recibía el contacto (oferta 90, 18 al 20-11-2026). Sin repetidos.
 */
export function destinatariosPresentacion(leadEmail: string | null | undefined, ofertaEmail: string, remitente: string): string[] {
  const vistos = new Set<string>()
  const lista: string[] = []
  for (const e of [leadEmail, ofertaEmail, remitente]) {
    const k = String(e ?? '').trim().toLowerCase()
    if (k && !vistos.has(k)) {
      vistos.add(k)
      lista.push(k)
    }
  }
  return lista
}

/**
 * Contraparte de cuya ficha vino la consulta, según `producer_leads.source`
 * («frigorifico:30708327162» → el CUIT de la planta). El caso 65 nació en la ficha de
 * una planta habilitada y con correo, y nunca se le ofreció (29-12-2026).
 */
export function refDeOrigen(source: string | null | undefined): string | null {
  const m = String(source ?? '').match(/^frigorifico:(\d{11})$/)
  return m ? m[1] : null
}
