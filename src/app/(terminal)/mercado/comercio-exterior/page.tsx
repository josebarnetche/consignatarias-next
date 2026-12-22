import { Metadata } from 'next'
import Link from 'next/link'
import Breadcrumb from '@/components/ui/Breadcrumb'
import FaqList from '@/components/seo/FaqList'
import { DatasetSchema, FAQPageSchema } from '@/components/seo/JsonLd'
import {
  FUENTE_INDEC,
  JAPON_RESERVADO,
  nombreMes,
  resumenExportaciones,
  type FilaDestino,
} from '@/lib/comercio-exterior/exportaciones'
import { CUPO_CHINA, CUPOS_LEIDOS, OTROS_CUPOS, ultimoAvisoChina, type Fuente } from '@/lib/comercio-exterior/cupos'
import { novedades } from '@/lib/comercio-exterior/novedades'
import { fuentesPorDestino, plantasCompradoras, plantasPorProvincia } from '@/lib/comercio-exterior/compradoras'
import { DESTINOS, FECHA_BASE, PROVINCIAS_NEA, fechaGuion } from '@/lib/comercio-exterior/plantas-habilitadas'
import { getRealToday, provinciaNombre } from '@/lib/ui/tokens'
import BuscadorPlantas from './BuscadorPlantas'

// Una vez por día: el cupo chino cambia de año el 1 de enero y las novedades tienen fecha.
export const revalidate = 86400

const PAGINA = 'https://www.consignatarias.com.ar/mercado/comercio-exterior'
const exp = resumenExportaciones()
const plantas = plantasCompradoras()
const provincias = plantasPorProvincia(plantas)

const n0 = (n: number) => n.toLocaleString('es-AR', { maximumFractionDigits: 0, useGrouping: 'always' })
const signo = (n: number) => `${Math.round(n) > 0 ? '+' : Math.round(n) < 0 ? '−' : ''}${n0(Math.abs(n))} %`
/** «6 % más que un año antes» / «casi lo mismo que un año antes». */
const contra = (n: number | null) =>
  n === null
    ? 'sin dato para comparar con un año antes'
    : Math.round(n) === 0
      ? 'casi lo mismo que un año antes'
      : `${n0(Math.abs(n))} % ${n > 0 ? 'más' : 'menos'} que un año antes`

const mes = nombreMes(exp.mes)
const tramo = exp.mes === 1 ? `En enero de ${exp.anio}` : `Entre enero y ${mes} de ${exp.anio}`
const china = exp.filas.find((f) => f.id === 'china')!
const neaSinPlantas = PROVINCIAS_NEA.every((p) => !plantas.some((x) => x.provincia === p))

const TITULO = 'Exportación de carne vacuna: destinos, cupos y plantas'
const DESCRIPCION = `Cuánta carne vacuna exporta la Argentina y a qué países (INDEC, ${mes} de ${exp.anio}), cómo va el cupo de China y qué plantas habilitadas hay cerca de tu campo.`

export const metadata: Metadata = {
  title: TITULO,
  description: DESCRIPCION,
  alternates: { canonical: PAGINA },
  openGraph: {
    images: [{ url: '/og-mercado.png', width: 1200, height: 630 }],
    title: TITULO,
    description: DESCRIPCION,
    url: PAGINA,
    type: 'website',
  },
}

const CORTOS: Record<string, string> = {
  'Unión Europea': 'Europa',
  'Estados Unidos': 'EE. UU.',
  'Arabia Saudita': 'Arabia',
}

function Fuentes({ fuentes, leido }: { fuentes: Fuente[]; leido: string }) {
  return (
    <p className="mt-3 text-xxs leading-relaxed text-zinc-500">
      Fuente:{' '}
      {fuentes.map((f, i) => (
        <span key={f.url}>
          {i > 0 ? ' · ' : ''}
          <a href={f.url} target="_blank" rel="noopener noreferrer" className="underline hover:text-accent">
            {f.nombre}
          </a>
        </span>
      ))}
      . Leído el {fechaGuion(leido)}.
    </p>
  )
}

function Cantidad({ t, usd, v }: { t: number; usd: number; v: number | null }) {
  // Un cero puede ser dato reservado: no se muestra como cero.
  if (t === 0) return <span className="text-zinc-500">sin cifra</span>
  return (
    <>
      <span className="block text-zinc-100">{n0(t)} t</span>
      <span className="block text-zinc-400">US$ {n0(usd)} M</span>
      {v !== null && (
        <span className={`block ${Math.round(v) === 0 ? 'text-zinc-400' : v > 0 ? 'text-positive' : 'text-negative'}`}>
          {signo(v)}
        </span>
      )}
    </>
  )
}

function Fila({ f, fuerte = false }: { f: FilaDestino; fuerte?: boolean }) {
  return (
    <tr className="align-top">
      <th scope="row" className={`py-2.5 pr-3 text-left text-zinc-200 ${fuerte ? 'font-semibold' : 'font-medium'}`}>
        {f.nombre}
        {!fuerte && (
          <>
            <span className="mt-1.5 block h-1.5 max-w-[160px] rounded-full bg-terminal-border" aria-hidden="true">
              <span className="block h-full rounded-full bg-accent" style={{ width: `${Math.max(f.parte, 1)}%` }} />
            </span>
            <span className="mt-1 block text-xxs font-normal text-zinc-500">{n0(f.parte)} % de lo que va del año</span>
          </>
        )}
      </th>
      <td className="py-2.5 pl-2 text-right tabular-nums">
        <Cantidad t={f.mesT} usd={f.mesUsdM} v={f.mesVar} />
      </td>
      <td className="py-2.5 pl-2 text-right tabular-nums">
        <Cantidad t={f.acumT} usd={f.acumUsdM} v={f.acumVar} />
      </td>
    </tr>
  )
}

export default function ComercioExteriorPage() {
  const hoy = getRealToday()
  const anio = Number(hoy.slice(0, 4))
  const cupo = CUPO_CHINA.toneladas[anio]
  const proximo = CUPO_CHINA.toneladas[anio + 1]
  const aviso = ultimoAvisoChina(anio)

  const avance = aviso
    ? `Al ${fechaGuion(aviso.alcanzado)} la carne argentina había llegado al ${aviso.umbral} % del cupo chino de ${anio}.`
    : `Todavía no leímos un aviso oficial de avance del cupo chino de ${anio}.`

  const lecturas = [
    {
      dato: `${tramo} salieron ${n0(exp.total.acumT)} toneladas, ${contra(exp.total.acumVar)}.`,
      significa:
        (exp.total.acumVar ?? 0) > 0
          ? 'Sale más carne, y esa demanda compite con el consumo interno por la misma hacienda.'
          : 'Sale menos carne: pesa más lo que pueda pagar el consumo interno.',
    },
    {
      dato: `China se llevó ${n0(china.parte)} de cada 100 toneladas.`,
      significa:
        'Un cambio en China se siente más que uno en cualquier otro destino. Preguntá para qué mercado compra tu frigorífico.',
    },
    ...(cupo
      ? [
          {
            dato: `${avance} El tope del año es de ${n0(cupo)} toneladas.`,
            significa: `Si se completa, la carne que entre después paga ${CUPO_CHINA.recargo} % más de arancel.${
              proximo ? ` El 1 de enero arranca otro cupo, de ${n0(proximo)} toneladas.` : ''
            }`,
          },
        ]
      : []),
    ...(neaSinPlantas
      ? [
          {
            dato: 'En Corrientes, Chaco, Formosa y Misiones no encontramos plantas que faenen vacunos habilitadas para estos mercados.',
            significa: 'Tu hacienda tiene que viajar a otra provincia. Elegí la tuya en el buscador de abajo para ver las plantas más cercanas, y sumá el flete a la cuenta.',
          },
        ]
      : []),
  ]

  const faqs = [
    {
      question: '¿A qué países exporta carne vacuna la Argentina?',
      answer: `${tramo} los principales destinos fueron ${exp.filas
        .filter((f) => f.id !== 'otros' && f.id !== 'reservado')
        .map((f) => `${f.nombre} (${n0(f.parte)} %)`)
        .join(', ')}, medidos en toneladas de carne enfriada y congelada, según el INDEC.`,
    },
    {
      question: '¿Qué pasa si se completa el cupo de China?',
      answer: `La carne que entra desde el tercer día después de completarse paga ${CUPO_CHINA.recargo} % más de arancel. ${avance} Lo que no se usa en un año no pasa al siguiente.`,
    },
    {
      question: '¿Que una planta esté habilitada quiere decir que está exportando?',
      answer:
        'No. Quiere decir que ese país le permite vender. No hay una fuente pública que muestre cuánto embarca cada planta: preguntale directamente qué categoría y qué peso está comprando.',
    },
    {
      question: '¿Hay plantas habilitadas para exportar en el NEA?',
      answer: neaSinPlantas
        ? `En las seis listas que relevamos no encontramos plantas de Corrientes, Chaco, Formosa ni Misiones que faenen vacunos (lectura del ${fechaGuion(FECHA_BASE)}). El buscador de esta página muestra las más cercanas.`
        : 'Sí. Elegí tu provincia en el buscador de esta página para verlas.',
    },
  ]

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <DatasetSchema
        name={`Exportaciones argentinas de carne vacuna por destino, ${mes} de ${exp.anio}`}
        description="Toneladas (peso producto) y dólares FOB de carne vacuna enfriada y congelada exportada por la Argentina, por país de destino. Datos del INDEC, del mes y acumulados del año."
        url={PAGINA}
        keywords={['exportación de carne vacuna', 'carne argentina a China', 'destinos de exportación', 'INDEC']}
        license={null}
        fuente={{ name: 'INDEC', url: FUENTE_INDEC.url }}
        dateModified={FUENTE_INDEC.leido}
        variableMeasured={{
          name: 'Exportaciones de carne vacuna, peso producto',
          unitText: 'toneladas',
          value: Math.round(exp.total.mesT),
          observationDate: exp.periodo,
        }}
        temporalCoverage={`${exp.anio - 1}-01/${exp.periodo}`}
      />
      <FAQPageSchema items={faqs} />
      <Breadcrumb items={[{ name: 'Mercado', href: '/mercado' }, { name: 'Comercio exterior' }]} />

      <header className="mt-4">
        <h1 className="text-balance text-2xl font-semibold text-ink sm:text-3xl">
          Exportación de carne vacuna: qué pasa afuera y qué significa para tu hacienda
        </h1>
        <nav aria-label="En esta página" className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
          <a href="#plantas" className="text-accent hover:underline">Plantas cerca de tu campo</a>
          <a href="#novedades" className="text-accent hover:underline">Novedades</a>
          <a href="#volumenes" className="text-accent hover:underline">Cuánto se exporta</a>
          <a href="#cupos" className="text-accent hover:underline">Cupos</a>
        </nav>
      </header>

      <section aria-labelledby="t-minuto" className="terminal-panel mt-6">
        <h2 id="t-minuto" className="px-panel pt-4 text-lg font-semibold text-ink">En un minuto</h2>
        <ul className="divide-y divide-terminal-border px-panel pb-2">
          {lecturas.map((l) => (
            <li key={l.dato} className="py-3">
              <p className="font-medium text-zinc-100">{l.dato}</p>
              <p className="mt-1 text-sm leading-relaxed text-zinc-400">{l.significa}</p>
            </li>
          ))}
        </ul>
        <p className="px-panel pb-4 text-xxs text-zinc-500">
          Fuentes: INDEC, Ministerio de Comercio de China y listas oficiales de cada país. El detalle y los enlaces, más
          abajo.
        </p>
      </section>

      <section id="plantas" aria-labelledby="t-plantas" className="mt-10 scroll-mt-24">
        <h2 id="t-plantas" className="text-lg font-semibold text-ink">Plantas habilitadas cerca de tu campo</h2>
        <p className="mb-4 mt-1 text-sm leading-relaxed text-zinc-400">
          Frigoríficos que faenan vacunos y figuran habilitados en las listas oficiales de otros países. Habilitada no
          quiere decir que esté exportando ni comprando hoy: llamá y preguntá.
        </p>
        <BuscadorPlantas plantas={plantas} destinos={[...DESTINOS]} />
        <p className="mt-3 text-xxs leading-relaxed text-zinc-500">
          La cercanía es por límite entre provincias, no por kilómetros: en camión puede convenirte otra. El orden es por
          provincia y número de planta; nadie paga por figurar.
        </p>

        <h3 className="mt-6 text-base font-semibold text-ink">Cuántas hay por provincia</h3>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full text-xxs tabular-nums sm:text-data">
            <thead>
              <tr className="border-b border-terminal-border text-zinc-500">
                <th scope="col" className="py-2 pr-2 text-left font-medium">Provincia</th>
                <th scope="col" className="px-0.5 py-2 text-right font-medium sm:px-2">Total</th>
                {DESTINOS.map((d) => (
                  <th key={d} scope="col" className="whitespace-nowrap px-0.5 py-2 text-right font-medium sm:px-2">{CORTOS[d] ?? d}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-terminal-border">
              {provincias.map((p) => (
                <tr key={p.provincia}>
                  <th scope="row" className="py-2 pr-2 text-left font-medium text-zinc-200">
                    {provinciaNombre(p.provincia)}
                  </th>
                  <td className="px-0.5 py-2 text-right text-zinc-100 sm:px-2">{p.total}</td>
                  {DESTINOS.map((d) => (
                    <td key={d} className="px-0.5 py-2 text-right text-zinc-300 sm:px-2">{p.porDestino[d] || '–'}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xxs leading-relaxed text-zinc-500">
          Una planta puede estar en varios mercados. En las provincias que no aparecen no encontramos plantas en estas
          listas. Fuentes:{' '}
          {fuentesPorDestino().map((f, i) => (
            <span key={f.destino}>
              {i > 0 ? ' · ' : ''}
              <a href={f.url} target="_blank" rel="noopener noreferrer" className="underline hover:text-accent">
                {f.destino}
              </a>
              {f.enLinea ? ` (registro en línea, leído el ${fechaGuion(f.fecha)})` : ` (lista del ${fechaGuion(f.fecha)})`}
            </span>
          ))}
          . La faena de vacunos sale del padrón de SENASA.
        </p>
      </section>

      <section id="novedades" aria-labelledby="t-novedades" className="mt-10 scroll-mt-24">
        <h2 id="t-novedades" className="text-lg font-semibold text-ink">Novedades</h2>
        <div className="mt-3 space-y-4">
          {novedades().map((f) => (
            <article key={f.id} id={f.id} className="terminal-panel scroll-mt-24 px-panel py-4">
              <p className="text-xxs text-zinc-500">
                {f.mercado} · {f.fecha > hoy ? 'rige desde el ' : ''}
                <time dateTime={f.fecha}>{fechaGuion(f.fecha)}</time>
              </p>
              <h3 className="mt-1 text-base font-semibold text-ink">{f.titulo}</h3>
              <dl className="mt-2 space-y-2 text-sm leading-relaxed">
                <div>
                  <dt className="font-medium text-zinc-200">Qué cambió</dt>
                  <dd className="text-zinc-400">{f.queCambio}</dd>
                </div>
                <div>
                  <dt className="font-medium text-zinc-200">A quién le toca</dt>
                  <dd className="text-zinc-400">{f.aQuienLeToca}</dd>
                </div>
                <div>
                  <dt className="font-medium text-zinc-200">Qué conviene mirar</dt>
                  <dd className="text-zinc-400">{f.queMirar}</dd>
                </div>
              </dl>
              <Fuentes fuentes={f.fuentes} leido={f.leido} />
            </article>
          ))}
        </div>
      </section>

      <section id="volumenes" aria-labelledby="t-volumenes" className="mt-10 scroll-mt-24">
        <h2 id="t-volumenes" className="text-lg font-semibold text-ink">Cuánto se exporta y a dónde</h2>
        <p className="mt-1 text-sm leading-relaxed text-zinc-400">
          Carne vacuna enfriada y congelada que salió del país. El porcentaje con signo compara las toneladas con el mismo
          período del año anterior.
        </p>
        <table className="mt-3 w-full text-data">
          <thead>
            <tr className="border-b border-terminal-border text-zinc-500">
              <th scope="col" className="py-2 pr-3 text-left font-medium">Destino</th>
              <th scope="col" className="py-2 pl-2 text-right font-medium">
                {mes.charAt(0).toUpperCase() + mes.slice(1)} {exp.anio}
              </th>
              <th scope="col" className="py-2 pl-2 text-right font-medium">
                {exp.mes === 1 ? 'En el año' : `Enero a ${mes}`}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-terminal-border">
            {exp.filas.map((f) => (
              <Fila key={f.id} f={f} />
            ))}
            <Fila f={exp.total} fuerte />
          </tbody>
        </table>
        <div className="mt-3 space-y-2 text-sm leading-relaxed text-zinc-400">
          <p>
            En promedio, cada tonelada salió a US$ {n0(exp.usdTonelada)} en lo que va del año, {contra(exp.usdToneladaVar)}.
            Ese promedio también cambia según los cortes y los huesos que se manden: no es el precio de tu novillo.
          </p>
          <p>
            Es el peso del producto embarcado, huesos incluidos, no carne en gancho. «Reservado» es lo que el INDEC no
            abre por país, por secreto estadístico. {JAPON_RESERVADO}
          </p>
        </div>
        <Fuentes
          fuentes={[{ nombre: `${FUENTE_INDEC.nombre}, datos a ${mes} de ${exp.anio}`, url: FUENTE_INDEC.url }]}
          leido={FUENTE_INDEC.leido}
        />
      </section>

      <section id="cupos" aria-labelledby="t-cupos" className="mt-10 scroll-mt-24">
        <h2 id="t-cupos" className="text-lg font-semibold text-ink">Cupos: cuánto deja entrar cada mercado</h2>
        {cupo && (
          <div className="terminal-panel mt-3 px-panel py-4">
            <h3 className="text-base font-semibold text-ink">China, {anio}</h3>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-ink">{n0(cupo)} t</p>
            {aviso && (
              <div className="mt-3 h-2 rounded-full bg-terminal-border" aria-hidden="true">
                <div className="h-full rounded-full bg-accent" style={{ width: `${aviso.umbral}%` }} />
              </div>
            )}
            <p className="mt-2 text-sm leading-relaxed text-zinc-400">
              {avance}
              {aviso
                ? ` Es el último aviso que leímos, publicado el ${fechaGuion(aviso.publicado)}; hoy puede ser más.`
                : ''}{' '}
              Desde el tercer día después de completarse, la carne que entra paga {CUPO_CHINA.recargo} % más de arancel.
              {proximo ? ` Para ${anio + 1} el cupo es de ${n0(proximo)} toneladas, y lo que sobre no se suma.` : ''}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-zinc-400">
              No lo compares con la tabla de arriba: China cuenta lo que entra a sus puertos y el INDEC, lo que sale de los
              nuestros.
            </p>
            <Fuentes fuentes={[...(aviso ? [aviso.fuente] : []), CUPO_CHINA.fuente]} leido={CUPOS_LEIDOS} />
          </div>
        )}
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {OTROS_CUPOS.map((c) => (
            <div key={c.id} className="terminal-panel px-panel py-4">
              <h3 className="text-base font-semibold text-ink">{c.titulo}</h3>
              <p className="mt-1 text-xl font-semibold tabular-nums text-ink">{c.cifra}</p>
              <p className="text-data text-zinc-500">{c.periodo}</p>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">{c.detalle}</p>
              <Fuentes fuentes={c.fuentes} leido={CUPOS_LEIDOS} />
            </div>
          ))}
        </div>
      </section>

      <FaqList items={faqs} className="mt-10" />

      <nav aria-label="Seguir leyendo" className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-sm">
        <Link href="/valuar-hacienda" className="text-accent hover:underline">Cuánto vale tu hacienda hoy</Link>
        <Link href="/mercado/internacional" className="text-accent hover:underline">El novillo argentino y Chicago</Link>
        <Link href="/frigorificos" className="text-accent hover:underline">Todos los frigoríficos</Link>
      </nav>
    </div>
  )
}
