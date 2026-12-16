'use client'

import { useState } from 'react'
import Link from 'next/link'
import { PROVINCIAS, plantasCerca, type PlantaCompradora } from '@/lib/comercio-exterior/cerca'
import { nombrePropio, provinciaNombre } from '@/lib/ui/tokens'

const VISIBLES = 12

const enLista = (items: string[]) =>
  items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} y ${items[items.length - 1]}`

/**
 * «¿Quién puede comprar para exportar cerca de mi campo?». Provincia + destino.
 * Si en la provincia no hay ninguna planta, lo dice y muestra las más cercanas.
 */
export default function BuscadorPlantas({ plantas, destinos }: { plantas: PlantaCompradora[]; destinos: string[] }) {
  const [provincia, setProvincia] = useState('')
  const [destino, setDestino] = useState('')
  const [todas, setTodas] = useState(false)

  const r = plantasCerca(plantas, provincia || null, destino || null)
  const lista = todas ? r.plantas : r.plantas.slice(0, VISIBLES)
  const n = r.plantas.length
  const cuantas = n === 1 ? '1 planta' : `${n} plantas`
  const para = destino ? ` para ${destino === 'Unión Europea' ? 'la Unión Europea' : destino}` : ' para algún mercado'
  const lugares = enLista(r.provincias.map(provinciaNombre))

  const campo =
    'mt-1 w-full min-h-[44px] px-3 py-2 bg-terminal-panel border border-terminal-border rounded-terminal text-sm text-zinc-200'

  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm text-zinc-400">
          Tu provincia
          <select
            value={provincia}
            onChange={(e) => {
              setProvincia(e.target.value)
              setTodas(false)
            }}
            className={campo}
          >
            <option value="">Todo el país</option>
            {PROVINCIAS.map((p) => (
              <option key={p} value={p}>
                {provinciaNombre(p)}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm text-zinc-400">
          Mercado
          <select
            value={destino}
            onChange={(e) => {
              setDestino(e.target.value)
              setTodas(false)
            }}
            className={campo}
          >
            <option value="">Cualquiera</option>
            {destinos.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </label>
      </div>

      <p className="mt-4 text-sm text-zinc-200" aria-live="polite">
        {!provincia
          ? `${cuantas} en todo el país que ${n === 1 ? 'faena vacunos y está habilitada' : 'faenan vacunos y están habilitadas'}${para}.`
          : r.enLaProvincia
            ? `${cuantas} en ${provinciaNombre(provincia)} que ${n === 1 ? 'faena vacunos y está habilitada' : 'faenan vacunos y están habilitadas'}${para}.`
            : `En ${provinciaNombre(provincia)} no encontramos plantas que faenen vacunos y estén habilitadas${para}. Lo más cercano: ${cuantas} en ${lugares}.`}
      </p>

      <ul className="mt-2 divide-y divide-terminal-border border-y border-terminal-border">
        {lista.map((p) => (
          <li key={p.nro} className="py-2.5">
            <p className="text-sm text-zinc-100">
              {p.ficha ? (
                <Link href={`/frigorificos/${p.ficha}`} prefetch={false} className="text-accent hover:underline">
                  {nombrePropio(p.nombre)}
                </Link>
              ) : (
                nombrePropio(p.nombre)
              )}
            </p>
            <p className="mt-0.5 text-data text-zinc-400">
              {[p.localidad ? nombrePropio(p.localidad) : '', provinciaNombre(p.provincia)].filter(Boolean).join(', ')} ·
              planta SENASA {p.nro}
            </p>
            <p className="mt-0.5 text-data text-zinc-400">Habilitada para {enLista(p.destinos)}</p>
          </li>
        ))}
      </ul>
      {n > VISIBLES && !todas && (
        <button type="button" onClick={() => setTodas(true)} className="terminal-btn mt-3 min-h-[44px]">
          Ver las {n}
        </button>
      )}
    </div>
  )
}
