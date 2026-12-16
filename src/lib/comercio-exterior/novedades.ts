/**
 * novedades.ts — fichas cortas de comercio exterior de carne vacuna.
 *
 * Para entrar, una novedad tiene que contestar tres cosas: qué cambió, a quién le toca y qué conviene
 * mirar. Si no se puede contestar la segunda, no va.
 *
 * Reglas:
 *  - Sólo hechos leídos en la fuente enlazada. Fuente oficial, o dos independientes.
 *  - Resumen propio. No se copia texto de prensa.
 *  - Nunca una suspensión ni un motivo que afecte a una empresa con nombre: eso lo decide una persona.
 *  - No prometer precios, ventas ni fechas de apertura.
 */
import type { Fuente } from './cupos'

export interface Novedad {
  id: string
  /** Fecha del hecho, de su publicación o de entrada en vigencia, AAAA-MM-DD. */
  fecha: string
  mercado: string
  titulo: string
  queCambio: string
  aQuienLeToca: string
  queMirar: string
  fuentes: Fuente[]
  /** Fecha en que se leyó la fuente, AAAA-MM-DD. */
  leido: string
}

const LEIDO = '2026-12-16'

const NOVEDADES: Novedad[] = [
  {
    id: 'europa-deforestacion',
    fecha: '2026-12-30',
    mercado: 'Unión Europea',
    titulo: 'Europa exige que la carne no venga de tierra deforestada',
    queCambio:
      'Desde el 30 de diciembre de 2026, las empresas medianas y grandes que llevan carne vacuna a Europa tienen que demostrar que no viene de tierra deforestada después del 31 de diciembre de 2020. Para las chicas rige desde el 30 de junio de 2027.',
    aQuienLeToca:
      'La obligación es del importador, pero el frigorífico puede pedirte datos del campo. Pesa más si comprás terneros de varios orígenes.',
    queMirar:
      'Preguntale al frigorífico qué respaldo acepta. Tené a mano el RENSPA, la ubicación del campo y los movimientos de la tropa.',
    fuentes: [
      {
        nombre: 'Comisión Europea',
        url: 'https://environment.ec.europa.eu/topics/forests/eu-deforestation-regulation-eudr_en',
      },
      { nombre: 'La Voz, en Examedia, 06-11-2026', url: 'https://www.examedia.com.ar/portada/post/88191781' },
    ],
    leido: LEIDO,
  },
  {
    id: 'residuos-carencia',
    fecha: '2026-12-15',
    mercado: 'Todos los destinos',
    titulo: 'SENASA pide respetar los días de carencia antes de mandar a faena',
    queCambio:
      'SENASA recordó que entre la última dosis de un producto veterinario y la faena tiene que pasar el tiempo que corresponde a ese producto. Hay un antecedente cercano: en octubre de 2025 Uruguay informó que China encontró restos de un garrapaticida en su carne vacuna, y aumentó los controles.',
    aQuienLeToca: 'A todo el que manda hacienda a faena, y en especial al que trata contra la garrapata.',
    queMirar:
      'Anotá producto y fecha de cada tratamiento. Antes de cargar, confirmá con tu veterinario que los días estén cumplidos.',
    fuentes: [
      {
        nombre: 'SENASA',
        url: 'https://www.argentina.gob.ar/noticias/prescribir-registrar-y-respetar-los-tiempos-claves-para-el-uso-responsable-de-productos',
      },
      {
        nombre: 'Ministerio de Ganadería de Uruguay, 27-10-2025',
        url: 'https://www.gub.uy/ministerio-ganaderia-agricultura-pesca/comunicacion/noticias/mgap-anuncio-cinco-medidas-para-reforzar-controles-tras-deteccion-residuos',
      },
    ],
    leido: LEIDO,
  },
  {
    id: 'eeuu-inscripcion-2027',
    fecha: '2026-12-10',
    mercado: 'Estados Unidos',
    titulo: 'Se abrió la inscripción para el cupo 2027 a Estados Unidos: 20.000 toneladas',
    queCambio:
      'La Resolución 252/2026 abrió la inscripción por 15 días corridos desde el 11 de diciembre. También pide un año de experiencia exportadora a los grupos de productores que se presentan junto a un frigorífico, tanto para Estados Unidos como para la cuota Hilton.',
    aQuienLeToca:
      'A los grupos de productores que exportan con un frigorífico y a las plantas que venden a Estados Unidos.',
    queMirar:
      'El cupo extra de 80.000 toneladas vale hasta el 31 de diciembre de 2026. No encontramos una renovación oficial para 2027.',
    fuentes: [
      {
        nombre: 'Resolución 252/2026, texto completo',
        url: 'https://www.cira.org.ar/es/servicios/normativas-servicios/resolucion/resolucion-252-2026/',
      },
      {
        nombre: 'Proclama 11010 de EE. UU.',
        url: 'https://www.govinfo.gov/content/pkg/DCPD-202600086/html/DCPD-202600086.htm',
      },
    ],
    leido: LEIDO,
  },
  {
    id: 'santa-fe-visec',
    fecha: '2026-12-03',
    mercado: 'Unión Europea',
    titulo: 'Santa Fe y los exportadores avanzan para unir sus trámites ambientales',
    queCambio:
      'La provincia y el consorcio de exportadores ABC acordaron avanzar en conectar Santa Fe Produce Sustentable, que es gratuito, con VISEC Carne, la plataforma que usa la industria. Todavía no hay plazos. La idea es que el productor no haga dos veces el mismo trámite.',
    aQuienLeToca: 'A los productores de Santa Fe que venden a frigoríficos que trabajan para Europa.',
    queMirar:
      'Falta definir cómo se acredita el origen de los terneros comprados en otras provincias. Si recriás o terminás hacienda de afuera, guardá los papeles de origen.',
    fuentes: [
      {
        nombre: 'Infocampo',
        url: 'https://www.infocampo.com.ar/exportaciones-a-europa-libres-de-deforestacion-santa-fe-y-el-visec-anunciaron-un-acuerdo-clave/',
      },
      {
        nombre: 'APEA, 07-12-2026',
        url: 'https://www.apea.org.ar/la-provincia-acordo-con-el-consorcio-de-exportadores-de-carnes-argentinas-la-interoperabilidad-entre-santa-fe-produce-sustentable-y-visec-carne/',
      },
    ],
    leido: LEIDO,
  },
  {
    id: 'china-80',
    fecha: '2026-12-01',
    mercado: 'China',
    titulo: 'La carne argentina llegó al 80 % del cupo chino de 2026',
    queCambio:
      'China informó que el 24 de noviembre la carne argentina llegó al 80 % de las 511.000 toneladas del año. Si se completa, desde el tercer día la carne que entre paga 55 % más de arancel.',
    aQuienLeToca: 'Al que vende hacienda a frigoríficos que trabajan para China.',
    queMirar:
      'El 1 de enero arranca el cupo 2027, de 521.000 toneladas. Lo que no se usó en 2026 no se suma.',
    fuentes: [
      {
        nombre: 'Ministerio de Comercio de China, aviso 11 de 2026',
        url: 'https://trb.mofcom.gov.cn/myjjdc/art/2026/art_3f2f1aa2be664d78b8dee4fe43de8627.html',
      },
      {
        nombre: 'Anuncio 87 de 2025, con los cupos por país',
        url: 'https://www.mofcom.gov.cn/zcfb/zgdwjjmywg/art/2026/art_eb20ffdc45374e469571312d1498beda.html',
      },
    ],
    leido: LEIDO,
  },
  {
    id: 'cuota-481',
    fecha: '2026-11-20',
    mercado: 'Unión Europea',
    titulo: 'Cambió el protocolo de faena para la cuota 481',
    queCambio:
      'La Resolución 2003/2026 actualizó cómo se faena y se identifica la hacienda que va a Europa por la cuota 481, la de animales terminados a corral. Las tropas se faenan primero y separadas del resto, y un tipificador oficial tiene que aprobar las medias reses.',
    aQuienLeToca: 'A los feedlots que entregan hacienda para la cuota 481 y a las plantas que la faenan.',
    queMirar: 'Consultá con la planta si cambió algo en los papeles o en el turno de entrega de tu tropa.',
    fuentes: [
      {
        nombre: 'Bichos de Campo',
        url: 'https://bichosdecampo.com/una-de-carne-y-otra-de-ajo-el-gobierno-refuerza-la-trazabilidad-de-la-cuota-481-y-pone-bajo-vigilancia-a-los-empaques-que-exportan-a-brasil/',
      },
      { nombre: 'Ruralnet, 22-11-2026', url: 'https://ruralnet.com.ar/cuota-481-nuevas-reglas-exportacion/' },
    ],
    leido: LEIDO,
  },
  {
    id: 'japon-apertura',
    fecha: '2026-09-30',
    mercado: 'Japón',
    titulo: 'Japón aceptó carne vacuna del norte argentino, con condiciones',
    queCambio:
      'Japón y la Argentina acordaron los requisitos para la carne y la lengua de la zona que vacuna contra la aftosa. Hasta ahora sólo entraba carne de la Patagonia. La carne tiene que ir madurada y sin hueso.',
    aQuienLeToca: 'A las provincias ganaderas al norte de la Patagonia, incluido el NEA.',
    queMirar:
      'Todavía falta que Japón audite y habilite plantas de esa zona. En el listado japonés del 30 de noviembre, las cinco plantas argentinas son patagónicas.',
    fuentes: [
      {
        nombre: 'Bichos de Campo',
        url: 'https://bichosdecampo.com/al-fin-el-sushi-podra-hacerse-con-carne-argentina-japon-le-abrio-el-mercado-a-nuestros-bifes-tras-dos-decadas-de-negociaciones/',
      },
      {
        nombre: 'Motivar, 01-10-2026',
        url: 'https://www.motivar.com.ar/ganaderia/japon-abre-sus-puertas-la-carne-argentina-20-anos-negociaciones-n5337241',
      },
    ],
    leido: LEIDO,
  },
]

/** De la más nueva a la más vieja. */
export function novedades(): Novedad[] {
  return [...NOVEDADES].sort((a, b) => b.fecha.localeCompare(a.fecha))
}
