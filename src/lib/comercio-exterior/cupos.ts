/**
 * cupos.ts — cupos de importación de carne vacuna que alcanzan a la Argentina.
 *
 * Regla: sólo entra una cifra leída en la fuente oficial o en dos fuentes independientes, con la
 * fecha del dato y la de lectura. Lo que no se pudo confirmar no va acá (por ejemplo, el volumen
 * global de la cuota 481 o cuánto queda del cupo de Estados Unidos).
 */
export interface Fuente {
  nombre: string
  url: string
}

/** Fecha en que se abrieron y leyeron todas las fuentes de este archivo. */
export const CUPOS_LEIDOS = '2026-12-16'

export interface AvisoCupo {
  anio: number
  umbral: number
  /** Día en que se llegó al umbral. */
  alcanzado: string
  publicado: string
  fuente: Fuente
}

/**
 * China. Anuncio 87/2025 del Ministerio de Comercio (MOFCOM) y su anexo 2, leídos en el sitio oficial.
 * Dentro del cupo se paga el arancel habitual; desde el tercer día de completarse, 55 % más.
 * Lo que no se usa en un año no pasa al siguiente.
 */
export const CUPO_CHINA: {
  toneladas: Record<number, number>
  recargo: number
  fuente: Fuente
  avisos: AvisoCupo[]
} = {
  toneladas: { 2026: 511_000, 2027: 521_000, 2028: 532_000 },
  recargo: 55,
  fuente: {
    nombre: 'Ministerio de Comercio de China, anuncio 87 de 2025 y su anexo 2',
    url: 'https://www.mofcom.gov.cn/zcfb/zgdwjjmywg/art/2026/art_eb20ffdc45374e469571312d1498beda.html',
  },
  /** China avisa al 50 %, al 80 % y al 100 %. Estos avisos no traen el volumen exacto. */
  avisos: [
    {
      anio: 2026,
      umbral: 80,
      alcanzado: '2026-11-24',
      publicado: '2026-12-01',
      fuente: {
        nombre: 'Ministerio de Comercio de China, aviso 11 de 2026',
        url: 'https://trb.mofcom.gov.cn/myjjdc/art/2026/art_3f2f1aa2be664d78b8dee4fe43de8627.html',
      },
    },
    {
      anio: 2026,
      umbral: 50,
      alcanzado: '2026-08-05',
      publicado: '2026-08-06',
      fuente: {
        nombre: 'Ministerio de Comercio de China, aviso 7 de 2026',
        url: 'https://trb.mofcom.gov.cn/myjjdc/art/2026/art_7daf8acfbe0d4b50aa5e9d42ffff1d74.html',
      },
    },
  ],
}

/** Último aviso oficial de avance para ese año, o null si no leímos ninguno (≠ cupo sin usar). */
export function ultimoAvisoChina(anio: number): AvisoCupo | null {
  return CUPO_CHINA.avisos.filter((a) => a.anio === anio).sort((a, b) => b.umbral - a.umbral)[0] ?? null
}

export interface CupoFijo {
  id: string
  titulo: string
  cifra: string
  periodo: string
  detalle: string
  fuentes: Fuente[]
}

export const OTROS_CUPOS: CupoFijo[] = [
  {
    id: 'estados-unidos',
    titulo: 'Estados Unidos',
    cifra: '20.000 t',
    periodo: 'por año; el ciclo 2027 arranca el 1 de enero',
    detalle:
      'En 2026 hubo 80.000 t más, sólo para recortes magros y hasta el 31 de diciembre. Para 2027 lo único confirmado son las 20.000 t: no encontramos una ampliación oficial.',
    fuentes: [
      {
        nombre: 'Resolución 252/2026 (Agricultura)',
        url: 'https://www.cira.org.ar/es/servicios/normativas-servicios/resolucion/resolucion-252-2026/',
      },
      {
        nombre: 'Proclama 11010 de EE. UU.',
        url: 'https://www.govinfo.gov/content/pkg/DCPD-202600086/html/DCPD-202600086.htm',
      },
    ],
  },
  {
    id: 'hilton',
    titulo: 'Cuota Hilton (Europa)',
    cifra: '29.389 t',
    periodo: 'del 1 de julio de 2026 al 30 de junio de 2027',
    detalle:
      'Cortes enfriados sin hueso de alta calidad para la Unión Europea, más 111 t para el Reino Unido. El ciclo anterior se cumplió completo.',
    fuentes: [
      {
        nombre: 'Resolución 66/2026 (Agricultura)',
        url: 'https://www.argentina.gob.ar/normativa/nacional/norma-426095/texto',
      },
      { nombre: 'Agricultura, cierre del ciclo 2025/2026', url: 'https://www.argentina.gob.ar/node/506664' },
    ],
  },
  {
    id: 'mercosur-ue',
    titulo: 'Mercosur–Unión Europea',
    cifra: '99.000 t',
    periodo: 'para todo el Mercosur, cuando termine de abrirse',
    detalle:
      'Paga 7,5 % de arancel y se abre por etapas desde mayo de 2026. Al 30 de noviembre los países no habían acordado el reparto: entra primero el que llega primero.',
    fuentes: [
      {
        nombre: 'Cancillería argentina',
        url: 'https://www.cancilleria.gob.ar/userfiles/recursos/factsheet_acuerdo_mercosur_-_union_europea_2026.pdf',
      },
      {
        nombre: 'EFE, 30-11-2026',
        url: 'https://www.infobae.com/america/agencias/2026/11/30/el-reparto-de-cuotas-de-exportacion-a-la-ue-amenaza-con-tensar-la-cumbre-del-mercosur/',
      },
    ],
  },
]
