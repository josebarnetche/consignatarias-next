import Image from 'next/image'
import Link from 'next/link'
import {
  CONTACTO_PRO_CONSIGNATARIA,
  FICHA_GRATUITA,
  PRECIO_PRO_CONSIGNATARIA,
  PRO_CONSIGNATARIA,
  enlaceMuestraPro,
} from '@/lib/pro-consignataria'

/**
 * La portada de la consignataria (14-12-2026), como un archivo de Figma: lienzo con
 * grilla de puntos, frames con su nombre, manijas de selección y cursores (clases
 * .lienzo-puntos, .frame, .cursor-mp de globals.css; ver .impeccable.md).
 *
 * Las hojas son el producto dibujado con DATOS REALES del sitio: las bandas del Valor de
 * Referencia (vr-bandas.json, se renuevan solas) y el INMAG y el dólar del día. Lo único
 * fijo es el desvío típico por mes, que sale del informe y cambia poco (ver ESTACIONAL).
 *
 * El papel es una ilustración impresa: no cambia con el tema. Por eso usa la paleta fija
 * de Tailwind (white, stone, emerald), nunca zinc, que en este sitio se invierte.
 */

export interface BandaHoja {
  categoria: string
  p10: number
  mediana: number
  p90: number
}

export interface DatosPortada {
  /** "noviembre de 2026": la última edición publicada. */
  mes: string
  /** Bandas de los últimos 30 días, de mayor a menor volumen. */
  bandas: BandaHoja[]
  /** Fecha del último lote de la ventana, "11/12/2026". */
  fechaBandas: string
  lotes: number
  inmag: number
  usdBlue: number
  /** Fecha del INMAG y el dólar, "14/12/2026". */
  fechaDia: string
  ediciones: { etiqueta: string; tapa: string; pdf: string }[]
}

/* Desvío típico de cada mes contra la media de 12 meses, Índice Novillo al dólar oficial,
   2015–2026 (El Corredor de noviembre de 2026, página 7). Se mueve poco de un año a otro;
   revisarlo cuando cambie la página de estacionalidad del informe. */
const ESTACIONAL = [-4, 7, 9, 6, 2, 0, 1, 0, -8, -10, -5, 1]
const MESES = ['E', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D']

const n = (v: number, d = 0) => v.toLocaleString('es-AR', { minimumFractionDigits: d, maximumFractionDigits: d })

const BTN = 'inline-flex items-center justify-center rounded-lg px-5 py-3 text-base font-semibold transition-colors'
const BTN_PRIMARIO = `${BTN} bg-accent text-white oscuro:text-zinc-950 hover:bg-accent-bright`
const BTN_SECUNDARIO = `${BTN} border border-terminal-border-light bg-terminal-panel font-medium text-ink hover:border-accent hover:text-accent`
const EYEBROW = 'text-sm font-medium text-accent'
const H2 = 'mt-2 text-3xl font-semibold tracking-tight text-ink text-balance sm:text-[2.5rem] sm:leading-[1.1]'
const BAJADA = 'mt-4 max-w-2xl text-lg leading-relaxed text-zinc-400'

function Frame({ nombre, activo, className = '', children }: { nombre: string; activo?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <div className={`frame ${activo ? 'frame-activo' : ''} ${className}`}>
      <span className="frame-nombre">{nombre}</span>
      {children}
      <span className="frame-sel" aria-hidden="true"><i /><i /><i /><i /></span>
    </div>
  )
}

function Cursor({ etiqueta, tono, vars }: { etiqueta: string; tono: string; vars: Record<string, string> }) {
  return (
    <div className="cursor-mp left-0 top-0 hidden md:block" style={vars as React.CSSProperties} aria-hidden="true">
      <svg width="16" height="18" viewBox="0 0 16 18" className={tono.split(' ')[0]}>
        <path d="M1 1l13 7.2-5.6 1.3L5.9 16z" fill="currentColor" stroke="white" strokeWidth="1.2" strokeLinejoin="round" />
      </svg>
      <span className={`cursor-mp-tag text-white ${tono.split(' ')[1]}`}>{etiqueta}</span>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Las dos hojas                                                       */
/* ------------------------------------------------------------------ */

function CabeceraHoja({ mes, logoActivo }: { mes: string; logoActivo?: boolean }) {
  return (
    <div className="flex items-center gap-2 border-b-2 border-emerald-900 pb-2">
      {logoActivo ? (
        <Frame nombre="Tu logo" activo className="rounded-[3px]">
          <span className="grid h-6 w-6 place-items-center rounded-[3px] bg-emerald-900 text-[9px] font-bold text-white">TU</span>
        </Frame>
      ) : (
        <span className="grid h-6 w-6 place-items-center rounded-[3px] bg-emerald-900 text-[9px] font-bold text-white">TU</span>
      )}
      <span className="text-[10px] font-semibold leading-tight text-stone-900">Tu consignataria</span>
      <span className="ml-auto text-[9px] font-medium text-emerald-900">{mes}</span>
    </div>
  )
}

export function HojaPrecios({ d, logoActivo, pins }: { d: DatosPortada; logoActivo?: boolean; pins?: boolean }) {
  const min = Math.min(...d.bandas.map((b) => b.p10)) * 0.92
  const max = Math.max(...d.bandas.map((b) => b.p90)) * 1.02
  const x = (v: number) => ((v - min) / (max - min)) * 100
  return (
    <div className="flex aspect-[210/297] w-full flex-col rounded-[4px] bg-white p-[7%] text-stone-900 shadow-[0_1px_2px_rgb(0_0_0/0.08),0_12px_32px_-12px_rgb(0_0_0/0.35)]">
      <CabeceraHoja mes={d.mes} logoActivo={logoActivo} />
      <p className="relative mt-[8%] text-[15px] font-bold leading-tight tracking-tight">
        Precio por categoría
        {pins && <Pin n={1} className="-left-8 top-0" />}
      </p>
      <p className="mt-1 text-[9px] leading-snug text-stone-500">Entre qué precios se vendió cada categoría en Cañuelas, por kilo vivo.</p>
      <ul className="relative mt-[7%] space-y-[6.5%]">
        {pins && <Pin n={2} className="-right-8 top-0" />}
        {d.bandas.map((b) => (
          <li key={b.categoria} className="grid grid-cols-[4.4rem_1fr] items-center gap-1.5">
            <span className="text-[10px] font-semibold">{b.categoria}</span>
            <span className="relative h-[14px]">
              <span className="absolute inset-x-0 top-1/2 h-px bg-stone-200" />
              <span className="absolute top-[3px] h-2 rounded-full bg-emerald-800/25" style={{ left: `${x(b.p10)}%`, width: `${x(b.p90) - x(b.p10)}%` }} />
              <span className="absolute top-[2px] h-2.5 w-2.5 -translate-x-1/2 rounded-full border-2 border-white bg-emerald-900" style={{ left: `${x(b.mediana)}%` }} />
              <span className="absolute -top-[9px] -translate-x-1/2 text-[8px] font-semibold tabular-nums text-stone-700" style={{ left: `${x(b.mediana)}%` }}>
                ${n(b.mediana)}
              </span>
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-auto border-t border-stone-200 pt-1.5 text-[7.5px] leading-snug text-stone-500">
        Fuente: Mercado Agroganadero, lotes vendidos al {d.fechaBandas}. Barra: del 10 % más barato al 10 % más caro. Punto: el valor del medio.
      </p>
    </div>
  )
}

export function HojaMes({ d, pins }: { d: DatosPortada; pins?: boolean }) {
  const tres: [string, string][] = [
    [`$${n(d.inmag)}`, 'INMAG, el índice del Mercado Agroganadero, por kilo vivo'],
    [`USD ${n(d.inmag / d.usdBlue, 2)}`, 'El mismo kilo al dólar blue'],
    [n(d.lotes), 'Lotes vendidos en Cañuelas en 30 días'],
  ]
  return (
    <div className="flex aspect-[210/297] w-full flex-col rounded-[4px] bg-white p-[7%] text-stone-900 shadow-[0_1px_2px_rgb(0_0_0/0.08),0_12px_32px_-12px_rgb(0_0_0/0.35)]">
      <CabeceraHoja mes={d.mes} />
      <p className="relative mt-[8%] text-[15px] font-bold leading-tight tracking-tight">
        Tres números del mes
        {pins && <Pin n={3} className="-left-8 top-0" />}
      </p>
      <dl className="mt-[5%] grid grid-cols-3 gap-2">
        {tres.map(([v, t]) => (
          <div key={t} className="border-t-2 border-emerald-900 pt-1">
            <dt className="text-[12px] font-bold tabular-nums leading-tight tracking-tight">{v}</dt>
            <dd className="mt-0.5 text-[7.5px] leading-snug text-stone-600">{t}</dd>
          </div>
        ))}
      </dl>
      <p className="relative mt-[9%] text-[11px] font-bold">
        Cómo viene la época del año
        {pins && <Pin n={4} className="-right-8 -top-0.5" />}
      </p>
      <div className="mt-2 flex h-[18%] items-center gap-[3%]" aria-hidden="true">
        {ESTACIONAL.map((v, i) => (
          <span key={i} className="flex h-full flex-1 flex-col items-center">
            <span className="flex w-full flex-1 items-end"><span className={`w-full rounded-t-[1px] ${i === 11 ? 'bg-emerald-900' : 'bg-emerald-800/30'}`} style={{ height: `${Math.max(v, 0) * 9}%` }} /></span>
            <span className="h-px w-full bg-stone-300" />
            <span className="flex w-full flex-1 items-start"><span className={`w-full rounded-b-[1px] ${i === 11 ? 'bg-emerald-900' : 'bg-emerald-800/30'}`} style={{ height: `${Math.max(-v, 0) * 9}%` }} /></span>
            <span className={`text-[7px] ${i === 11 ? 'font-bold text-emerald-900' : 'text-stone-500'}`}>{MESES[i]}</span>
          </span>
        ))}
      </div>
      <p className="relative mt-[8%] text-[11px] font-bold">
        Nuestros próximos remates
        {pins && <Pin n={5} className="-left-8 -top-0.5" />}
      </p>
      <ul className="mt-1.5 divide-y divide-stone-200 border-y border-stone-200" aria-hidden="true">
        {[0.62, 0.48, 0.7].map((w, i) => (
          <li key={i} className="flex items-center gap-2 py-1.5">
            <span className="h-1.5 w-8 rounded-full bg-stone-800/70" />
            <span className="h-1.5 rounded-full bg-stone-300" style={{ width: `${w * 60}%` }} />
          </li>
        ))}
      </ul>
      <p className="mt-auto border-t border-stone-200 pt-1.5 text-[7.5px] leading-snug text-stone-500">
        Fuente: Mercado Agroganadero y dólar blue, al {d.fechaDia}. Época: desvío típico de cada mes, 2015–2026.
      </p>
    </div>
  )
}

/* La hoja se dibuja a 300 px y se achica entera: así la miniatura es la misma hoja, no
   una versión con el texto amontonado. */
function Miniatura({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative aspect-[210/297] w-full overflow-hidden rounded-[2px]">
      <div className="absolute left-0 top-0 w-[300px] origin-top-left scale-[0.36]">{children}</div>
    </div>
  )
}

function Pin({ n: num, className }: { n: number; className: string }) {
  return (
    <span aria-hidden="true" className={`absolute z-10 grid h-5 w-5 place-items-center rounded-full rounded-bl-none bg-accent text-[10px] font-bold text-white shadow-md oscuro:text-zinc-950 ${className}`}>
      {num}
    </span>
  )
}

/* ------------------------------------------------------------------ */
/*  Secciones                                                           */
/* ------------------------------------------------------------------ */

export function HeroLienzo({ d }: { d: DatosPortada }) {
  return (
    <section className="relative overflow-hidden border-b border-terminal-border">
      <div className="lienzo-puntos absolute inset-0 opacity-70" aria-hidden="true" />
      <div className="relative mx-auto grid max-w-6xl gap-14 px-4 pb-16 pt-12 sm:px-6 lg:grid-cols-[1fr_1.05fr] lg:items-center lg:pb-24 lg:pt-20">
        <div>
          <p className={EYEBROW}>PRO Consignataria · {PRO_CONSIGNATARIA.subtitulo}</p>
          <h1 className="mt-3 text-[2.15rem] font-semibold leading-[1.05] tracking-tight text-ink text-balance sm:text-[3.4rem]">
            El informe mensual del mercado, con la marca de tu consignataria
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-zinc-400">
            Todos los meses, dos hojas con los precios de Cañuelas, la época del año y tus próximos remates. Llevan tu logo
            y tu contacto, y las mandás por WhatsApp a tu lista. Nosotros juntamos los datos y las armamos.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a href={enlaceMuestraPro()} className={BTN_PRIMARIO}>Ver una muestra</a>
            <a href="#hoja-por-hoja" className={BTN_SECUNDARIO}>Qué trae cada hoja</a>
          </div>
          <p className="mt-5 text-base text-zinc-400">
            <span className="font-semibold text-ink">{PRECIO_PRO_CONSIGNATARIA} + IVA por mes.</span> Sin permanencia. No se paga por internet.
          </p>
        </div>

        {/* El lienzo: las dos hojas como frames, la primera con el logo seleccionado. */}
        <div className="relative mx-auto w-full max-w-[34rem] pt-6" aria-label={`Las dos hojas del informe de ${d.mes}, con datos reales y el lugar de tu logo`} role="img">
          <div className="grid grid-cols-2 gap-5 sm:gap-7">
            <Frame nombre="Hoja 1 · Precios" className="rounded-[4px] lg:-rotate-[1.5deg]">
              <HojaPrecios d={d} logoActivo />
            </Frame>
            <Frame nombre="Hoja 2 · El mes" className="mt-10 rounded-[4px] lg:rotate-[1.5deg]">
              <HojaMes d={d} />
            </Frame>
          </div>
          <Cursor etiqueta="Tu firma" tono="text-emerald-700 bg-emerald-700" vars={{ '--x0': '40px', '--y0': '70px', '--x1': '120px', '--y1': '40px', '--x2': '330px', '--y2': '140px', '--x3': '200px', '--y3': '300px', '--dur': '16s' }} />
          <Cursor etiqueta="consignatarias.com.ar" tono="text-blue-700 bg-blue-700" vars={{ '--x0': '420px', '--y0': '420px', '--x1': '310px', '--y1': '250px', '--x2': '90px', '--y2': '330px', '--x3': '360px', '--y3': '90px', '--dur': '19s', '--delay': '-6s' }} />
        </div>
      </div>

      {/* La franja de respaldo: todo medido, nada a ojo. */}
      <div className="relative border-t border-terminal-border bg-terminal-panel/80 backdrop-blur-sm">
        <dl className="mx-auto grid max-w-6xl grid-cols-2 gap-y-4 px-4 py-5 text-sm sm:px-6 md:grid-cols-4">
          <Dato v={n(d.lotes)} t="lotes de Cañuelas en las bandas de 30 días" />
          <Dato v={String(d.ediciones.length)} t={`ediciones de El Corredor desde ${d.ediciones.at(-1)?.etiqueta.toLowerCase() ?? ''}`} />
          <Dato v="6" t="fuentes oficiales, citadas con su fecha" />
          <Dato v="0" t="listas de clientes que te pedimos" />
        </dl>
      </div>
    </section>
  )
}

function Dato({ v, t }: { v: string; t: string }) {
  return (
    <div className="pr-4">
      <dt className="text-2xl font-semibold tabular-nums tracking-tight text-ink">{v}</dt>
      <dd className="mt-0.5 leading-snug text-zinc-500">{t}</dd>
    </div>
  )
}

export function ComoLlega({ d }: { d: DatosPortada }) {
  return (
    <section className="mx-auto grid max-w-6xl gap-14 px-4 py-20 sm:px-6 lg:grid-cols-[1fr_1fr] lg:items-center">
      <div className="order-2 lg:order-1">
        <Frame nombre="Así lo recibe tu cliente" className="mx-auto w-full max-w-[19rem] rounded-[2.2rem]">
          <div className="overflow-hidden rounded-[2.2rem] border-[7px] border-stone-900 bg-stone-900 shadow-2xl">
            <div className="flex items-center gap-2.5 bg-emerald-900 px-4 pb-3 pt-5 text-white">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-white/15 text-[10px] font-bold">TU</span>
              <span>
                <span className="block text-sm font-semibold leading-tight">Tu consignataria</span>
                <span className="block text-[11px] text-white/70">en línea</span>
              </span>
            </div>
            <div className="space-y-2 bg-stone-200 px-3 pb-10 pt-4">
              <p className="mx-auto w-fit rounded-md bg-white/80 px-2 py-0.5 text-[10px] text-stone-600">Hoy</p>
              <div className="max-w-[88%] rounded-lg rounded-tl-none bg-white p-2.5 text-[13px] leading-snug text-stone-900 shadow-sm">
                Buen día. Le paso cómo cerró {d.mes.split(' ')[0].toLowerCase()} en Cañuelas y nuestros próximos remates.
                <span className="mt-1 block text-right text-[10px] text-stone-400">8:02</span>
              </div>
              <div className="max-w-[88%] rounded-lg bg-white p-1.5 shadow-sm">
                <div className="grid grid-cols-2 gap-1.5 rounded bg-stone-100 p-1.5" aria-hidden="true">
                  <Miniatura><HojaPrecios d={d} /></Miniatura>
                  <Miniatura><HojaMes d={d} /></Miniatura>
                </div>
                <div className="flex items-center gap-2 px-1 pb-0.5 pt-2">
                  <span className="rounded bg-red-600 px-1 py-0.5 text-[9px] font-bold text-white">PDF</span>
                  <span className="min-w-0">
                    <span className="block truncate text-[12px] font-medium text-stone-900">Mercado-{d.mes.replace(/ de /g, '-')}.pdf</span>
                    <span className="block text-[10px] text-stone-500">2 páginas</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </Frame>
        <p className="mt-4 text-center text-xs text-zinc-500">Ilustración. El texto del mensaje lo escribe tu firma.</p>
      </div>
      <div className="order-1 lg:order-2">
        <p className={EYEBROW}>Por qué dos hojas</p>
        <h2 className={H2}>Se lee en el celular, en el tiempo de un mate</h2>
        <p className={BAJADA}>
          Un informe de 17 páginas no se lee en el celular. Dos hojas, sí: el precio de lo que vende, si el mes viene alto o
          bajo para la época y la fecha de tu próximo remate.
        </p>
        <ul className="mt-8 space-y-5">
          {[
            ['Llega con tu nombre', 'Tu logo, tus colores y tu teléfono. Nuestra marca aparece solo en la fuente de los datos.'],
            ['Le da un motivo a la llamada', 'Un dato del mes para empezar la charla con cada cliente, sin vender nada.'],
            ['Tu lista sigue siendo tuya', 'Lo mandás vos, desde tu WhatsApp o tu correo. Nunca vemos a quién.'],
          ].map(([t, x]) => (
            <li key={t} className="grid grid-cols-[1.25rem_1fr] gap-3">
              <span className="mt-2 h-2 w-2 rounded-full bg-accent" aria-hidden="true" />
              <span>
                <span className="block text-lg font-semibold text-ink">{t}</span>
                <span className="mt-1 block text-base leading-relaxed text-zinc-400">{x}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

const PARTES: [string, string][] = [
  ['Precio por categoría', 'Entre qué valores se vendió novillo, novillito, vaquillona, vaca, toro y MEJ en el Mercado Agroganadero, con el valor del medio.'],
  ['Lotes reales, no promedios', 'Cada barra sale de los lotes vendidos en los últimos 30 días. Se ve cuánto se abre el precio dentro de la misma categoría.'],
  ['Tres números del mes', 'Para comentar con un cliente, cada uno explicado en una frase.'],
  ['La época del año', 'Si el mes está alto o bajo para lo que suele pasar, con doce años de historia.'],
  ['Tus remates', 'Solo los de tu firma, con fecha y lugar. Los de la competencia no aparecen.'],
]

export function HojaPorHoja({ d }: { d: DatosPortada }) {
  return (
    <section id="hoja-por-hoja" className="relative scroll-mt-24 overflow-hidden border-y border-terminal-border">
      <div className="lienzo-puntos absolute inset-0 opacity-50" aria-hidden="true" />
      <div className="relative mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <p className={EYEBROW}>Hoja por hoja</p>
        <h2 className={H2}>Lo que más se pregunta, con la fuente al pie</h2>
        <p className={BAJADA}>
          Lo que ves acá son los datos de hoy: las hojas se arman solas con lo que se vendió en Cañuelas. Cada mes te
          llegan con el cierre del mes.
        </p>
        <div className="mt-14 grid gap-12 lg:grid-cols-[1.25fr_1fr] lg:items-start">
          <div className="grid grid-cols-2 gap-6 sm:gap-10">
            <Frame nombre="Hoja 1 · Precios" className="rounded-[4px]"><HojaPrecios d={d} pins /></Frame>
            <Frame nombre="Hoja 2 · El mes" className="rounded-[4px]"><HojaMes d={d} pins /></Frame>
          </div>
          <ol className="space-y-6">
            {PARTES.map(([t, x], i) => (
              <li key={t} className="grid grid-cols-[2rem_1fr] gap-3">
                <span className="grid h-7 w-7 place-items-center rounded-full rounded-bl-none bg-accent text-sm font-bold text-white oscuro:text-zinc-950" aria-hidden="true">{i + 1}</span>
                <span>
                  <span className="block text-lg font-semibold text-ink">{t}</span>
                  <span className="mt-1 block text-base leading-relaxed text-zinc-400">{x}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}

const FUENTES = ['Mercado Agroganadero', 'MAGyP', 'INDEC', 'SENASA', 'USDA', 'INTA']

export function Respaldo({ d }: { d: DatosPortada }) {
  const ultima = d.ediciones[0]
  return (
    <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <div className="grid gap-10 lg:grid-cols-[1fr_1.4fr] lg:items-end">
        <div>
          <p className={EYEBROW}>El respaldo</p>
          <h2 className={H2}>Detrás de las dos hojas hay un informe de 17 páginas</h2>
          <p className={BAJADA}>
            El Corredor sale todos los meses desde {d.ediciones.at(-1)?.etiqueta.toLowerCase()}: el novillo en dólares, la
            comparación con Estados Unidos y Uruguay, faena, exportaciones, tierra y clima. Si un cliente pregunta de dónde
            sale un número, la respuesta está ahí.
          </p>
          <ul className="mt-6 flex flex-wrap gap-2">
            {FUENTES.map((f) => (
              <li key={f} className="rounded-full border border-terminal-border px-3 py-1 text-sm text-zinc-300">{f}</li>
            ))}
          </ul>
          {ultima && (
            <p className="mt-6">
              <a href={ultima.pdf} className="text-base font-medium text-accent hover:text-accent-bright hover:underline">
                Leer la edición de {ultima.etiqueta.toLowerCase()}
              </a>
            </p>
          )}
        </div>
        <ul className="grid grid-cols-3 gap-4 pt-6 sm:grid-cols-4 sm:gap-5">
          {d.ediciones.slice(0, 4).map((e, i) => (
            <li key={e.pdf} className={i === 3 ? 'hidden sm:block' : ''}>
              <Frame nombre={e.etiqueta} activo={i === 0} className="rounded-[3px]">
                <a href={e.pdf} className="block overflow-hidden rounded-[3px] shadow-md transition-transform duration-300 ease-out hover:-translate-y-1">
                  <Image src={e.tapa} alt={`Tapa de El Corredor, ${e.etiqueta}`} width={384} height={512} className="h-auto w-full" />
                </a>
              </Frame>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

const PASOS: [string, string, string][] = [
  ['Escribinos', `A ${CONTACTO_PRO_CONSIGNATARIA}. Te mandamos una edición terminada, de una firma inventada.`, 'Hoy'],
  ['Te armamos la primera', 'Con tu logo, tus colores, tu contacto y tus remates. La revisás y la aprobás antes de usarla.', 'Antes de empezar'],
  ['Cada mes, el PDF', 'Te llega cuando cierra el mes. La mandás a tu lista por WhatsApp o por correo.', 'Todos los meses'],
]

export function ComoEmpieza() {
  return (
    <section className="border-y border-terminal-border bg-terminal-panel">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <p className={EYEBROW}>Cómo empieza</p>
        <h2 className={H2}>Tres pasos, y no hace falta instalar nada</h2>
        <ol className="relative mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
          <span className="absolute left-0 right-0 top-[0.9rem] hidden h-px bg-terminal-border-light md:block" aria-hidden="true" />
          {PASOS.map(([t, x, cuando], i) => (
            <li key={t} className="relative">
              <span className="relative inline-flex items-center gap-3 bg-terminal-panel pr-3">
                <span className="grid h-7 w-7 place-items-center rounded-full border border-accent text-sm font-semibold text-accent">{i + 1}</span>
                <span className="text-xs font-medium uppercase tracking-wider text-zinc-500">{cuando}</span>
              </span>
              <h3 className="mt-5 text-xl font-semibold text-ink">{t}</h3>
              <p className="mt-2 text-base leading-relaxed text-zinc-400">{x}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

export function Precio() {
  return (
    <section id="precio" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-20 sm:px-6">
      <Frame nombre="PRO Consignataria" className="rounded-2xl">
        <div className="grid overflow-hidden rounded-2xl border border-terminal-border bg-terminal-panel claro:shadow-panel lg:grid-cols-[1fr_1.3fr]">
          <div className="border-b border-terminal-border p-7 sm:p-10 lg:border-b-0 lg:border-r">
            <p className={EYEBROW}>{PRO_CONSIGNATARIA.subtitulo}</p>
            <p className="mt-6 whitespace-nowrap text-4xl font-semibold sm:text-5xl tabular-nums tracking-tight text-ink">{PRECIO_PRO_CONSIGNATARIA}</p>
            <p className="mt-1 text-lg text-zinc-400">+ IVA por mes</p>
            <p className="mt-3 text-base text-zinc-400">Sin permanencia. Facturación mensual en pesos. Arranca cuando apruebes la primera edición.</p>
            <a href={enlaceMuestraPro()} className={`${BTN_PRIMARIO} mt-8 w-full sm:w-auto`}>Ver una muestra</a>
            <p className="mt-3 text-sm text-zinc-500">No se paga por internet: te mostramos una edición y lo conversamos.</p>
          </div>
          <div className="grid gap-8 p-7 sm:grid-cols-2 sm:p-10">
            <div>
              <h3 className="text-sm font-semibold uppercase tracking-wider text-ink">Incluye</h3>
              <ul className="mt-4 space-y-3">
                {PRO_CONSIGNATARIA.incluye.map((i) => (
                  <li key={i} className="grid grid-cols-[1rem_1fr] gap-2 text-base leading-snug text-zinc-300">
                    <svg viewBox="0 0 16 16" className="mt-1 h-4 w-4 text-positive" aria-hidden="true"><path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    {i}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-sm font-semibold uppercase tracking-wider text-ink">No incluye</h3>
              <ul className="mt-4 space-y-3">
                {PRO_CONSIGNATARIA.noIncluye.map((i) => (
                  <li key={i} className="grid grid-cols-[1rem_1fr] gap-2 text-base leading-snug text-zinc-400">
                    <span className="mt-2.5 h-px w-3 bg-zinc-500" aria-hidden="true" />
                    {i}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </Frame>
      <div className="mt-8 flex flex-col gap-2 text-base text-zinc-400 sm:flex-row sm:items-baseline sm:justify-between">
        <p>
          <span className="font-medium text-ink">Tu ficha en el sitio sigue siendo gratis</span>, con o sin PRO:{' '}
          {FICHA_GRATUITA.slice(0, 3).map((f) => f.charAt(0).toLowerCase() + f.slice(1)).join(', ')}.
        </p>
        <Link href="/consignatarias" className="shrink-0 font-medium text-accent hover:text-accent-bright hover:underline">Buscar mi firma</Link>
      </div>
    </section>
  )
}

export function CierreMuestra() {
  return (
    <section id="contacto" className="relative scroll-mt-24 overflow-hidden border-t border-terminal-border">
      <div className="lienzo-puntos absolute inset-0 opacity-60" aria-hidden="true" />
      <div className="relative mx-auto flex max-w-6xl flex-col gap-8 px-4 py-20 sm:px-6 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-3xl font-semibold tracking-tight text-ink text-balance sm:text-[2.5rem] sm:leading-[1.1]">
            Mirá una edición terminada antes de decidir
          </h2>
          <p className="mt-3 max-w-xl text-lg text-zinc-400">Es de una firma inventada, con los datos reales del último mes. Verla no se cobra.</p>
        </div>
        <a href={enlaceMuestraPro()} className={`${BTN_PRIMARIO} shrink-0`}>Escribir a {CONTACTO_PRO_CONSIGNATARIA}</a>
      </div>
    </section>
  )
}
