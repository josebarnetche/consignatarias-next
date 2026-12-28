/**
 * Capa Sanidad / SENASA — reglas del régimen sanitario ganadero argentino,
 * codificadas desde resoluciones SENASA PÚBLICAS, cada una con su cita.
 *
 * REGLA DE ORO (contenido regulatorio): todo dato acá lleva su `fuente`
 * (Nº de resolución + URL oficial). Para fechas/reglas que dependen del Plan
 * Local del Ente Sanitario o de anexos geográficos, representamos la VENTANA y
 * remitimos a la resolución — nunca afirmamos un día exacto que no podemos citar.
 * Ver [[consignatarias-datos-reales-rule]].
 *
 * Fuente maestra de normativa: Digesto Normativo SENASA (https://digesto.senasa.gob.ar).
 * NO cubre emisión de DT-e / SIGSA / padrón RENSPA (detrás de clave fiscal ARCA).
 */

export const SANIDAD_DISCLAIMER =
  'Cada regla está codificada desde su resolución SENASA y citada. Los días exactos de vacunación los fija el Plan Local de tu Ente Sanitario ' +
  'y los límites de las zonas y barreras están en los anexos de cada resolución: confirmá la vigencia con tu ente antes de operar.'

export interface Fuente {
  norma: string // ej. "Res. SENASA 711/2025"
  titulo: string
  url: string
}

export const FUENTES: Record<string, Fuente> = {
  ley_24305: { norma: 'Ley 24.305', titulo: 'Sanidad Animal', url: 'https://www.argentina.gob.ar/normativa/nacional/ley-24305-701/texto' },
  aftosa_plan: { norma: 'Res. SENASA 5/2001', titulo: 'Plan Nacional de Erradicación de la Fiebre Aftosa', url: 'https://www.argentina.gob.ar/senasa/programas-sanitarios/cadena-animal/bovinos-y-bubalinos/bovinos-y-bubalinos-produccion-primaria/fiebre-aftosa' },
  aftosa_calendario_2026: { norma: 'Res. SENASA 711/2025', titulo: 'Calendario de vacunación antiaftosa 2026', url: 'https://www.argentina.gob.ar/noticias/calendario-de-vacunacion-2026-para-las-campanas-contra-la-fiebre-aftosa' },
  aftosa_calendario_2026_pdf: { norma: 'SENASA, calendario definitivo 2026', titulo: 'Primera y segunda campaña de vacunación antiaftosa 2026, por provincia y plan', url: 'https://www.argentina.gob.ar/sites/default/files/vacunacion_aftosa_2026_-_final_1.pdf' },
  aftosa_2027_anuncio: { norma: 'Agroeventos, diciembre de 2026', titulo: 'Fechas de las campañas 2027, según el jefe de aftosa de SENASA en Cadena 3 (nota periodística, no es el calendario oficial)', url: 'https://www.agroeventos.com.ar/fiebre-aftosa-en-2027-cambia-el-esquema-de-vacunacion-y-los-productores-podran-elegir-quien-inmuniza-sus-rodeos/' },
  aftosa_2027: { norma: 'Res. SENASA 201/2026', titulo: 'Libre elección del veterinario vacunador en las campañas de aftosa y brucelosis (rige desde el 1/1/2027)', url: 'https://www.argentina.gob.ar/normativa/nacional/norma-423874/texto' },
  aftosa_2027_reglamento: { norma: 'Disp. DNSA-SENASA 27/2026', titulo: 'Reglamentación de la Res. 201/2026: elección del VPA, depósitos de frío y plazos (B.O. 15/10/2026)', url: 'https://www.boletinoficial.gob.ar/detalleAviso/primera/348998/20261015' },
  brucelosis_plan: { norma: 'Res. SENASA 67/2019', titulo: 'Plan Nacional de Control y Erradicación de Brucelosis Bovina', url: 'https://www.argentina.gob.ar/normativa/nacional/resoluci%C3%B3n-67-2019-319485/texto' },
  brucelosis_estrategica: { norma: 'Res. SENASA 957/2024', titulo: 'Vacunación estratégica RB51 y DeltaPGM en adultas', url: 'https://www.argentina.gob.ar/noticias/avanza-vacunacion-estrategica-antibrucelica-con-cepas-rb51-y-deltapgm' },
  brucelosis_movimiento: { norma: 'Res. SENASA 421/2025', titulo: 'Requisitos serológicos de brucelosis para movimiento/exposiciones', url: 'https://www.argentina.gob.ar/normativa/nacional/resoluci%C3%B3n-421-2025-413903/texto' },
  tuberculosis_plan: { norma: 'Res. SENASA 128/2012', titulo: 'Plan Nacional de Control y Erradicación de la Tuberculosis Bovina', url: 'https://www.argentina.gob.ar/senasa/programas-sanitarios/cadena-animal/bovinos-y-bubalinos/bovinos-y-bubalinos-producci%C3%B3n-primaria/tuberculosis-bovina' },
  garrapata_plan: { norma: 'Res. SENASA 655/2026', titulo: 'Plan Nacional de Control Integrado y Erradicación de la Garrapata Común del Bovino (B.O. 22/07/2026; abrogó las Res. 382/2017 y 917/2024)', url: 'https://www.boletinoficial.gob.ar/detalleAviso/primera/344770/20260722' },
  transporte: { norma: 'Res. SENASA 723/2025', titulo: 'Verificación de habilitación de medios de transporte de animales', url: 'https://www.argentina.gob.ar/normativa/nacional/resoluci%C3%B3n-723-2025-417744/texto' },
  dte: { norma: 'DT-e (SIGSA)', titulo: 'Documento de Tránsito electrónico', url: 'https://www.argentina.gob.ar/senasa/micrositios/dte' },
  renspa: { norma: 'RENSPA', titulo: 'Registro Nacional Sanitario de Productores Agropecuarios', url: 'https://www.argentina.gob.ar/senasa/micrositios/renspa' },
  renspa_consulta: { norma: 'Consulta pública RENSPA', titulo: 'Búsqueda de Productores Agropecuarios', url: 'https://aps2.senasa.gov.ar/registros/faces/publico/personas/tc_productoresagropecuarios.jsp' },
  renspa_formato: { norma: 'RENSPA — estructura del código', titulo: '17 caracteres, formato 00.000.0.00000.00 (Infoleg / Instructivo MAGyP)', url: 'https://servicios.infoleg.gob.ar/infolegInternet/anexos/65000-69999/69503/norma.htm' },
}

// ── RENSPA: validación/decodificación de estructura ──────────────────────────
// Formato oficial: 17 caracteres, máscara 00.000.0.00000.00
//   PP (provincia) · DDD (departamento/partido) · J (jurisdicción de oficina local)
//   · EEEEE (predio/establecimiento, único en el departamento) · RR (productor en el predio)
export interface RenspaDecode {
  valido: boolean
  normalizado?: string
  provincia?: string
  departamento?: string
  jurisdiccion?: string
  establecimiento?: string
  productor?: string
  error?: string
}

export function decodeRenspa(input: string): RenspaDecode {
  const raw = (input || '').trim()
  const digits = raw.replace(/\D/g, '')
  // 17 caracteres en total, de los cuales 13 son dígitos (los otros 4 son los puntos
  // del formato 00.000.0.00000.00): provincia(2)+departamento(3)+jurisdicción(1)+predio(5)+productor(2).
  if (digits.length !== 13) {
    return { valido: false, error: `El RENSPA tiene 13 dígitos (formato 00.000.0.00000.00, 17 caracteres con los puntos); recibí ${digits.length}.` }
  }
  const normalizado = `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 6)}.${digits.slice(6, 11)}.${digits.slice(11, 13)}`
  return {
    valido: true,
    normalizado,
    provincia: digits.slice(0, 2),
    departamento: digits.slice(2, 5),
    jurisdiccion: digits.slice(5, 6),
    establecimiento: digits.slice(6, 11),
    productor: digits.slice(11, 13),
  }
}

// ── DT-e (Documento de Tránsito electrónico) — ficha de referencia ───────────
export const DTE_INFO = {
  que_es:
    'El DT-e (Documento de Tránsito electrónico) ampara y habilita el tránsito de animales vivos y subproductos en todo el territorio nacional. Reemplaza al DTA en papel. Es el "número de tropa" que identifica cada movimiento de hacienda (por ejemplo, la tropa que llega a un remate o a faena).',
  emision:
    'Se emite en el sistema SIGSA de SENASA. Requiere: RENSPA vigente (origen y destino), clave fiscal ARCA con el servicio habilitado, CBU para el pago de aranceles (SIGAD) y conexión. Si lo gestiona un tercero (consignatario/transportista), necesita autorización del titular del RENSPA. La autogestión es obligatoria cuando interviene un consignatario o un feedlot.',
  requisitos_sanitarios:
    'Al emitir el DT-e, SIGSA valida los requisitos sanitarios del movimiento: RENSPA vigente, vacunación antiaftosa al día según campaña, serología de brucelosis cuando corresponde (Res. 421/2025) y barrera de garrapata si cruza la zona. Ver la tool sanidad_requisitos_movimiento.',
  no_publico:
    'La emisión y consulta del DT-e NO tienen API pública abierta: viven detrás de la clave fiscal ARCA en SIGSA. Esta herramienta explica qué es y qué se necesita; no emite ni consulta el DT-e real.',
  fuentes: ['dte', 'transporte'] as string[],
}

// ── Planes sanitarios (fichas de enfermedad) ────────────────────────────────
export interface PlanSanitario {
  id: 'aftosa' | 'brucelosis' | 'tuberculosis' | 'garrapata'
  enfermedad: string
  agente: string
  especies: string[]
  obligatorio: boolean
  regimen: string
  categorias_afectadas: string
  resumen: string
  zoonosis: boolean
  fuentes: string[] // keys de FUENTES
}

export const PLANES: PlanSanitario[] = [
  {
    id: 'aftosa',
    enfermedad: 'Fiebre aftosa',
    agente: 'Virus de la fiebre aftosa (Aphthovirus)',
    especies: ['bovinos', 'bubalinos'],
    obligatorio: true,
    regimen: 'Vacunación sistemática en la zona libre CON vacunación, según calendario anual. La zona libre SIN vacunación (Patagonia, Valles de Calingasta) no vacuna.',
    categorias_afectadas: '1ra campaña: la totalidad de las categorías bovinas y bubalinas. 2da campaña: solo terneros y terneras (refuerzo).',
    resumen:
      'Plan Nacional de Erradicación (Res. 5/2001). SENASA fija la estrategia; los ~303 Entes Sanitarios ejecutan la vacunación en campo, con Planes Locales aprobados por CONALFA y coordinados con las COPROSA. Desde el 1/1/2027 (Res. 201/2026) el titular del RENSPA puede elegir un veterinario privado acreditado que compre, conserve y aplique la vacuna; si no elige, sigue con su Ente Sanitario. La elección para la 1ra campaña 2027 se informa entre el 15/10 y el 15/12/2026 (Disp. DNSA 27/2026).',
    zoonosis: false,
    fuentes: ['aftosa_plan', 'aftosa_calendario_2026', 'aftosa_2027', 'aftosa_2027_reglamento', 'ley_24305'],
  },
  {
    id: 'brucelosis',
    enfermedad: 'Brucelosis bovina',
    agente: 'Brucella abortus',
    especies: ['bovinos', 'bubalinos'],
    obligatorio: true,
    regimen:
      'Vacunación obligatoria con cepa B19 al 100% de las terneras de 3 a 8 meses, en simultáneo con las campañas antiaftosa, en todo el país salvo la zona libre de brucelosis y tuberculosis (Tierra del Fuego, Antártida e Islas del Atlántico Sur). Res. 957/2024 suma vacunación estratégica voluntaria (RB51 / DeltaPGM) en hembras adultas ≥24 meses en establecimientos con casos. Desde 2027 (Res. 201/2026) la puede aplicar el veterinario acreditado que elija el productor, junto con la antiaftosa.',
    categorias_afectadas: 'Terneras de 3 a 8 meses (B19, obligatoria). Adultas ≥24 meses (RB51/DeltaPGM, estratégica voluntaria).',
    resumen:
      'Plan Nacional de Control y Erradicación (Res. 67/2019). Para movimiento/exposiciones (Res. 421/2025): machos >6 meses y hembras >18 meses requieren 1 diagnóstico serológico negativo dentro de los 60 días corridos previos; exentos los provenientes de Establecimiento Libre de Brucelosis Bovina.',
    zoonosis: true,
    fuentes: ['brucelosis_plan', 'brucelosis_estrategica', 'brucelosis_movimiento', 'aftosa_2027'],
  },
  {
    id: 'tuberculosis',
    enfermedad: 'Tuberculosis bovina',
    agente: 'Mycobacterium bovis',
    especies: ['bovinos', 'bubalinos'],
    obligatorio: true,
    regimen:
      'Control y erradicación basado en diagnóstico (tuberculinización) y saneamiento, con foco en tambos y establecimientos de genética. Ingreso obligatorio al plan de todo establecimiento con lesiones compatibles detectadas en faena.',
    categorias_afectadas: 'Bovinos, con énfasis en rodeos lecheros y de genética.',
    resumen: 'Plan Nacional de Control y Erradicación (Res. 128/2012). Zoonosis: Mycobacterium bovis afecta también a las personas.',
    zoonosis: true,
    fuentes: ['tuberculosis_plan'],
  },
  {
    id: 'garrapata',
    enfermedad: 'Garrapata común del bovino y Tristeza',
    agente: 'Rhipicephalus (Boophilus) microplus; Tristeza = Babesia spp. + Anaplasma spp.',
    especies: ['bovinos'],
    obligatorio: true,
    regimen:
      'Tres estrategias por zona (Res. 655/2026, art. 5 y Anexo II): Resguardo Sanitario (RS), zona naturalmente libre; Erradicación (E), zona con presencia de garrapata; Control poblacional con monitoreo voluntario (C), zona endémica. Los egresos de zona C hacia establecimientos o ferias de zonas E y RS requieren inspección pre-despacho (FIDHA) y tratamiento precaucional obligatorio (art. 16).',
    categorias_afectadas: 'Bovinos, bubalinos y equinos que se mueven entre zonas con distinta estrategia.',
    resumen:
      'Plan Nacional de Control Integrado y Erradicación de la Garrapata Común del Bovino (Ley 12.566; Res. SENASA 655/2026, que abrogó las Res. 382/2017 y 917/2024). La Tristeza bovina (babesiosis + anaplasmosis) es transmitida por la garrapata. Qué provincias y departamentos van en cada estrategia lo fija el Anexo II de la Res. 655/2026: por ejemplo, Corrientes entera está en C y Entre Ríos entera en E.',
    zoonosis: false,
    fuentes: ['garrapata_plan'],
  },
]

// ── Zonas sanitarias de aftosa (a nivel provincia; los límites finos están en resolución) ──
// estado: 'con_vacunacion' | 'sin_vacunacion' | 'mixta'
export interface ZonaAftosaProvincia {
  provincia: string
  estado: 'con_vacunacion' | 'sin_vacunacion' | 'mixta'
  nota?: string
}

export const ZONAS_AFTOSA: ZonaAftosaProvincia[] = [
  // Zona libre SIN vacunación — Patagonia + Valles de Calingasta (Res. programa aftosa)
  { provincia: 'Tierra del Fuego', estado: 'sin_vacunacion' },
  { provincia: 'Santa Cruz', estado: 'sin_vacunacion' },
  { provincia: 'Chubut', estado: 'sin_vacunacion' },
  { provincia: 'Río Negro', estado: 'mixta', nota: 'Patagonia Norte A/B sin vacunación (al sur del río Colorado/Negro); verificar límite exacto por resolución.' },
  { provincia: 'Neuquén', estado: 'mixta', nota: 'Parte en zona sin vacunación (Patagonia); verificar límite exacto por resolución.' },
  { provincia: 'San Juan', estado: 'mixta', nota: 'Valles de Calingasta: zona sin vacunación. El resto de la provincia, con vacunación.' },
  // Zona libre CON vacunación — norte y centro (unificada mayo 2025)
  ...['Buenos Aires', 'Córdoba', 'Santa Fe', 'Entre Ríos', 'La Pampa', 'Corrientes', 'Misiones', 'Chaco', 'Formosa', 'Santiago del Estero', 'Tucumán', 'Salta', 'Jujuy', 'Catamarca', 'La Rioja', 'Mendoza', 'San Luis'].map(
    (provincia): ZonaAftosaProvincia => ({ provincia, estado: 'con_vacunacion' }),
  ),
]

// ── Calendario de vacunación antiaftosa 2026 (Res. SENASA 711/2025) ──────────
// Fechas del «Calendario definitivo» de SENASA (PDF, fuente aftosa_calendario_2026_pdf).
export interface CampanaAftosa {
  campana: '1ra' | '2da'
  ventana: string
  categorias: string
  detalle: string
}

export const CALENDARIO_AFTOSA_2026: CampanaAftosa[] = [
  {
    campana: '1ra',
    ventana: 'Desde marzo en la mayor parte del país',
    categorias: 'Totalidad de las categorías bovinas y bubalinas',
    detalle:
      'Del 2 de marzo al 30 de abril en Buenos Aires, Córdoba, Santa Fe, Entre Ríos, La Pampa, San Luis, Corrientes y Chaco. Algunos planes de Jujuy, Catamarca y Tucumán arrancaron en enero; Salta y La Rioja, en abril. Los feedlots pueden optar por vacunación estratégica al ingreso (exentos del 1er ciclo sistemático).',
  },
  {
    campana: '2da',
    ventana: 'Desde junio en la mayor parte del país',
    categorias: 'Solo terneros y terneras (refuerzo)',
    detalle:
      'Del 8 de junio al 10 de julio en Buenos Aires, Córdoba, Santa Fe, Entre Ríos, La Pampa, San Luis, Corrientes y Chaco. En el norte se extendió hasta agosto. Desde 2026 (Res. 711/2025, Anexo III) se dejan de vacunar en esta campaña vaquillonas, novillos, novillitos y toritos. Mendoza, San Juan y La Rioja no tienen segunda campaña en el calendario 2026.',
  },
]

/** Una fila del calendario definitivo 2026. `segunda: null` = el calendario no le fija segunda campaña. */
export interface FechasAftosa {
  provincia: string
  plan?: string
  primera: string
  segunda: string | null
}

const CENTRO = { primera: '2/3 al 30/4', segunda: '8/6 al 10/7' }

export const FECHAS_AFTOSA_2026: FechasAftosa[] = [
  { provincia: 'Buenos Aires', ...CENTRO },
  { provincia: 'Catamarca', plan: 'Plan 296', primera: '5/1 al 3/4', segunda: null },
  { provincia: 'Catamarca', plan: 'Planes 295 y 298', primera: '9/3 al 12/6', segunda: '6/7 al 7/8' },
  { provincia: 'Chaco', ...CENTRO },
  { provincia: 'Chaco', plan: 'Plan especial El Impenetrable', primera: '6/7 al 11/9', segunda: null },
  { provincia: 'Córdoba', ...CENTRO },
  { provincia: 'Corrientes', ...CENTRO },
  { provincia: 'Entre Ríos', ...CENTRO },
  { provincia: 'Formosa', primera: '9/3 al 8/5', segunda: '29/6 al 31/7' },
  { provincia: 'Formosa', plan: 'Planes del oeste', primera: '9/3 al 8/6', segunda: '29/6 al 31/7' },
  { provincia: 'Jujuy', plan: 'Plan 789', primera: '2/3 al 29/5', segunda: '27/7 al 28/8' },
  { provincia: 'Jujuy', plan: 'Plan 790', primera: '19/1 al 17/4', segunda: '27/7 al 28/8' },
  { provincia: 'La Pampa', ...CENTRO },
  { provincia: 'La Rioja', primera: '6/4 al 3/7', segunda: null },
  { provincia: 'Mendoza', primera: '2/3 al 29/5', segunda: null },
  { provincia: 'Misiones', primera: '2/3 al 29/5', segunda: '22/6 al 24/7' },
  { provincia: 'Salta', primera: '6/4 al 3/7', segunda: '27/7 al 28/8' },
  { provincia: 'San Juan', primera: '2/3 al 29/5', segunda: null },
  { provincia: 'San Luis', ...CENTRO },
  { provincia: 'Santa Fe', ...CENTRO },
  { provincia: 'Santiago del Estero', primera: '9/3 al 8/5', segunda: '22/6 al 17/7' },
  { provincia: 'Tucumán', plan: 'Zonas I, II y III', primera: '9/3 al 12/6', segunda: '6/7 al 7/8' },
  { provincia: 'Tucumán', plan: 'Zona IV', primera: '5/1 al 3/4', segunda: null },
]

// ── Campaña 2027 ─────────────────────────────────────────────────────────────
// Al 28/12/2026 SENASA no publicó el calendario 2027 por provincia. Cuando salga: cargar
// las fechas por provincia igual que las de 2026 y reemplazar este texto.
export const CAMPANA_2027 = {
  revisado: '28/12/2026',
  estado: 'Primera campaña: desde el 15 de febrero de 2027. Falta el calendario oficial por provincia.',
  detalle:
    'El jefe del área de aftosa de SENASA, Horacio Angélico, dijo en Cadena 3 que la primera campaña empieza el 15 de febrero y dura unos 60 días, hasta alrededor del 15 de abril, para todas las categorías. La segunda, solo para terneros y terneras, está prevista para el 7 de junio, con fecha todavía no definitiva. Las fechas de cada provincia las confirma tu Ente Sanitario.',
  fuentes: ['aftosa_2027_anuncio'] as string[],
}

// ── Calendario mensual antiaftosa 2026 (vista de 12 meses) ──────────────────
// `grueso` = vacuna la mayor parte del país; el resto son planes del norte y Cuyo.
export const MESES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'] as const
export const CALENDARIO_MENSUAL: Record<string, { campana: '1ra' | '2da' | null; grueso?: boolean; nota?: string }> = {
  ENE: { campana: '1ra', nota: 'Algunos planes de Jujuy, Catamarca y Tucumán' },
  FEB: { campana: '1ra', nota: 'Algunos planes de Jujuy, Catamarca y Tucumán' },
  MAR: { campana: '1ra', grueso: true, nota: '1ra campaña en la mayor parte del país' },
  ABR: { campana: '1ra', grueso: true, nota: '1ra campaña en la mayor parte del país' },
  MAY: { campana: '1ra', nota: 'Cierre de la 1ra campaña en el norte y Cuyo' },
  JUN: { campana: '2da', grueso: true, nota: '2da campaña en la mayor parte del país' },
  JUL: { campana: '2da', grueso: true, nota: '2da campaña en la mayor parte del país' },
  AGO: { campana: '2da', nota: 'Cierre de la 2da campaña en Jujuy, Salta, Catamarca y Tucumán' },
  SEP: { campana: null },
  OCT: { campana: null },
  NOV: { campana: null },
  DIC: { campana: null },
}
export const CALENDARIO_MENSUAL_NOTA =
  'El punto marca los meses en que vacuna la mayor parte del país; en los demás lo hacen algunos planes del norte y Cuyo. Las fechas de cada provincia están en la tabla.'

// ── Vacunador elegido desde 2027 (Res. SENASA 201/2026 + Disp. DNSA 27/2026) ──
// Texto de la resolución: B.O. 13/03/2026, rige desde el 1/1/2027, deroga la Res. 368/2011.
// La disposición (B.O. 15/10/2026) sustituye su art. 2: la elección se informa del
// 15/10 al 15/12 del año anterior a la 1ra campaña en la que se aplica.
export const VACUNADOR_2027 = {
  vigencia: 'Desde el 1 de enero de 2027',
  plazo: 'Cerró el 15/12/2026',
  plazo_detalle: 'Era el plazo para la 1ra campaña de 2027. En adelante, cada año del 15/10 al 15/12 del año anterior a la campaña.',
  resumen:
    'El titular del RENSPA puede elegir un Veterinario Privado Acreditado (VPA) para vacunar contra aftosa y brucelosis, en lugar del Ente Sanitario. El VPA puede comprar, conservar y aplicar las dos vacunas, en las campañas sistemáticas y en las estratégicas.',
  puntos: [
    {
      titulo: 'Cómo se elige',
      texto:
        'El titular del RENSPA completa la declaración jurada en SIGTrámites de SENASA y el veterinario acepta o rechaza ahí mismo. La vinculación queda firme cuando el veterinario acepta. Un RENSPA puede tener un solo VPA.',
    },
    {
      titulo: 'Si no elegís',
      texto:
        'El establecimiento sigue asociado al Ente Sanitario de su jurisdicción, como hasta ahora. Lo mismo pasa mientras el veterinario no acepta o si rechaza la designación.',
    },
    {
      titulo: 'Qué tiene que tener el veterinario',
      texto:
        'Acreditación vigente de SENASA como vacunador de aftosa y en brucelosis bovina. Responde por la cadena de frío desde la compra hasta la aplicación, vacuna las terneras contra brucelosis junto con la aftosa y registra en SIGSA dentro de los 7 días corridos de vacunar.',
    },
    {
      titulo: 'Cambiar de veterinario',
      texto:
        'La baja la puede pedir el productor o el veterinario por SIGTrámites; después hay que elegir de nuevo entre otro VPA o el Ente. Fuera del período 15/10–15/12, el cambio se pide en la Oficina Local de SENASA.',
    },
    {
      titulo: 'Depósitos de frío',
      texto:
        'Quien guarde vacunas antiaftosa o antibrucélica, sea o no veterinario, inscribe el depósito en SIGTrámites con declaración jurada. Cada depósito guarda una reserva del 10% de las dosis y las vacunas se retiran dentro de las 24 horas previas a vacunar.',
    },
  ],
  fuentes: ['aftosa_2027', 'aftosa_2027_reglamento'] as string[],
}

// ── Requisitos sanitarios de movimiento (bovinos) ────────────────────────────
export interface RequisitoMovimiento {
  concepto: string
  regla: string
  fuentes: string[]
}

export const REQUISITOS_MOVIMIENTO: RequisitoMovimiento[] = [
  {
    concepto: 'RENSPA',
    regla: 'Origen y destino deben tener RENSPA vigente. Sin RENSPA no se emite el DT-e ni se registra la vacunación.',
    fuentes: ['renspa'],
  },
  {
    concepto: 'DT-e (Documento de Tránsito electrónico)',
    regla: 'Todo movimiento de animales vivos se ampara con DT-e, emitido en SIGSA (requiere clave fiscal ARCA). Reemplaza al DTA en papel. Autogestión obligatoria cuando interviene consignatario o feedlot.',
    fuentes: ['dte'],
  },
  {
    concepto: 'Aftosa al día',
    regla: 'En la zona con vacunación, los animales deben estar con la vacunación antiaftosa vigente según la campaña. Los movimientos hacia/desde la zona sin vacunación (Patagonia) tienen requisitos diferenciales por la barrera zoosanitaria.',
    fuentes: ['aftosa_calendario_2026'],
  },
  {
    concepto: 'Brucelosis (serología para movimiento/exposiciones)',
    regla: 'Machos >6 meses y hembras >18 meses: 1 diagnóstico serológico negativo dentro de los 60 días corridos previos. Exentos los provenientes de Establecimiento Libre de Brucelosis Bovina.',
    fuentes: ['brucelosis_movimiento'],
  },
  {
    concepto: 'Garrapata: movimiento entre zonas (RS / E / C)',
    regla: 'Res. 655/2026, art. 16: los egresos desde zona C hacia establecimientos o ferias de zonas E y RS requieren inspección pre-despacho (FIDHA) y tratamiento precaucional obligatorio; desde establecimientos oficialmente limpios de zonas E y RS no se exige ni FIDHA ni tratamiento. Ningún animal puede circular con garrapata por zonas E y RS salvo con destino a faena inmediata, que lleva DT-e con la leyenda «FAENA INMEDIATA GARRAPATA» y transporte precintado (art. 17). Las zonas de cada provincia y departamento están en el Anexo II.',
    fuentes: ['garrapata_plan'],
  },
  {
    concepto: 'Transporte',
    regla: 'El medio de transporte de animales debe estar habilitado (Res. 723/2025 establece el plan de verificación).',
    fuentes: ['transporte'],
  },
]

// ── Cómo funciona el sistema (contexto para la página, más allá del MCP) ─────
export const COMO_FUNCIONA = [
  {
    titulo: 'SENASA fija la estrategia; los entes ejecutan',
    texto:
      'El SENASA (Servicio Nacional de Sanidad y Calidad Agroalimentaria) define los planes sanitarios nacionales. En la aftosa, la vacunación en campo la ejecutan los ~303 Entes Sanitarios locales (fundaciones y asociaciones sin fines de lucro), con Planes Locales aprobados por la CONALFA (Comisión Nacional de Lucha contra la Fiebre Aftosa) y coordinados con las COPROSA provinciales. Por eso el día exacto de vacunación cambia según tu ente.',
  },
  {
    titulo: 'Todo se apoya en el RENSPA',
    texto:
      'El RENSPA (Registro Nacional Sanitario de Productores Agropecuarios) asocia productor + establecimiento + actividad. Es la base de todo: sin RENSPA vigente no se registra la vacunación ni se emite el DT-e para mover hacienda.',
  },
  {
    titulo: 'Mover hacienda = DT-e',
    texto:
      'Cada movimiento de animales (a un remate, a otro campo, a faena) se ampara con un DT-e (Documento de Tránsito electrónico), que se emite en el sistema SIGSA de SENASA con clave fiscal ARCA. Al emitirlo, el sistema valida que la sanidad esté al día (aftosa, brucelosis, barrera de garrapata).',
  },
]

// ── Trámites oficiales (links, para la página) ────────────────────────────────
export interface Tramite {
  titulo: string
  descripcion: string
  url: string
}

export const TRAMITES: Tramite[] = [
  { titulo: 'Inscribir o actualizar un RENSPA', descripcion: '100% online con clave fiscal ARCA (servicio "MI SENASA").', url: 'https://www.argentina.gob.ar/senasa/micrositios/renspa' },
  { titulo: 'Emitir un DT-e', descripcion: 'Documento de Tránsito electrónico para mover animales (SIGSA).', url: 'https://www.argentina.gob.ar/servicio/solicitar-emision-del-documento-de-transito-dte-para-animales-vivos-y-subproductos-de' },
  { titulo: 'Consultar vigencia de un RENSPA', descripcion: 'Búsqueda pública de productores agropecuarios.', url: 'https://aps2.senasa.gov.ar/registros/faces/publico/personas/tc_productoresagropecuarios.jsp' },
  { titulo: 'Digesto normativo SENASA', descripcion: 'Todas las resoluciones por capítulo (aftosa, brucelosis, etc.).', url: 'https://digesto.senasa.gob.ar/' },
]

// ── Preguntas frecuentes (respuestas citadas, para la página + FAQ JSON-LD) ──
export interface FaqSanidad {
  pregunta: string
  respuesta: string
  fuentes?: string[]
}

export const FAQ_SANIDAD: FaqSanidad[] = [
  {
    pregunta: '¿Qué categorías se vacunan contra la aftosa en cada campaña?',
    respuesta:
      'En la 1ra campaña se vacuna la totalidad de las categorías bovinas y bubalinas. En la 2da se vacunan únicamente terneros y terneras (dosis de refuerzo). En 2026, en la mayor parte del país, la primera fue del 2 de marzo al 30 de abril y la segunda del 8 de junio al 10 de julio.',
    fuentes: ['aftosa_calendario_2026'],
  },
  {
    pregunta: '¿Puedo elegir el veterinario que vacuna contra la aftosa?',
    respuesta:
      'Sí, desde el 1 de enero de 2027. La Res. SENASA 201/2026 permite que el titular del RENSPA elija un veterinario privado acreditado para vacunar contra aftosa y brucelosis. Para la 1ra campaña de 2027 el plazo para informar la elección en SIGTrámites cerró el 15 de diciembre de 2026. En adelante se informa cada año del 15 de octubre al 15 de diciembre, y el veterinario tiene que aceptarla.',
    fuentes: ['aftosa_2027', 'aftosa_2027_reglamento'],
  },
  {
    pregunta: '¿Qué pasa si no elijo veterinario para 2027?',
    respuesta:
      'Nada cambia: el establecimiento sigue asociado al Ente Sanitario de tu jurisdicción y vacuna como hasta ahora. Si después querés cambiar fuera del período 15/10–15/12, el pedido se hace en la Oficina Local de SENASA.',
    fuentes: ['aftosa_2027', 'aftosa_2027_reglamento'],
  },
  {
    pregunta: '¿La Patagonia se vacuna contra la aftosa?',
    respuesta:
      'No. La Patagonia (Tierra del Fuego, Santa Cruz, Chubut y parte de Río Negro y Neuquén) y los Valles de Calingasta (San Juan) son zona libre SIN vacunación. Mover hacienda hacia o desde esa zona tiene requisitos diferenciales por la barrera zoosanitaria.',
    fuentes: ['aftosa_plan'],
  },
  {
    pregunta: '¿Qué necesito para mover hacienda a un remate?',
    respuesta:
      'RENSPA vigente (origen y destino), un DT-e emitido en SIGSA (con clave fiscal ARCA), la vacunación antiaftosa al día según la campaña y, cuando corresponde, la serología de brucelosis. Si el movimiento cruza la barrera de garrapata, se exige tratamiento garrapaticida y certificación.',
    fuentes: ['dte', 'brucelosis_movimiento'],
  },
  {
    pregunta: '¿Cuándo se hace la serología de brucelosis para movimiento?',
    respuesta:
      'Para movimiento o exposiciones, los machos mayores de 6 meses y las hembras mayores de 18 meses requieren un diagnóstico serológico negativo dentro de los 60 días corridos previos. Están exentos los provenientes de un Establecimiento Libre de Brucelosis Bovina.',
    fuentes: ['brucelosis_movimiento'],
  },
  {
    pregunta: '¿La vacunación de brucelosis es obligatoria?',
    respuesta:
      'Sí. La vacunación con cepa B19 es obligatoria en el 100% de las terneras de 3 a 8 meses, en simultáneo con las campañas antiaftosa, en todo el país salvo la zona libre (Tierra del Fuego, Antártida e Islas del Atlántico Sur).',
    fuentes: ['brucelosis_plan'],
  },
  {
    pregunta: '¿Cómo saco un RENSPA?',
    respuesta:
      'La inscripción y actualización del RENSPA es 100% online, con clave fiscal ARCA, a través del servicio "MI SENASA". El RENSPA identifica al productor, el establecimiento y la actividad, y es requisito para vacunar y para emitir el DT-e.',
    fuentes: ['renspa'],
  },
]

// ── Helpers ──────────────────────────────────────────────────────────────────
export function fuentesDe(keys: string[]): Fuente[] {
  return keys.map((k) => FUENTES[k]).filter(Boolean)
}

export function planPorId(id: string): PlanSanitario | undefined {
  return PLANES.find((p) => p.id === id.toLowerCase().trim())
}

export function zonaAftosaDe(provincia: string): ZonaAftosaProvincia | undefined {
  const q = provincia.toLowerCase().trim()
  return ZONAS_AFTOSA.find((z) => z.provincia.toLowerCase() === q || z.provincia.toLowerCase().includes(q))
}
