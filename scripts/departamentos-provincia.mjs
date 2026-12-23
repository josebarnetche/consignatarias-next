#!/usr/bin/env node
/**
 * Genera src/lib/data/departamentos-provincia.json: el padrón chico de
 * «nombre de departamento o localidad → provincia» que usa
 * src/lib/provincia-de-zona.ts para validar la localidad contra la provincia.
 *
 * Sale de dos archivos que ya están en el repo, sin bajar nada:
 *  · stock-departamental.json — los departamentos de la serie oficial de MAGyP
 *    (base SIGSA/SENASA), con su provincia.
 *  · corrientes-localidades.json — localidades de Corrientes con su departamento.
 *
 * Se separa del panel de stock (564 KB) para no cargar toda la serie en la ruta
 * del formulario. Correr de nuevo si cambia cualquiera de los dos orígenes:
 *   node scripts/departamentos-provincia.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..')
const datos = join(raiz, 'src', 'lib', 'data')

const stock = JSON.parse(readFileSync(join(datos, 'stock-departamental.json'), 'utf8'))
const localidades = JSON.parse(readFileSync(join(datos, 'corrientes-localidades.json'), 'utf8'))

const filas = new Map()
for (const d of stock.departamentos) filas.set(`${d.provinciaNombre}|${d.nombre}`, [d.provinciaNombre, d.nombre])
for (const l of localidades) filas.set(`Corrientes|${l.nombre}`, ['Corrientes', l.nombre])

const salida = {
  fuente:
    'Derivado de stock-departamental.json (MAGyP, base SIGSA/SENASA) y corrientes-localidades.json. ' +
    'Regenerar con: node scripts/departamentos-provincia.mjs',
  nombres: [...filas.values()].sort((a, b) => a[0].localeCompare(b[0]) || a[1].localeCompare(b[1])),
}
writeFileSync(join(datos, 'departamentos-provincia.json'), JSON.stringify(salida) + '\n')
console.log(`departamentos-provincia.json: ${salida.nombres.length} nombres`)
