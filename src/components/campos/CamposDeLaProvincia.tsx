import Link from 'next/link'
import { createServiceClient } from '@/lib/supabase'
import { fmtHa, fmtUsd, tituloCampo, type Campo } from '@/lib/campos'
import { deLaProvincia } from '@/lib/campos-provincia'

/**
 * Campos publicados en la provincia, en la página de cuánto vale la hectárea.
 * Si no hay ninguno no muestra nada. Cada tarjeta lleva a la ficha, donde la
 * consulta pasa por nosotros (el contacto del dueño no se publica).
 */
export default async function CamposDeLaProvincia({ provincia }: { provincia: string }) {
  const db = createServiceClient()
  if (!db) return null
  const { data } = await db
    .from('campos')
    .select('id, slug, operacion, hectareas, provincia, partido, aptitud, titulo, precio_kg_ha_mes, precio_usd_ha, destacado, published_at')
    .eq('status', 'publicado')
    .order('destacado', { ascending: false })
    .order('published_at', { ascending: false, nullsFirst: false })
    .limit(200)
  const campos = deLaProvincia((data ?? []) as Campo[], provincia).filter((c) => c.slug).slice(0, 6)
  if (campos.length === 0) return null

  return (
    <section className="mb-8">
      <h2 className="text-zinc-200 text-lg font-medium mb-3">Campos publicados en {provincia}</h2>
      <ul className="grid gap-3 sm:grid-cols-2">
        {campos.map((c) => (
          <li key={c.id} className="border border-zinc-800 rounded-lg p-4">
            <Link href={`/campos/${c.slug}`} className="text-zinc-200 hover:text-accent">
              {tituloCampo(c)}
            </Link>
            <p className="text-zinc-500 text-xs mt-1 font-mono">
              {fmtHa(c.hectareas)}
              {c.precio_usd_ha ? ` · ${fmtUsd(c.precio_usd_ha)}/ha` : ''}
              {c.precio_kg_ha_mes ? ` · ${c.precio_kg_ha_mes} kg/ha/mes` : ''}
            </p>
          </li>
        ))}
      </ul>
      <p className="text-zinc-500 text-xs mt-3">
        <Link href="/campos" className="text-accent hover:text-accent-bright">Ver todos los campos</Link>
        {' · '}
        <Link href="/campos/publicar" className="text-accent hover:text-accent-bright">Publicar el tuyo</Link>
      </p>
    </section>
  )
}
