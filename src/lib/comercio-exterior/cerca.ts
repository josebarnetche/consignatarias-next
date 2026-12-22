/**
 * cerca.ts — «¿quién puede comprar para exportar cerca de mi campo?»
 *
 * La cercanía es por límite entre provincias (cuántos límites hay que cruzar), no por kilómetros: la
 * base no trae la ubicación exacta de las plantas y no se inventa. Orden neutral: provincia y número
 * oficial de SENASA. Nunca por plan pago.
 *
 * Sin JSON adentro: lo usa el componente de cliente.
 */
export const LIMITROFES: Record<string, string[]> = {
  'BUENOS AIRES': ['CIUDAD AUTONOMA DE BUENOS AIRES', 'ENTRE RIOS', 'SANTA FE', 'CORDOBA', 'LA PAMPA', 'RIO NEGRO'],
  'CIUDAD AUTONOMA DE BUENOS AIRES': ['BUENOS AIRES'],
  CATAMARCA: ['SALTA', 'TUCUMAN', 'SANTIAGO DEL ESTERO', 'CORDOBA', 'LA RIOJA'],
  CHACO: ['FORMOSA', 'CORRIENTES', 'SANTA FE', 'SANTIAGO DEL ESTERO', 'SALTA'],
  CHUBUT: ['RIO NEGRO', 'SANTA CRUZ'],
  CORDOBA: ['CATAMARCA', 'SANTIAGO DEL ESTERO', 'SANTA FE', 'BUENOS AIRES', 'LA PAMPA', 'SAN LUIS', 'LA RIOJA'],
  CORRIENTES: ['MISIONES', 'CHACO', 'SANTA FE', 'ENTRE RIOS'],
  'ENTRE RIOS': ['CORRIENTES', 'SANTA FE', 'BUENOS AIRES'],
  FORMOSA: ['SALTA', 'CHACO'],
  JUJUY: ['SALTA'],
  'LA PAMPA': ['MENDOZA', 'SAN LUIS', 'CORDOBA', 'BUENOS AIRES', 'RIO NEGRO'],
  'LA RIOJA': ['CATAMARCA', 'CORDOBA', 'SAN LUIS', 'SAN JUAN'],
  MENDOZA: ['SAN JUAN', 'SAN LUIS', 'LA PAMPA', 'NEUQUEN'],
  MISIONES: ['CORRIENTES'],
  NEUQUEN: ['MENDOZA', 'RIO NEGRO'],
  'RIO NEGRO': ['NEUQUEN', 'LA PAMPA', 'BUENOS AIRES', 'CHUBUT'],
  SALTA: ['JUJUY', 'FORMOSA', 'CHACO', 'SANTIAGO DEL ESTERO', 'TUCUMAN', 'CATAMARCA'],
  'SAN JUAN': ['LA RIOJA', 'SAN LUIS', 'MENDOZA'],
  'SAN LUIS': ['SAN JUAN', 'LA RIOJA', 'CORDOBA', 'LA PAMPA', 'MENDOZA'],
  'SANTA CRUZ': ['CHUBUT', 'TIERRA DEL FUEGO'],
  'SANTA FE': ['CHACO', 'SANTIAGO DEL ESTERO', 'CORDOBA', 'BUENOS AIRES', 'ENTRE RIOS', 'CORRIENTES'],
  'SANTIAGO DEL ESTERO': ['SALTA', 'TUCUMAN', 'CATAMARCA', 'CORDOBA', 'SANTA FE', 'CHACO'],
  'TIERRA DEL FUEGO': ['SANTA CRUZ'],
  TUCUMAN: ['SALTA', 'SANTIAGO DEL ESTERO', 'CATAMARCA'],
}

/** Todas las jurisdicciones, en orden alfabético, tal como las escribe SENASA. */
export const PROVINCIAS = Object.keys(LIMITROFES).sort()

/** Cuántos límites hay que cruzar desde `origen` hasta cada provincia (0 = la propia). */
export function pasosDesde(origen: string): Map<string, number> {
  const pasos = new Map<string, number>([[origen, 0]])
  const cola = [origen]
  while (cola.length) {
    const actual = cola.shift()!
    for (const vecina of LIMITROFES[actual] ?? []) {
      if (pasos.has(vecina)) continue
      pasos.set(vecina, pasos.get(actual)! + 1)
      cola.push(vecina)
    }
  }
  return pasos
}

/** Lo mínimo de una planta para el buscador (viaja en el HTML). */
export interface PlantaCompradora {
  nro: string
  nombre: string
  localidad: string
  provincia: string
  /** CUIT si tiene ficha en el sitio (es el slug de /frigorificos/[cuit]). */
  ficha: string | null
  destinos: string[]
}

export interface ResultadoCerca {
  /** true = hay plantas en la provincia elegida (o no se eligió ninguna). */
  enLaProvincia: boolean
  /** Provincias donde están las plantas que se muestran. */
  provincias: string[]
  plantas: PlantaCompradora[]
}

/**
 * Plantas para una provincia y un destino. Si en la provincia no hay, devuelve las de las provincias
 * más cercanas que sí tienen (todas las que estén a la misma cantidad de límites).
 */
export function plantasCerca(
  todas: PlantaCompradora[],
  provincia: string | null,
  destino: string | null,
): ResultadoCerca {
  const candidatas = todas.filter((p) => !destino || p.destinos.includes(destino))
  const armar = (plantas: PlantaCompradora[], enLaProvincia: boolean): ResultadoCerca => ({
    enLaProvincia,
    provincias: [...new Set(plantas.map((p) => p.provincia))].sort(),
    plantas: [...plantas].sort((a, b) => a.provincia.localeCompare(b.provincia) || Number(a.nro) - Number(b.nro)),
  })
  if (!provincia) return armar(candidatas, true)
  const pasos = pasosDesde(provincia)
  const distancia = (p: PlantaCompradora) => pasos.get(p.provincia) ?? Infinity
  const minima = Math.min(Infinity, ...candidatas.map(distancia))
  if (minima === Infinity) return armar([], false)
  return armar(
    candidatas.filter((p) => distancia(p) === minima),
    minima === 0,
  )
}
