import Link from 'next/link'
import {
  CONDICION_PRO_CONSIGNATARIA,
  CONTACTO_PRO_CONSIGNATARIA,
  FICHA_GRATUITA,
  PRO_CONSIGNATARIA,
  enlaceMuestraPro,
} from '@/lib/pro-consignataria'

/**
 * Los bloques que explican PRO Consignataria (El Corredor con la marca de la firma). Los
 * comparten la portada, /para-consignatarias y /planes, para que el producto se cuente
 * igual en todos lados. Precio, condiciones y contacto salen de lib/pro-consignataria.
 *
 * Nada de esto lleva a un cobro: el único botón es el contacto.
 */

/** Anillo del isotipo (marca v2.0), el mismo trazo que SiteFooter. No se importa de
    lib/og/brand porque ese módulo lee archivos y no entra en un componente de cliente. */
const ISO_RING = 'M 413.61 379.14 A 200 200 0 1 1 367.83 90.17 L 321.98 158.17 A 118 118 0 1 0 348.99 328.66 Z'

const BTN = 'inline-flex items-center justify-center rounded-lg px-5 py-3 text-base font-semibold transition-colors'
const BTN_PRIMARIO = `${BTN} bg-accent text-white oscuro:text-zinc-950 hover:bg-accent-bright`
const BTN_SECUNDARIO = `${BTN} border border-terminal-border-light bg-terminal-panel font-medium text-ink hover:border-accent hover:text-accent`

/** El botón del producto: abre un correo a agro@. `firma` va en el asunto. */
export function BotonMuestra({ firma, texto = 'Ver una muestra', className = '' }: { firma?: string; texto?: string; className?: string }) {
  return (
    <a href={enlaceMuestraPro(firma)} className={`${BTN_PRIMARIO} ${className}`}>
      {texto}
    </a>
  )
}

/* Las tapas son una ilustración impresa: no cambian con el tema, por eso los colores
   fijos (negro de la marca y un verde cualquiera para "tu firma"). */
function Tapa({ propia, titulo, mes, items, className }: { propia?: boolean; titulo: string; mes: string; items: string[]; className: string }) {
  return (
    <div className={`flex flex-col rounded-md p-4 text-white shadow-xl sm:p-6 ${propia ? 'bg-emerald-950' : 'bg-black'} ${className}`}>
      {propia ? (
        <span className="self-start rounded border border-dashed border-white/60 px-3 py-2 text-xs font-semibold sm:text-sm">Tu logo</span>
      ) : (
        <span className="flex items-center gap-2 text-xxs font-medium sm:text-xs">
          <svg viewBox="0 0 512 512" className="h-5 w-5 shrink-0" aria-hidden="true">
            <path d={ISO_RING} className="fill-white" />
            <rect x="379.7" y="168.1" width="118" height="118" className="fill-sky-400" />
          </svg>
          consignatarias.com.ar
        </span>
      )}
      <p className="mt-6 text-lg font-semibold leading-tight tracking-tight sm:mt-8 sm:text-2xl">{titulo}</p>
      <p className="mt-2 text-xs text-white/75">{mes}</p>
      <ul className="mt-auto pt-10 text-xxs text-white/90 sm:text-xs">
        {items.map((i) => (
          <li key={i} className="border-t border-white/20 py-1.5 sm:py-2">{i}</li>
        ))}
      </ul>
    </div>
  )
}

function TapasInforme({ mes }: { mes: string }) {
  return (
    <div
      role="img"
      aria-label="Dos tapas: la de El Corredor de consignatarias.com.ar y la del informe con el logo y los colores de una firma"
      className="relative mx-auto h-[22rem] w-full max-w-sm sm:h-[28rem] sm:max-w-lg"
    >
      <Tapa className="absolute left-0 top-0 h-[85%] w-[56%]" titulo="El Corredor" mes={mes} items={['Precio por categoría y peso', 'El novillo en dólares', 'Exportaciones y faena', 'Calendario de remates']} />
      <Tapa propia className="absolute bottom-0 right-0 h-[88%] w-[56%]" titulo="Informe mensual del mercado ganadero" mes={mes} items={['Precio por categoría y peso', 'Cómo viene para la época', 'Tres números del mes', 'Los remates de tu firma']} />
    </div>
  )
}

export function HeroCorredorMarca({ mes, firma }: { mes: string; firma?: string }) {
  return (
    <section className="mx-auto grid max-w-6xl gap-12 px-4 pb-16 pt-10 sm:px-6 sm:pt-14 lg:grid-cols-[1.05fr_1fr] lg:items-center lg:pb-24">
      <div>
        {firma && <p className="mb-3 text-sm font-medium text-accent">Para {firma}</p>}
        <h1 className="text-[2rem] font-semibold leading-[1.08] tracking-tight text-ink text-balance sm:text-5xl">
          Un informe mensual del mercado ganadero con la marca de tu consignataria
        </h1>
        <p className="mt-5 max-w-xl text-lg leading-relaxed text-zinc-400">
          Dos hojas listas para mandar por WhatsApp, con tu logo y tu contacto. Nosotros juntamos los datos y las armamos
          todos los meses.
        </p>
        <p className="mt-5 text-base text-ink">
          <strong className="font-semibold">{PRO_CONSIGNATARIA.subtitulo}.</strong> {CONDICION_PRO_CONSIGNATARIA}.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <BotonMuestra firma={firma} />
          <a href="#corredor" className={BTN_SECUNDARIO}>Ver qué trae</a>
        </div>
      </div>
      <TapasInforme mes={mes} />
    </section>
  )
}

/* Posiciones del esquema, en % del ancho: no son precios y el dibujo lo dice. */
const ESQUEMA: [string, number, number, number][] = [
  ['Novillito', 42, 87, 69],
  ['Novillo', 38, 77, 61],
  ['Vaquillona', 32, 86, 61],
  ['Vaca', 9, 41, 22],
  ['Toro', 18, 45, 33],
  ['MEJ', 33, 71, 54],
]

function EsquemaHoja({ mes }: { mes: string }) {
  return (
    <figure className="rounded-lg border border-terminal-border bg-terminal-panel p-5 claro:shadow-panel sm:p-7">
      <div className="flex items-center justify-between border-b-2 border-emerald-900 pb-3 oscuro:border-emerald-600">
        <span className="rounded border border-dashed border-zinc-500 px-2.5 py-1 text-xs font-semibold text-ink">Tu logo</span>
        <span className="text-xs text-zinc-500">{mes}</span>
      </div>
      <p className="mt-5 text-base font-semibold text-ink">Precio por categoría y peso</p>
      <ul className="mt-4 space-y-4" aria-hidden="true">
        {ESQUEMA.map(([nombre, desde, hasta, medio]) => (
          <li key={nombre} className="grid grid-cols-[5.5rem_1fr] items-center gap-3">
            <span className="text-sm text-zinc-300">{nombre}</span>
            <span className="relative h-3 rounded-full bg-zinc-900">
              <span className="absolute inset-y-0 rounded-full bg-emerald-900/30 oscuro:bg-emerald-500/30" style={{ left: `${desde}%`, width: `${hasta - desde}%` }} />
              <span className="absolute top-0 h-3 w-3 -translate-x-1/2 rounded-full bg-emerald-900 oscuro:bg-emerald-500" style={{ left: `${medio}%` }} />
            </span>
          </li>
        ))}
      </ul>
      <figcaption className="mt-6 text-xs leading-relaxed text-zinc-500">
        Esquema de una página, sin datos. La barra muestra entre qué precios se vendió cada categoría y el punto, el valor
        del medio.
      </figcaption>
    </figure>
  )
}

const CONTENIDO: [string, string][] = [
  ['Precios por categoría', 'Entre qué valores se vendió cada categoría y cada rango de peso en el Mercado Agroganadero de Cañuelas.'],
  ['La época del año', 'Si el precio del mes está alto o bajo para lo que suele pasar en esta época.'],
  ['Tres números del mes', 'Los tres datos para comentar con un cliente, cada uno explicado en una frase.'],
  ['Tus remates', 'Solo los de tu firma, con fecha y lugar.'],
  ['El informe completo, de respaldo', 'El Corredor: el novillo en dólares, la comparación con Estados Unidos y Uruguay, faena, exportaciones, tierra y clima.'],
]

const H2 = 'text-3xl font-semibold tracking-tight text-ink text-balance sm:text-4xl'
const BAJADA = 'mt-4 max-w-2xl text-lg leading-relaxed text-zinc-400'

export function QueRecibeTuCliente({ mes, mesCorto }: { mes: string; mesCorto: string }) {
  return (
    <section id="corredor" className="mx-auto max-w-6xl scroll-mt-28 px-4 py-14 sm:px-6">
      <h2 className={H2}>Qué recibe tu cliente</h2>
      <p className={BAJADA}>
        Dos hojas con lo que más se pregunta. El informe completo queda como respaldo, con la fuente y la fecha de cada
        dato.
      </p>
      <div className="mt-8 grid gap-10 lg:grid-cols-2 lg:items-start">
        <EsquemaHoja mes={mes} />
        <dl className="divide-y divide-terminal-border border-y border-terminal-border">
          {CONTENIDO.map(([t, d]) => (
            <div key={t} className="py-4">
              <dt className="text-base font-semibold text-ink">{t}</dt>
              <dd className="mt-1 text-base leading-relaxed text-zinc-400">{d}</dd>
            </div>
          ))}
        </dl>
      </div>
      <p className="mt-6">
        <Link href="/el-corredor" className="text-base font-medium text-accent hover:text-accent-bright hover:underline">
          Leer la edición de {mesCorto} con nuestra marca
        </Link>
      </p>
    </section>
  )
}

const REPARTO: [string, string, string][] = [
  ['Al empezar', 'Ponemos tu logo, tus colores y tu contacto, y te mostramos la primera edición.', 'Manda el logo y aprueba la edición.'],
  ['Cada mes', 'Actualizamos los datos, revisamos el informe y te pasamos el PDF.', 'Lo manda por WhatsApp o por correo a su propia lista.'],
  ['Los contactos', 'No te pedimos la lista de clientes.', 'La lista sigue siendo de la firma.'],
]

export function QuienHaceCadaCosa() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
      <h2 className={H2}>Quién hace cada cosa</h2>
      <div className="mt-8 overflow-hidden rounded-lg border border-terminal-border bg-terminal-panel claro:shadow-panel">
        {/* En el teléfono cada fila se apila: una tabla de tres columnas no entra en 390 px. */}
        <table className="block w-full text-left text-base sm:table">
          <thead className="hidden sm:table-header-group">
            <tr className="border-b border-terminal-border text-ink">
              <td className="w-1/5 px-5 py-4" />
              <th scope="col" className="px-5 py-4 font-semibold">Nosotros</th>
              <th scope="col" className="px-5 py-4 font-semibold">Tu firma</th>
            </tr>
          </thead>
          <tbody className="block divide-y divide-terminal-border sm:table-row-group">
            {REPARTO.map(([cuando, nosotros, firma]) => (
              <tr key={cuando} className="block px-5 py-4 align-top sm:table-row sm:p-0">
                <th scope="row" className="block font-semibold text-ink sm:table-cell sm:px-5 sm:py-4">{cuando}</th>
                <td className="mt-2 block text-zinc-300 sm:mt-0 sm:table-cell sm:px-5 sm:py-4">
                  <span className="font-medium text-ink sm:hidden">Nosotros: </span>{nosotros}
                </td>
                <td className="mt-1 block text-zinc-300 sm:mt-0 sm:table-cell sm:px-5 sm:py-4">
                  <span className="font-medium text-ink sm:hidden">Tu firma: </span>{firma}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export function ContactoMuestra({ firma }: { firma?: string }) {
  return (
    <section id="contacto" className="scroll-mt-28 border-y border-terminal-border bg-terminal-panel">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-14 sm:px-6 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className={H2}>Te mostramos una edición terminada</h2>
          <p className="mt-3 text-lg text-zinc-400">Es de una firma inventada, para que veas cómo queda. Verla no se cobra.</p>
        </div>
        <BotonMuestra firma={firma} texto={`Escribir a ${CONTACTO_PRO_CONSIGNATARIA}`} className="shrink-0" />
      </div>
    </section>
  )
}

export const FAQ_PRO = [
  {
    question: '¿El informe sale a nombre de mi firma?',
    answer: 'Sí: el logo, los colores y el contacto son los tuyos. Los datos llevan la cita de su fuente, para que cualquiera pueda verificarlos.',
  },
  {
    question: '¿Me va a traer clientes nuevos?',
    answer: 'No lo prometemos. Sirve para estar presente con los clientes que tu firma ya tiene.',
  },
  {
    question: '¿Cuánto cuesta y cómo se contrata?',
    answer: `${CONDICION_PRO_CONSIGNATARIA}. No se paga por internet: escribinos a ${CONTACTO_PRO_CONSIGNATARIA}, te mostramos una edición y, si te sirve, armamos la primera con tu marca.`,
  },
]

/** Lo que la firma usa gratis con su ficha reclamada: no es parte de PRO y no la apura. */
export function FichaGratuita() {
  return (
    <section id="ficha-gratuita" className="mx-auto max-w-6xl scroll-mt-28 px-4 py-14 sm:px-6">
      <h2 className={H2}>Tu ficha en el sitio sigue siendo gratis</h2>
      <p className={BAJADA}>No hace falta contratar nada: alcanza con reclamar la ficha de tu firma.</p>
      <ul className="mt-8 grid gap-x-10 border-t border-terminal-border sm:grid-cols-2">
        {FICHA_GRATUITA.map((f) => (
          <li key={f} className="border-b border-terminal-border py-3 text-base text-zinc-300">{f}</li>
        ))}
      </ul>
      <p className="mt-6">
        <Link href="/consignatarias" className="text-base font-medium text-accent hover:text-accent-bright hover:underline">
          Buscar mi firma en el directorio
        </Link>
      </p>
    </section>
  )
}
