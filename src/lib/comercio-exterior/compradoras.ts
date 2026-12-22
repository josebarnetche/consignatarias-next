/**
 * compradoras.ts — plantas que faenan vacunos y están habilitadas (vigentes) para algún mercado.
 *
 * Generaliza `esVigenteQueFaenaVacunos` (que es sólo China) a los seis destinos relevados. Estados
 * Unidos y parte de Europa no separan por especie y Japón lista pezuña hendida: se toman como válidas
 * porque la planta, además, tiene que faenar vacunos según SENASA.
 *
 * Sólo salen las vigentes. Las suspendidas están en la ficha de cada frigorífico, con su contexto.
 */
import {
  DESTINOS,
  todasLasPlantas,
  type Destino,
  type Habilitacion,
  type PlantaExportadora,
} from './plantas-habilitadas'
import type { PlantaCompradora } from './cerca'

const OTRAS_ESPECIES = new Set(['porcina', 'ovina', 'aviar'])

const sirveParaVacunos = (h: Habilitacion) => h.estado === 'vigente' && !OTRAS_ESPECIES.has(h.especie)

const faenaVacunos = (p: PlantaExportadora) =>
  p.faena_bovina === true && p.estado_rubro_faena_bovina_oct2026 !== 'SUSPENDIDO'

export function plantasCompradoras(): PlantaCompradora[] {
  return todasLasPlantas().flatMap((p) => {
    if (!faenaVacunos(p) || !p.provincia) return []
    const propios = new Set(p.habilitaciones.filter(sirveParaVacunos).map((h) => h.destino))
    if (propios.size === 0) return []
    return [
      {
        nro: p.nro_oficial,
        nombre: p.titular_senasa ?? p.nombre_registro_destino,
        // El padrón corta los textos largos: «BARRIO EL DORADO (QUILMES OEST».
        localidad: (p.localidad ?? '').replace(/\s*\([^)]*$/, ''),
        provincia: p.provincia,
        ficha: p.tiene_ficha_en_el_sitio ? p.cuit : null,
        destinos: DESTINOS.filter((d) => propios.has(d)),
      },
    ]
  })
}

export interface FilaProvincia {
  provincia: string
  total: number
  porDestino: Record<Destino, number>
}

/** Cantidad de plantas por provincia y destino, de mayor a menor. */
export function plantasPorProvincia(plantas = plantasCompradoras()): FilaProvincia[] {
  return [...new Set(plantas.map((p) => p.provincia))]
    .map((provincia) => {
      const propias = plantas.filter((p) => p.provincia === provincia)
      return {
        provincia,
        total: propias.length,
        porDestino: Object.fromEntries(
          DESTINOS.map((d) => [d, propias.filter((p) => p.destinos.includes(d)).length]),
        ) as Record<Destino, number>,
      }
    })
    .sort((a, b) => b.total - a.total || a.provincia.localeCompare(b.provincia))
}

export interface FuenteDestino {
  destino: Destino
  /** Fecha del listado oficial, o la de lectura si el registro se consulta en línea. */
  fecha: string
  enLinea: boolean
  url: string
}

export function fuentesPorDestino(): FuenteDestino[] {
  const todas = todasLasPlantas().flatMap((p) => p.habilitaciones)
  return DESTINOS.map((destino) => {
    const h = todas.find((x) => x.destino === destino)!
    return { destino, fecha: h.fecha_listado ?? h.consultado, enLinea: !h.fecha_listado, url: h.fuente }
  })
}
