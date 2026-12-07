#!/usr/bin/env node
/**
 * check-frigorificos-provincia.mjs — avisa cuando la provincia de frigorificos.json no
 * coincide con la del padrón SENASA (senasa-habilitados.json: provincia + partido).
 *
 * Por qué: merge-senasa-into-frigorificos.mjs fija la provincia de una fila nueva una sola
 * vez y nunca la vuelve a tocar. Si SENASA la corrige después, la nuestra queda vieja
 * (caso CUIT 30590360763: partido Ezeiza listado en Córdoba, dic-2026, corrida 390).
 *
 * Solo informa (exit 0). Las filas curadas a mano (sin source 'senasa') pueden ser de una
 * empresa con varias plantas: se listan aparte para revisarlas, no para corregirlas solas.
 * Uso: node scripts/check-frigorificos-provincia.mjs
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const frigs = JSON.parse(readFileSync(join(ROOT, 'src/lib/data/frigorificos.json'), 'utf8'))
const senasa = JSON.parse(readFileSync(join(ROOT, 'src/lib/data/senasa-habilitados.json'), 'utf8')).byCuit
const norm = (s) => String(s || '').trim().toUpperCase()

const deSenasa = []
const curadas = []
for (const f of frigs) {
  const r = senasa[f.cuit]
  if (!r || !r.provincia || norm(r.provincia) === norm(f.province)) continue
  const fila = `${f.cuit}  ${f.name}: nuestro ${norm(f.province)} · SENASA ${norm(r.provincia)} (partido ${norm(r.partido)}, ${norm(r.localidad)})`
  ;(f.source === 'senasa' ? deSenasa : curadas).push(fila)
}

console.log(`Provincia distinta del padrón SENASA, filas de origen SENASA: ${deSenasa.length}`)
for (const l of deSenasa) console.log('  ' + l)
console.log(`Provincia distinta del padrón SENASA, filas curadas (posible otra planta): ${curadas.length}`)
for (const l of curadas) console.log('  ' + l)
