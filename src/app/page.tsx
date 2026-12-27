import ThemeToggle from "@/components/ThemeToggle";
import NavDropdown from "@/components/nav/NavDropdown";
import MobileMenu from "@/components/nav/MobileMenu";
import SiteFooter from "@/components/SiteFooter";
import { buildNavGroups } from "@/lib/nav";
import Link from "next/link";
import Image from "next/image";
import { Metadata } from "next";
import marketPrices from "@/lib/data/market-prices.json";
import frigorificosData from "@/lib/data/frigorificos.json";
import rematesData from "@/lib/data/remates.json";
import { getAllProfiles } from "@/lib/data/consignataria-slugs";
import { getFeaturedSlugs } from "@/lib/featured";
import { FAQPageSchema } from "@/components/seo/JsonLd";
import { FaqList } from "@/components/seo/FaqList";
import ValuationWidget from "@/components/landing/ValuationWidget";
import { getBandasPublicas, vrCobertura, VR_VENTANA_DIAS } from "@/lib/vr";
import { RemateFila } from "@/components/remates/RemateFila";
import { esRematePro } from "@/lib/remates-pro";
import corredorManifest from "../../public/el-corredor/manifest.json";
import { rematesDesdeHoy } from "@/lib/remates-conteo";
import { FAQ_PRO } from "@/components/pro/CorredorConMarca";
import { HojaPrecios, type DatosPortada } from "@/components/pro/PortadaPro";
import ConsignatariasShowcase from "@/components/landing/ConsignatariasShowcase";
import { getLogoUrl, getBrandColor, getBrandKeepColor, getBrandSolidLogo } from "@/lib/data/logo-map";
import { CONDICION_PRO_CONSIGNATARIA, enlaceMuestraPro } from "@/lib/pro-consignataria";
import { mesDeEdicion } from "@/lib/el-corredor-mes";

/* ================================================================== */
/*  DATA                                                               */
/* ================================================================== */
const TODAY = new Date().toISOString().slice(0, 10);

// El criterio vive en `lib/remates-conteo` para que haya uno solo, con test: la home
// filtraba sólo `scheduled` y se comía los remates de HOY, que el scraper marca `live`.
const rematesProximos = rematesDesdeHoy(rematesData, TODAY);
// HABILITADAS, que es el número honesto (el total indexado incluye históricos sin
// verificación vigente). Misma fuente que lee /frigorificos.
const frigorificosHabilitados = (frigorificosData as { senasaActive?: boolean }[]).filter(
  (f) => f.senasaActive === true,
).length;
const totalConsignatarias = getAllProfiles().length;
const NAV_GROUPS = buildNavGroups({ plantas: frigorificosHabilitados, firmas: totalConsignatarias });

function fmt(n: number, d = 0) {
  return n.toLocaleString("es-AR", {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });
}

const VR_COBERTURA = vrCobertura();

// La última edición publicada de El Corredor pone el mes de las tapas y del enlace.
const EDICION = mesDeEdicion(corredorManifest.current.edition_label);

const fechaAr = (iso: string) => iso.slice(0, 10).split("-").reverse().join("/");

// Lo que dibujan las hojas de la portada: datos reales del sitio, nada inventado.
// Las seis categorías del informe, en su orden; si una no llega al mínimo de lotes, no va.
const ORDEN_HOJA = ["NOVILLITO", "NOVILLO", "VAQUILLONA", "VACA", "TORO", "MEJ"];
const DATOS_PORTADA: DatosPortada = {
  mes: EDICION.largo,
  bandas: ORDEN_HOJA.flatMap((c) => {
    const b = getBandasPublicas().find((x) => x.codigo === c);
    return b ? [{ categoria: c === "MEJ" ? "MEJ" : b.categoria, p10: b.p10, mediana: b.mediana, p90: b.p90 }] : [];
  }),
  fechaBandas: fechaAr(VR_COBERTURA.hasta),
  lotes: VR_COBERTURA.lotes,
  inmag: marketPrices.inmag.current,
  usdBlue: marketPrices.usdBlue.current,
  fechaDia: fechaAr(marketPrices.lastUpdate),
  ediciones: corredorManifest.history.map((h) => ({
    etiqueta: mesDeEdicion(h.edition_label).largo,
    tapa: `/el-corredor/cover-${h.pdf_path.replace("/el-corredor/", "").replace(".pdf", "")}.png`,
    pdf: h.pdf_path,
  })),
};

// El muro: firmas con remates en los últimos 60 días, más las PRO vigentes. Una firma
// común entra solo con logo curado (el muro es de marcas); ordenado por actividad.
const CUTOFF_60D = new Date(Date.now() - 60 * 864e5).toISOString().slice(0, 10);
const FIRMAS_ACTIVAS = getAllProfiles()
  .map((p) => {
    const slugs = new Set(p.allSlugs);
    const count = rematesData.filter((r) => r.date >= CUTOFF_60D && slugs.has(r.consignatariaSlug)).length;
    return { slug: p.canonicalSlug, name: p.displayName, count };
  })
  .filter((c) => c.count > 0)
  .sort((a, b) => b.count - a.count);

// Los próximos remates en filas livianas; el calendario completo está en /remates.
const REMATES_PORTADA = [...rematesProximos]
  .sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? "").localeCompare(b.time ?? ""))
  .slice(0, 5);

const FAQ_ITEMS = [
  {
    question: "¿Qué es una consignataria de hacienda?",
    answer: "Es una empresa que vende hacienda por cuenta del productor, en remates o en forma directa, y le cobra una comisión por la operación.",
  },
  {
    question: "¿El sitio es gratis para el productor?",
    answer: "Sí: los precios por categoría, la valuación de tu hacienda, Mi Ganado, el calendario de remates y el directorio son gratis.",
  },
  {
    question: "¿De dónde salen los datos?",
    answer: `Los precios salen de los lotes vendidos en el Mercado Agroganadero de Cañuelas (${fmt(VR_COBERTURA.lotes)} en los últimos ${VR_VENTANA_DIAS} días) y de su índice INMAG. Los remates, de lo que publica cada firma. Cada dato del informe lleva su fuente y su fecha.`,
  },
  ...FAQ_PRO,
];

/* Los caminos del productor que más se buscan. Son también el enlazado interno de la
   portada: no sacar uno sin mirar cuánto entra a esa página desde Google. */
const ENLACES_PRODUCTOR = [
  { label: "Precio por categoría y peso", href: "/vr" },
  { label: "Precios de hacienda", href: "/precios" },
  { label: "Índice de arrendamiento", href: "/mercado/arrendamiento" },
  { label: "Frigoríficos", href: "/frigorificos" },
  { label: "Valor de la hectárea", href: "/campos/valuar" },
  { label: "Buscar una consignataria", href: "/consignatarias" },
  { label: "¿Vendo ahora?", href: "/mercado/vender-ahora" },
  { label: "Mi Ganado", href: "/mi-ganado" },
  { label: "El Corredor", href: "/el-corredor" },
  { label: "Calendario sanitario", href: "/calendario-sanitario-bovino" },
  { label: "Guías", href: "/guias" },
];

/* ================================================================== */
/*  METADATA                                                           */
/* ================================================================== */
// Regenerate every hour so TODAY stays fresh
export const revalidate = 900 // ISR 15 min — la cinta (USD blue en vivo) se refresca entre rebuilds

export const metadata: Metadata = {
  // La promesa va en el title (v1.221): antes decía "Consignatarias de Hacienda
  // Argentina | Remates y Precios" y competía con /consignatarias por la misma
  // búsqueda. La marca queda al final para la búsqueda de marca. `absolute` para
  // no sumar el sufijo de la plantilla y pasarse de largo.
  title: { absolute: 'Precio de la hacienda hoy, medido en lo que se vendió | Consignatarias' },
  description: `Cuánto vale tu hacienda hoy, por categoría y por peso, medido en ${fmt(VR_COBERTURA.lotes)} lotes vendidos en el Mercado Agroganadero. Más ${rematesProximos.length} remates próximos y ${totalConsignatarias} consignatarias. Gratis.`,
  alternates: {
    canonical: 'https://www.consignatarias.com.ar',
  },
  // El layout raíz ya no trae og:url ni og:title (los heredaban todas las páginas):
  // la portada declara el suyo completo.
  openGraph: {
    type: 'website',
    locale: 'es_AR',
    url: 'https://www.consignatarias.com.ar',
    siteName: 'Consignatarias.com.ar',
    title: 'Consignatarias de Hacienda Argentina | Remates y Precios',
    description: `Cuánto vale tu hacienda hoy, medido en lo que realmente se vendió. ${totalConsignatarias} consignatarias y ${rematesProximos.length} remates próximos.`,
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Consignatarias.com.ar - Inteligencia del Mercado Ganadero' }],
  },
  twitter: {
    card: 'summary_large_image',
    site: '@consignatarias',
    creator: '@memola_onbase',
    title: 'Consignatarias de Hacienda Argentina | Remates y Precios',
    description: `Cuánto vale tu hacienda hoy, medido en lo que realmente se vendió. ${totalConsignatarias} consignatarias y ${rematesProximos.length} remates próximos.`,
    images: ['/og-image.png'],
  },
};

/* ================================================================== */
/*  PAGE                                                               */
/* ================================================================== */

/**
 * La portada (15-12-2026): primero el muro de firmas, que es la red y lo que no se copia.
 * Después el productor (valuador y remates) y, para las firmas, la ficha gratis con el
 * informe con su marca como un servicio más. Decisión de José: la portada no vende solo
 * el informe, que se descarga en PDF y cualquiera puede replicar. El title y la
 * description siguen siendo los del precio de la hacienda: no tocarlos sin medir.
 */
export default async function LandingPage() {
  const proSlugs = await getFeaturedSlugs()
  const activas = new Set(FIRMAS_ACTIVAS.map((c) => c.slug))
  const muro = [
    ...FIRMAS_ACTIVAS,
    ...[...proSlugs].filter((s) => !activas.has(s)).map((s) => ({ slug: s, name: getAllProfiles().find((p) => p.canonicalSlug === s)?.displayName ?? s, count: 0 })),
  ]
    .map((c) => ({ slug: c.slug, name: c.name, logoUrl: getLogoUrl(c.slug), brandColor: getBrandColor(c.slug), keepColor: getBrandKeepColor(c.slug), solidLogo: getBrandSolidLogo(c.slug), isPro: proSlugs.has(c.slug) }))
    .filter((c) => c.isPro || (c.logoUrl && c.brandColor))
    .sort((a, b) => Number(b.isPro) - Number(a.isPro))


  return (
    <div className="lectura-movil font-sans text-zinc-300 selection:bg-zinc-800 selection:text-zinc-100">
      {/* Organization + WebSite ya vienen del root layout (no duplicar acá). */}
      {/* ============================================================ */}
      {/*  NAVBAR                                                       */}
      {/* ============================================================ */}
      <nav className="fixed top-0 w-full z-[60] sm:z-50 border-b border-ink/5 bg-zinc-950/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-2 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-3">
            {/* El isotipo es blanco sobre transparente: sobre el nav claro desaparecía.
                Va sobre un chip negro fijo (bg-black no invierte) en los dos temas. */}
            <Image src="/icon-32.png" alt="Consignatarias.com.ar" width={32} height={32} className="rounded bg-black" />
            <span className="hidden sm:inline text-sm font-medium text-zinc-100 tracking-tight">
              consignatarias.com.ar
            </span>
          </div>

          {/* El mismo menú que el resto del sitio (lib/nav): los mismos grupos. */}
          <div className="hidden xl:flex items-center gap-0.5 whitespace-nowrap">
            {NAV_GROUPS.map((g) => (
              <NavDropdown key={g.label} group={g} active={false} />
            ))}
          </div>

          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <div className="xl:hidden">
              <MobileMenu groups={NAV_GROUPS} />
            </div>
            <ThemeToggle />
                        <a
              href="#para-firmas"
              className="sm:whitespace-nowrap rounded bg-accent px-1 sm:px-4 py-1 sm:py-2 max-sm:text-center text-xs font-medium text-zinc-950 transition-colors hover:bg-accent-bright claro:text-white"
            >
              Sumá tu consignataria
            </a>
          </div>
        </div>
      </nav>

      <main className="pt-16 pb-24 sm:pb-0">
        {/*  ¿SOS PRODUCTOR? — una línea, antes que nada                  */}
        <div className="border-b border-terminal-border bg-terminal-panel">
          <nav aria-label="Para el productor" className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-5 gap-y-2 sm:gap-y-1 px-4 py-2 text-sm sm:px-6">
            <span className="w-full font-medium text-ink sm:w-auto">¿Sos productor?</span>
            <a href="#valuar" className="py-1 text-accent hover:underline">Valuar mi hacienda</a>
            <Link href="/mercado/inmag" className="py-1 text-accent hover:underline">
              INMAG <span className="tabular-nums">${fmt(marketPrices.inmag.current)}</span>
            </Link>
            <a href="#remates" className="py-1 text-accent hover:underline">Remates</a>
          </nav>
        </div>

        {/*  EL MURO — la red de firmas es lo primero (15-12-2026)        */}
        <section className="relative overflow-hidden border-b border-terminal-border">
          <div className="lienzo-puntos absolute inset-0 opacity-60" aria-hidden="true" />
          <div className="relative mx-auto max-w-7xl px-4 pb-16 pt-12 sm:px-6 lg:pt-16">
            <div className="grid gap-8 lg:grid-cols-[1.3fr_1fr] lg:items-end">
              <div>
                <p className="text-sm font-medium text-accent">El directorio del mercado ganadero</p>
                <h1 className="mt-3 text-[2.15rem] font-semibold leading-[1.05] tracking-tight text-ink text-balance sm:text-[3.25rem]">
                  Las consignatarias de hacienda de la Argentina, en un solo lugar
                </h1>
              </div>
              <div>
                <p className="text-lg leading-relaxed text-zinc-400">
                  {fmt(totalConsignatarias)} firmas con su ficha, {fmt(rematesProximos.length)} remates programados y el precio de lo que se vendió en Cañuelas, todos los días.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link href="/consignatarias" className="inline-flex w-full sm:w-auto max-sm:text-center items-center justify-center rounded-lg bg-accent px-5 py-3 text-base font-semibold text-white transition-colors hover:bg-accent-bright oscuro:text-zinc-950">Buscar una consignataria</Link>
                  <Link href="/remates" className="inline-flex w-full sm:w-auto max-sm:text-center items-center justify-center rounded-lg border border-terminal-border-light bg-terminal-panel px-5 py-3 text-base font-medium text-ink transition-colors hover:border-accent hover:text-accent">Ver los remates</Link>
                </div>
              </div>
            </div>
            <div className="mt-12">
              <ConsignatariasShowcase items={muro} soloMuro />
              <p className="mt-4 text-sm text-zinc-500">
                Firmas con remates en los últimos 60 días. Tocá cualquiera para ver su calendario y su ficha.{" "}
                <Link href="/consignatarias" className="max-sm:inline-flex max-sm:min-h-12 items-center text-accent hover:underline">Ver las {fmt(totalConsignatarias)}</Link>
              </p>
            </div>
          </div>
        </section>

        <section id="productor" className="mx-auto max-w-6xl scroll-mt-28 border-t border-terminal-border px-4 py-20 sm:px-6">
          <p className="text-sm font-medium text-accent">Para el productor, gratis</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight text-ink text-balance sm:text-[2.5rem] sm:leading-[1.1]">
            Cuánto vale tu hacienda y dónde se remata
          </h2>
          <p className="mt-4 text-lg text-zinc-400">
            Gratis, con lo que se pagó en el Mercado Agroganadero de Cañuelas.
          </p>
          <div className="mt-8 grid gap-6 lg:grid-cols-2 lg:items-start">
            <div id="valuar" className="min-w-0 scroll-mt-28">
              <ValuationWidget />
            </div>
            <div id="remates" className="min-w-0 scroll-mt-28 rounded-lg border border-terminal-border bg-terminal-panel p-5 claro:shadow-panel sm:p-7">
              <h3 className="text-xl font-medium text-ink">Próximos remates</h3>
              {REMATES_PORTADA.length > 0 ? (
                <ul className="mt-4 divide-y divide-terminal-border border-y border-terminal-border">
                  {REMATES_PORTADA.map((r) => (
                    <RemateFila key={r.id} remate={r} conFecha pro={esRematePro(r, proSlugs)} />
                  ))}
                </ul>
              ) : (
                <p className="mt-4 text-sm text-zinc-500">No hay remates cargados para los próximos días.</p>
              )}
              <p className="mt-4">
                <Link href="/remates" className="text-base font-medium text-accent hover:text-accent-bright hover:underline">
                  Ver los {fmt(rematesProximos.length)} remates del calendario
                </Link>
              </p>
            </div>
          </div>
          <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-base">
            {ENLACES_PRODUCTOR.map((e) => (
              <li key={e.href}>
                <Link href={e.href} className="max-sm:inline-flex max-sm:min-h-12 items-center text-accent hover:text-accent-bright hover:underline">{e.label}</Link>
              </li>
            ))}
          </ul>
        </section>

        {/*  PARA LAS FIRMAS — ficha gratis; PRO como un servicio más     */}
        <section id="para-firmas" className="border-y border-terminal-border bg-terminal-panel">
          <div className="mx-auto grid max-w-6xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[1fr_0.8fr] lg:items-center">
            <div>
              <p className="text-sm font-medium text-accent">Para las consignatarias</p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight text-ink text-balance sm:text-[2.5rem] sm:leading-[1.1]">
                ¿Tu firma no está en el muro?
              </h2>
              <p className="mt-4 max-w-2xl text-lg leading-relaxed text-zinc-400">
                La ficha es gratis: cargás tus remates y sus resultados, y tenés tu página con código QR y el cartel de remates para tu web. Con remates cargados y tu logo, tu marca entra al muro.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href="/consignatarias" className="inline-flex w-full sm:w-auto max-sm:text-center items-center justify-center rounded-lg bg-accent px-5 py-3 text-base font-semibold text-white transition-colors hover:bg-accent-bright oscuro:text-zinc-950">Buscar mi firma</Link>
                <Link href="/para-consignatarias" className="inline-flex w-full sm:w-auto max-sm:text-center items-center justify-center rounded-lg border border-terminal-border-light bg-terminal-panel px-5 py-3 text-base font-medium text-ink transition-colors hover:border-accent hover:text-accent">Todo lo que tiene la ficha</Link>
              </div>
              <div className="mt-10 border-t border-terminal-border pt-6">
                <h3 className="text-lg font-semibold text-ink">Y si querés, el informe del mes con tu marca</h3>
                <p className="mt-2 max-w-2xl text-base leading-relaxed text-zinc-400">
                  Dos hojas con los precios de Cañuelas y tus próximos remates, con tu logo, para mandar por WhatsApp a tus clientes. {CONDICION_PRO_CONSIGNATARIA}.{" "}
                  <a href={enlaceMuestraPro()} className="font-medium text-accent hover:underline">Pedir una muestra</a>
                </p>
              </div>
            </div>
            <div className="mx-auto w-full max-w-[17rem]" aria-hidden="true">
              <HojaPrecios d={DATOS_PORTADA} />
            </div>
          </div>
        </section>

        {/*  FAQ — las mismas que van en el schema                         */}
        <section id="faq" className="mx-auto max-w-6xl scroll-mt-28 px-4 pb-20 pt-14 sm:px-6">
          <FAQPageSchema items={FAQ_ITEMS} />
          <FaqList items={FAQ_ITEMS} />
        </section>

      </main>

      {/*  FOOTER — el mismo del terminal (components/SiteFooter)       */}
      <SiteFooter />
    </div>
  );
}
