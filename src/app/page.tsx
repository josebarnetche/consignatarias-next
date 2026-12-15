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
import {
  CierreMuestra,
  ComoEmpieza,
  ComoLlega,
  HeroLienzo,
  HojaPorHoja,
  Precio,
  Respaldo,
  type DatosPortada,
} from "@/components/pro/PortadaPro";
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

// Los próximos remates en filas livianas; el calendario completo está en /remates.
const REMATES_PORTADA = [...rematesProximos]
  .sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? "").localeCompare(b.time ?? ""))
  .slice(0, 5);

const FAQ_ITEMS = [
  ...FAQ_PRO,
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
 * La portada, desde el 14-12-2026, es de la consignataria: vende El Corredor con la marca
 * de la firma (lib/pro-consignataria). El productor tiene la línea de arriba y su bloque
 * con el valuador y los próximos remates. El title y la description siguen siendo los del
 * precio de la hacienda, que es por lo que se llega desde Google: no tocarlos sin medir.
 */
export default async function LandingPage() {
  const proSlugs = await getFeaturedSlugs()

  return (
    <div className="font-sans text-zinc-300 selection:bg-zinc-800 selection:text-zinc-100">
      {/* Organization + WebSite ya vienen del root layout (no duplicar acá). */}
      {/* ============================================================ */}
      {/*  NAVBAR                                                       */}
      {/* ============================================================ */}
      <nav className="fixed top-0 w-full z-50 border-b border-ink/5 bg-zinc-950/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {/* El isotipo es blanco sobre transparente: sobre el nav claro desaparecía.
                Va sobre un chip negro fijo (bg-black no invierte) en los dos temas. */}
            <Image src="/icon-32.png" alt="Consignatarias.com.ar" width={32} height={32} className="rounded bg-black" />
            <span className="hidden min-[430px]:inline text-sm font-medium text-zinc-100 tracking-tight">
              consignatarias.com.ar
            </span>
          </div>

          {/* El mismo menú que el resto del sitio (lib/nav): los mismos grupos. */}
          <div className="hidden xl:flex items-center gap-0.5 whitespace-nowrap">
            {NAV_GROUPS.map((g) => (
              <NavDropdown key={g.label} group={g} active={false} />
            ))}
          </div>

          <div className="flex items-center gap-3">
            <div className="xl:hidden">
              <MobileMenu groups={NAV_GROUPS} />
            </div>
            <ThemeToggle />
            {/* Desde el 14-12-2026 la portada es de la firma: el botón lleva al contacto, y el
                productor tiene su línea justo abajo. */}
            <a
              href="#contacto"
              className="whitespace-nowrap rounded bg-accent px-4 py-2 text-xs font-medium text-zinc-950 transition-colors hover:bg-accent-bright claro:text-white"
            >
              Ver una muestra
            </a>
          </div>
        </div>
      </nav>

      <main className="pt-16">
        {/*  ¿SOS PRODUCTOR? — una línea, antes que nada                  */}
        <div className="border-b border-terminal-border bg-terminal-panel">
          <nav aria-label="Para el productor" className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-5 gap-y-1 px-4 py-2 text-sm sm:px-6">
            <span className="w-full font-medium text-ink sm:w-auto">¿Sos productor?</span>
            <a href="#valuar" className="py-1 text-accent hover:underline">Valuar mi hacienda</a>
            <Link href="/mercado/inmag" className="py-1 text-accent hover:underline">
              INMAG <span className="tabular-nums">${fmt(marketPrices.inmag.current)}</span>
            </Link>
            <a href="#remates" className="py-1 text-accent hover:underline">Remates</a>
          </nav>
        </div>

        <HeroLienzo d={DATOS_PORTADA} />
        <ComoLlega d={DATOS_PORTADA} />
        <HojaPorHoja d={DATOS_PORTADA} />
        <Respaldo d={DATOS_PORTADA} />
        <ComoEmpieza />
        <Precio />

        {/*  EL PRODUCTOR — valuador y remates reales                      */}
        <section id="productor" className="mx-auto max-w-6xl scroll-mt-28 border-t border-terminal-border px-4 py-20 sm:px-6">
          <p className="text-sm font-medium text-accent">Para el productor, gratis</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight text-ink text-balance sm:text-[2.5rem] sm:leading-[1.1]">
            Cuánto vale tu hacienda y dónde se remata
          </h2>
          <p className="mt-4 text-lg text-zinc-400">
            Gratis, con lo que se pagó en el Mercado Agroganadero de Cañuelas.
          </p>
          <div className="mt-8 grid gap-6 lg:grid-cols-2 lg:items-start">
            <div id="valuar" className="scroll-mt-28">
              <ValuationWidget />
            </div>
            <div id="remates" className="scroll-mt-28 rounded-lg border border-terminal-border bg-terminal-panel p-5 claro:shadow-panel sm:p-7">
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
                <Link href={e.href} className="text-accent hover:text-accent-bright hover:underline">{e.label}</Link>
              </li>
            ))}
          </ul>
        </section>

        {/*  FAQ — las mismas que van en el schema                         */}
        <section id="faq" className="mx-auto max-w-6xl scroll-mt-28 px-4 pb-20 pt-14 sm:px-6">
          <FAQPageSchema items={FAQ_ITEMS} />
          <FaqList items={FAQ_ITEMS} />
        </section>

        <CierreMuestra />
      </main>

      {/*  FOOTER — el mismo del terminal (components/SiteFooter)       */}
      <SiteFooter />
    </div>
  );
}
