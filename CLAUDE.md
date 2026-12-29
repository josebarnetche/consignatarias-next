# CLAUDE.md — consignatarias.com.ar

> **For AI agents and new contributors.** This file is the *single one-screen briefing*. For depth, read in order:
> [`README.md`](./README.md) → [`CHANGELOG.md`](./CHANGELOG.md) → [`ROADMAP.md`](./ROADMAP.md).

**Current version:** v1.279.0 (2026-12-29). See [CHANGELOG.md](CHANGELOG.md) for the full history. Brand system v2.0 (desde v1.88): **identidad v2.0 aplicada a todo el sitio** — isotipo/favicons/OGs (helper `src/lib/og/brand.tsx`), consolidación de acentos (cielo único acento de marca; emerald/amber solo semánticos — doctrina de `src/lib/ui/tokens.ts`), El Corredor manifest-driven, universo gráfico dentro de las páginas (`public/marca/`: glifos e íconos COLOR en chips hueso, martillazo animado, hero-pampa) y terminal/overview bajo el manual. El sistema de marca fuente vive en `marca/` (gitignorado; manual navegable en `marca/manual/index.html`). Versioning policy: [docs/VERSIONING.md](docs/VERSIONING.md) — the Enterprise API contract (still v1.0.0) is the MAJOR boundary, so the product stays on 1.x.

> **Tema claro (desde v1.217.0, Fases 1-2 de [docs/PLAN-TEMA-WHITE.md](docs/PLAN-TEMA-WHITE.md)):**
> el sitio abre en **claro** (blanco puro, acento `blue-700`), con un botón en el header
> (`src/components/ThemeToggle.tsx`) para pasar al terminal **oscuro** de siempre —
> pixel a pixel igual, sus variables llevan los hex de antes. Mecanismo: `src/app/globals.css`
> define dos juegos de variables CSS (`:root` = claro/default, `[data-theme="dark"]` = oscuro)
> que `tailwind.config.js` consume (`zinc`, `terminal.*`, `positive/negative/warning/accent/live`,
> y el token nuevo `ink` para texto fuerte que SÍ invierte). Elección en `localStorage.theme`,
> aplicada por un script inline en `<head>` antes de pintar — sin librería de temas. **El color
> se escribe con tokens (`zinc-*`, `terminal-*`, semánticos, `ink`), nunca con un hex nuevo** —
> un hex literal no responde al toggle y rompe en uno de los dos temas. **Guardarraíl (Fase 4,
> desde v1.218.0):** `scripts/check-no-hardcoded-hex.mjs` (parte de `pnpm check`) falla si aparece
> un hex NUEVO que ya tiene token, o si sube el conteo en un archivo de la baseline
> (`scripts/hardcoded-hex-baseline.json`, 57 archivos) — es un *ratchet*, no bloquea lo heredado
> (esa deuda se limpia con el tiempo, bajar el conteo siempre pasa). Mails, imágenes OG/favicons
> y badges/widgets para terceros están exentos (no tienen `<html data-theme>`) — ver
> `EXEMPT_PATHS` en el script. **Fase 3 (barrido visual) parcial desde v1.218.0:** el patrón
> `bg-gradient-to-r from-[#09090b]...` sobre la foto de cabecera (copiado en 16 plantillas)
> quedaba negro en claro con el texto ya invertido — corregido a `zinc-950` en todas; el resto
> del barrido (fichas de remate/consignataria, cuenta, admin) está bloqueado en este sandbox por
> falta de credenciales de Supabase (`src/middleware.ts` las exige sin guard) — ver v1.218.0 en
> CHANGELOG.md. **Lenguaje del claro (desde v1.219.0):** `font-terminal`/`font-mono` leen
> `--font-ui` (Inter en claro, mono en oscuro; `pre/code` siempre mono vía `--font-code`), en claro
> `.uppercase` no transforma y los títulos de panel son rótulos; radios/sombras por variables
> (`--radius-ui`, `--radius-ctl`, `--shadow-panel`). Para lo que difiere de verdad entre temas hay
> variantes `claro:` y `oscuro:` (el `dark:` de Tailwind NO aplica — el tema es `data-theme`). **Listados para el productor (desde v1.220.0):**
> `/remates` y `/consignatarias` priorizan la tarea (encontrar remate / firma) — nada comercial arriba
> del listado, sin siglas, texto de datos pasado por `nombrePropio()`/`provinciaNombre()` (tokens.ts). **Imágenes de marca (desde v1.221.0):**
> cada archivo de `public/marca/` tiene su `-claro` (`scripts/marca-variantes-claro.sh`, ImageMagick); en el código
> se usan con `<ImagenTema>` / `ImageTema` / `PictureTema` (`src/components/ui/ImagenTema.tsx`), nunca `<img>` pelado.
> Imagen de marca nueva → correr el script (un test falla si falta la variante).
> **SEO (desde v1.222.0, auditoría `docs/SEO-AUDITORIA-2026-10-03.md`):** el slug y el enlace de una ficha de
> remate salen SOLO de `src/lib/remate-slug.ts` / `src/lib/remates-enlaces.ts`; todo `FAQPageSchema` va con su
> `<FaqList>` visible; JSON-LD nuevo con los helpers de `src/lib/seo/schemas.ts` (vía `jsonLd()`); un noindex
> nuevo usa los umbrales de `src/lib/seo/indexacion.ts` (el sitemap lee los mismos). Title template
> `'%s | Consignatarias'` (usar `title.absolute` si el title ya es largo). Sin `loading.tsx` en la raíz ni
> canonical en el layout raíz: cada página declara el suyo. gtag en `afterInteractive`. Listados largos de
> remates con `RemateFila`, no con tarjetas.

---

## What this product is

> **Desde v1.211.0 (2026-09-21), la promesa en una frase:** *cuánto vale tu hacienda hoy, medido en lo
> que realmente se vendió.* El núcleo es el **Valor de Referencia** (`src/lib/vr.ts`, hub `/vr`: banda
> P10/mediana/P90 por categoría **y por rango de peso**, de los lotes del MAG) y **Mi Ganado** (el rodeo
> del productor valuado contra esa banda, `src/lib/rodeo-vr.ts`). Decisión y evidencia:
> `docs/strategy/DECISION-PRODUCTO-2026-09-21.md` (interno, gitignorado como todo `docs/strategy/`).
> ⚠️ `market-prices.json → categories` NO es un precio observado confiable para valuar: los días sin rueda
> era un ratio fijo sobre el INMAG (el scraper ahora conserva el último observado) y `terneros` NO viene del MAG
> (no lo opera): es la observación MENSUAL de MAGyP/ESyC (`observado: true`, `observedDate` AAAA-MM, `scripts/ternero-magyp.mjs`)
> y, si MAGyP falla, el respaldo INMAG × 1,10 rotulado. El rótulo de toda superficie sale de `src/lib/ternero.ts`, nunca a mano. Para valuar hacienda, usar `getReferenciaPorPeso()`.
> ⚠️ `ganado_value_snapshots` ya no se lee ni se escribe: el historial del rodeo se RECALCULA.
> Nota: "PRO Usuario retired" de abajo quedó parcialmente viejo — existe **PRO abierto** (ARS 9.900/mes,
> `lib/plan-pro.ts`, v1.199.0) con fecha de corte en `lib/productos-datos.ts`.

**The market-intelligence infrastructure of the Argentine cattle market** — aiming to be *the
reference price* (`el precio de referencia del ganado argentino`). The spine is the data + index
layer (INMAG since 2015 in ARS and USD, category panel, derivatives, methodology); the directory
of consignatarias/frigoríficos and the auction calendar are surfaces on top of it, not the product.
Positioning thesis: [`docs/strategy/POSITIONING-THESIS.md`](docs/strategy/POSITIONING-THESIS.md) (local only: `docs/strategy/` is gitignored and not in the public repo).

Three revenue lines coexist on top of the free, indexable, citable data layer. **The producer pays
nothing** — PRO Usuario (ARS 7.900) was retired in July 2026; all producer tools (¿vendo ahora?,
neto en mano, comparador, spread, seasonality, INMAG history) are free. The producer IS the value:

1. **Enterprise API/MCP + institutional access** — `cnsg_live_*` keys, Bearer auth, 28-day billing
   periods, three tiers (Starter ARS 74.000 / Growth ARS 451.000 / Scale a medida — todo en ARS,
   Rebill factura en ARS), MCP server (`ar.com.consignatarias/cattle-market`). Institutions pay for
   **access + service** (maintained USD-normalized feed, bulk delivery, support, our derived
   indices) — *not* a license/redistribution of MAG's public series
2. **PRO Consignataria: El Corredor con tu marca** (B2B, **ARS 150.000 + IVA/mes**, sin permanencia,
   desde el 14-12-2026) — dos hojas por mes con la marca de la firma para sus propios clientes.
   Fuente única: `src/lib/pro-consignataria.ts`. NO se paga online (`VENTA_ONLINE_PRO_CONSIGNATARIA`,
   410 en las rutas de alta). No prometer consultas, clientes ni lugar en las IA; el contacto del
   productor no es parte del plan. El sello ★ PRO y el orden salen SOLO de una suscripción vigente
   (`src/lib/featured.ts`), nunca de `consignatarias.featured`. Distinto del API y del PRO abierto
   de ARS 9.900 — no mezclar precios ni copy
3. **Guías premium** (one-time, **ARS 100.000**) — *Cómo abrir tu consignataria de hacienda*,
   PDF de 53 páginas. NO es suscripción: el entitlement es una fila en `guia_purchases`
   anclada al EMAIL del comprador, el maestro vive en `private/guias/` (jamás en `/public`)
   y la descarga sale estampada con el email. Catálogo en `src/lib/guias-premium.ts`;
   circuito completo en [`docs/guia-apertura/README.md`](docs/guia-apertura/README.md)

**Live:** https://www.consignatarias.com.ar
**Owner:** Memola Medios SAS (`agro@memola.com.ar`)
**Operations:** [`docs/RUNBOOK.md`](docs/RUNBOOK.md) · **Versioning:** [`docs/VERSIONING.md`](docs/VERSIONING.md)

---

## Tech stack

| Layer | Tech | Notes |
|---|---|---|
| Framework | Next.js 15 (App Router) | Strict TS, mostly SSG + selective Fluid Compute |
| Hosting | Vercel | Project `consignatarias-next` (NOT the `consignatarias` clone) |
| Database | Supabase (`nyqkgorazkwcufkzxmhd`) | 76 tables + 4 views, RLS 42/42, service-role for writes |
| Email | Resend | Only `consignatarias.com` is verified — see `src/lib/email.ts` |
| Payments | Rebill | Webhook with HMAC + idempotency table `processed_webhook_events` |
| Auth | Supabase magic-link | `user_roles` table for admin gating |
| Styling | Tailwind CSS 3.4 | Terminal dark theme |
| Analytics | GA4 (G-6CZMZH9S6Y) + `profile_views` table | |
| Observability | `ops_events` + `cron_runs` + `/admin/ops` | v1.14.0 |
| CI/CD | GitHub Actions (29 workflows) | 23 active, 6 disabled (in `.github/workflows/disabled/`) |
| MCP | Supabase MCP wired for DB management | |

---

## Surface counts (live)

| Thing | Count | Source of truth |
|---|---|---|
| Sitemap URLs | ~2700 | `src/app/sitemap.ts` (dedup por URL; excluye perfiles thin noindex; varía con el scrape) |
| Páginas de valor de la tierra | 67 (15 provincias + 52 zonas) | `/campos/valor-hectarea/[provincia]/[zona]` desde `tierra-por-kilo.json` |
| Guías indexadas | 52 en 6 temas | `src/lib/data/guias.ts` → hub `/guias` |
| MCP tools | 30 (+ alias en castellano) | `src/app/api/mcp/route.ts` · registry `ar.com.consignatarias/cattle-market` v1.10.0 en el repo (v1.9.0 publicado el 22-10-2026 — ver `docs/mcp-distribucion.md`). El directorio que devuelve el MCP es neutral: no ordena ni marca por plan pago (v1.254.15). `consignatarias_band` y `price_dispersion_history` citan /banda (MCP 1.9.2) |
| Lotes de hacienda en vidriera | lo que dCaC publica cada día (catálogo acumulativo) | `src/lib/data/lotes-dcac.json` → `/lotes` |
| API endpoints | 180 under `src/app/api/` (23-12-2026) | route handlers (`route.ts` files) |
| Public Enterprise endpoints (auth-gated) | 2 — `/api/precios`, `/api/lots` | |
| Consignatarias (canonical) | 107 | `src/lib/data/consignataria-slugs.ts` (`getAllProfiles().length` — the public count) |
| Consignatarias (DB row count) | 130 | `consignatarias` table |
| Frigorificos | 1.129 | SENASA/MAGYP data (873 habilitados · 256 sin habilitación verificada; `frigorificos-summary.json`, generado el 21-12-2026) |
| Remates indexed | 1.574 total · 166 upcoming (23-12-2026) | `src/lib/data/remates.json` (daily scrape) |
| Provincias | 12 | |
| MAG consignatarias (master list) | 64 (23-12-2026) | `mag_consignatarias` table |
| INMAG daily series | 2340 rows (2015→today, 23-12-2026) | `mag_inmag_history` table |
| MAG sub-categorías diarias | 18 (hasta la v1.271.6 se guardaban 11) | `mag_prices_detailed` table |
| USD blue series | 5759 rows (2011→today, 23-12-2026) | `usd_blue_history` table |

---

## Daily data flow

```
14/16/18 ART scrape-auctions.yml       → remates.json + market-prices.json + lotes-dcac.json + lotes-matches.json (git commit → Vercel rebuild)
19:37 ART  mag-detailed-prices.yml     → mag_prices_detailed, Mon-Fri; GitHub often delays it to 22:30-00:30 ART (18 sub-cats; rehace las ruedas incompletas de los últimos 10 días; días de rueda según el INMAG)
19:42 ART  mag-lots-pipeline.yml       → mag_consignataria_sales_lots (lote-level, Mar a Vie)
(disabled) post-remate-outreach.yml   → lives in `.github/workflows/disabled/`; outreach to consignatarias after their auction (rate-limit 30d per recipient)
Mon 10 ART quota-alerts.yml            → email at 80%+ usage
Mon+Tue 10 ART weekly-newsletter.yml   → newsletter to subscribed users
```

All workflows live in `.github/workflows/`. Disabled ones (cost optimization) live in `.github/workflows/disabled/`.

---

## Project structure (skeleton)

```
src/
  app/
    page.tsx                          Landing
    (terminal)/                       Logged-in dashboard route group
      layout.tsx                      Top nav (INICIO / REMATES / CONSIGNATARIAS / FRIGORIFICOS / MERCADO / MIS GUÍAS / DASHBOARD / PLANES)
      cuenta/                         Account + API keys + reports
      admin/                          Admin-only — role='admin' in user_roles
        ops/page.tsx                  Observability dashboard (v1.14.0)
      consignatarias/[slug]/          Profile pages — SSG + 308 redirect for variant slugs (v1.13.3)
      frigorificos/[slug]/            Frigorificos profiles + province views
      remates/[slug]/                 Auction detail + province views, dynamicParams=false
      mercado/                        Market intelligence — INMAG, USD, derivatives
      enterprise/                     Enterprise API pricing + checkout
    api/
      precios/route.ts                Auth-gated v1.13.2 — 6 cats base or 16 with ?detallado
      lots/route.ts                   Auth-gated — lote-level data
      webhooks/                       rebill (HMAC + idempotency), auth, register (auth-gated v1.14.3)
      cron/                           14 internal cron route handlers
      admin/                          Admin-gated endpoints
      internal/                       cron-hook for workflow → ops_events bridge
  lib/
    api-auth.ts                       authenticate() — Bearer + 28-day quota
    api-keys.ts                       HMAC-SHA256 + pepper + timing-safe compare
    ops.ts                            logEvent + cron run helpers (uses waitUntil)
    rate-limit.ts                     In-memory IP rate-limit (P2: doesn't survive Fluid Compute cold start)
    email.ts                          Resend — FROM = noreply@consignatarias.com (transactional), FROM_PERSONAL = hola@consignatarias.com (outreach)
    data/
      remates.json                    Live (updated daily)
      market-prices.json              Live (updated daily)
      consignataria-slugs.ts          Canonical slug map + variant redirects
      [other .json files]             Static; some shadowed by Supabase tables, see audit
  components/                         Server + client; terminal-themed
  middleware.ts                       IP rate-limit + variant slug 308 redirects (v1.13.3)
scripts/
  scrape-auctions.mjs                 Daily scraper (live, in workflow)
  monthly-report/                     El Corredor monthly publish
  el-oraculo/                         Oráculo report skill
  archive/                            One-shot scripts from earlier eras (legacy)
supabase/migrations/                  Canonical migrations (one folder, no /migrations/ duplicate)
.github/workflows/                    29 workflows: 23 active, 6 in disabled/
docs/                                 Current strategic docs (Oráculo, Corredor, Brand). Pre-pivot stuff in docs/archive/
```

---

## Working conventions

- **Static data files in `src/lib/data/`** are partially shadowed by Supabase tables but several are still the *source of truth* (e.g. `mag-consignatarios.json` because `mag_consignatarias` table is empty). Verify before assuming DB is canonical.
- **Lotes de terceros (`/lotes`).** El inventario NO es nuestro: son los lotes que **deCampoaCampo** publica en sus dos páginas públicas de precios, tomados del JSON-LD `Product` de cada ficha (`scripts/scrapers/dcac-lotes.mjs`, 6 por página, catálogo acumulativo). Reglas: **no se recorre el rango de sku** (sería su base entera, no lo publicado), **no se toma su precio** —ponemos UNA referencia propia, la mediana del VR por categoría y peso— y, por decisión del 04-10-2026, **la página no nombra la fuente ni enlaza la ficha**. **Las fotos del lote SÍ se muestran** (decisión del 05-10-2026): se sirven desde el almacenamiento del aviso, no se copia ninguna imagen, y el glifo de marca de la categoría queda de respaldo para el lote sin foto. Advertido y asumido que la imagen es lo único del aviso con dueño: si llega un reclamo se apaga con `MOSTRAR_FOTOS = false` en la página y vuelve el glifo, sin tocar nada más. Lo que sí queda es la línea *"no somos los vendedores"*: sin eso la página implica que la hacienda es nuestra. El mapeo de sus subcategorías a las categorías que el VR mide vive en `A_CATEGORIA_VR` (vaca preñada → VACA, declarando que la prima por preñez se pacta aparte); **terneros/terneras quedan sin referencia a propósito** (el MAG no los opera por lote y MEJ es macho entero joven). Nuestros `producer_leads` NO se publican: cada tarjeta tiene precio + email y entra como `lote:<sku>` con intent `comprar` (`OfertaLote`). El cruce con los leads de compra abiertos lo hace `scripts/match-lotes-leads.mjs` → `lotes-matches.json` (sin datos personales). **La vidriera arranca con la oferta propia**: los `producer_leads` con intent `vender`, anonimizados por `scripts/lotes-propios.mjs` → `lotes-propios.json` (id interno, categoría, cabezas, provincia y fecha; **nunca** nombre, email, teléfono, mensaje **ni el precio que pidió** — publicar su piso es jugarle en contra, y el script se niega a escribir si detecta cualquiera de esos campos). Son los únicos lotes sobre los que hay mandato, así que van primero y con el badge "Directo del productor"; su oferta entrante entra como `oferta-<id>`.
- **Sitemap source** is `src/app/sitemap.ts`. Adding a route or slug? Make sure it gets emitted.
- **Migrations** are in `supabase/migrations/` only. Format: `YYYYMMDD_<slug>.sql`. Never edit applied migrations — add a new one.
- **API keys (`cnsg_live_*`)** require `API_KEY_PEPPER` env var set in Vercel. Never rotate the pepper without invalidating all keys.
- **Webhook secrets** are env vars; HMAC verification uses `crypto.timingSafeEqual`.
- **Admin gate** = `user_roles.role='admin'`. The owner email (`agro@memola.com.ar`) AND the founder personal (`jose.barnetche19@gmail.com`) both have admin.
- **Observability**: every authenticated request to `/api/precios`, `/api/lots` writes a row to `ops_events`. Visible at `/admin/ops`.
- **No secrets in mailto: links** — `mailto:agro@memola.com.ar` is correct; it's a real inbox. The Resend sender must use `@consignatarias.com` (only verified domain).
- **El gate de login es de cuenta, no de plan.** Desde v1.196.0 el detalle pide sesión: la primitiva de UI es `LoginGate` (`src/components/LoginGate.tsx`, cliente — leer la cookie en el server volvería dinámicas las landings SSG) y `ProReveal` la usa para todas las herramientas del productor. Las descargas se gatean del lado del servidor con `requireLoginForDownload()` (`src/lib/gate.ts`), que deja pasar los requests con API key. **Lo que queda siempre público** —y no se cierra sin sacar también su schema o su enlazado— es el número del día, los precios observados de cada firma (van con `DatasetSchema`, son cita GEO), los bloques de relacionados y los feeds `webcal://` (los baja Google Calendar sin cookies). Gratis ≠ anónimo: el productor sigue sin pagar.
- **Todo evento server-side va dentro de `waitUntil()`.** Vercel mata el fetch en vuelo cuando la función devuelve su respuesta, así que un `void fetch(...)` antes de un redirect se pierde en silencio. Vale para `ops.logEvent`, para `hmuTrack` (howmuchusers.wtf) y para cualquier tracker nuevo.
- **MCP surfaces stay in sync.** Any change to MCP tools (add/remove/gating/pricing) must update ALL FOUR surfaces in the same PR: (1) `src/app/api/mcp/route.ts` — tool descriptions + the `instructions` string in `initialize`, (2) `/mcp` page — `TOOLS` array + footnote copy, (3) `src/app/llms.txt/route.ts` — tool list + access/pricing paragraph, (4) `src/app/llms-full.txt/route.ts` — the MCP callout. x402 pricing (US$0.05 tropa / US$0.10 arrendamiento / **US$0.25 serie INMAG completa** / PRO al blue) lives in the endpoint specs under `src/app/api/x402/` — if it changes, the copy in all four surfaces changes with it. **Desde v1.223.0 el server MCP NO tiene techo ni cupo en ninguna de sus 24 tools** (de-gateo del 03-10-2026): las dos series históricas van completas y las valuaciones no tienen tope diario. Lo que se cobra es la **descarga masiva** fila por fila (`/api/x402/*`, exports Enterprise) y la **redistribución** (`/licencia-datos`) — la frontera es el bulk y el derecho de uso, no la consulta. La doctrina, con los números que la fundan (el techo tocaba 22 de 11.231 llamadas, todas de escáneres), vive en `src/app/api/mcp/mcp-doctrina.test.ts`; `aplicarTecho()` sigue en `src/lib/inmag-historico.ts` porque lo usa el endpoint x402.
- **Agente, mesa y privacidad de leads (desde v1.235–v1.252).** Un solo motor trabaja los `producer_leads`: el agente (`src/lib/agente/`, `/admin/agente`). No se construye un segundo motor ni un segundo tablero. Lo que carga un tercero (`source` `mcp:%` o `demanda_compra:%`) entra en `needs_review` y el agente no lo toma (`tomable()` en `verificacion.ts`) hasta que la persona confirma (doble opt-in) o José lo verifica. **Nunca publicar conteos exactos ni volumen de leads**, aunque estén agregados: solo rangos y grupos de 2 o más (k-anonimato de `/mercado/demanda` y `market_match`). Nunca revelar el contacto de la contraparte. Si trabajan varias sesiones a la vez: cada zona tiene un dueño, la versión se pone al mergear y los PRs entran de a uno, rebaseando el siguiente.
- **Conflictos en `package.json` o `pnpm-lock.yaml`: nunca se toma un lado entero.** Se toma el de `main` y se cambia solo `version`; después, `pnpm install --frozen-lockfile` tiene que pasar. En la v1.250.0 un rebase tomó el `package.json` de la rama, borró los parches de seguridad de la v1.249.1 y Vercel no desplegó (`ERR_PNPM_LOCKFILE_CONFIG_MISMATCH`). Lo corrigió la v1.250.1.
- **El manifiesto del registry es la QUINTA superficie, y es la única que un humano lee al navegar un directorio.** Vive en `mcp-registry/server.json` (+ `server.json` y `public/.well-known/mcp/server.json`). Si se agregan tools que cambian *de qué se trata* el server, subir `version` y republicar (`mcp-registry/PUBLISH-RUNBOOK.md`). **Límite duro: 100 caracteres de descripción.** La clave privada vive en `~/.mcp-keys/consignatarias-mcp.pem` — sin ella no se puede republicar, pero el namespace está anclado al DOMINIO (TXT en el apex), así que siempre se puede regenerar.

---

## Commits, push y builds (regla de José, 28-12-2026)

- **Commits locales todas las veces que haga falta; NO hacer `git push` hasta que José diga "subilo".** Al terminar algo que quedó andando, avisarle que está listo para subir. Subir al menos una vez por día, para tener respaldo.
- Las tareas programadas que ya hacen push (GitHub Actions y el fetch local NEA) siguen igual.
- **Vercel construye por push, no por commit**: 50 commits en un push son un solo build.
- `scripts/ignore-build.sh` decide si se construye, comparando contra el último deploy publicado. Datos que esperan al próximo build: demanda por ficha, precios internacionales, NEA, lotes de terceros y remates de las corridas de respaldo. Un JSON nuevo en `src/lib/data/` construye enseguida salvo que se agregue ahí. Si se toca el script: `bash scripts/ignore-build.test.sh`.
- `[skip ci]` en el último commit del push saltea el build aunque los anteriores traigan código: no usarlo al subir varios juntos.
- Antes de subir: `git pull --rebase origin main` (los bots commitean datos varias veces por día).
- Contexto y pendientes: [docs/decisions/2026-12-28-infra-y-builds.md](docs/decisions/2026-12-28-infra-y-builds.md).

---

## Common commands

```bash
pnpm install
pnpm dev                     # http://localhost:3000
pnpm build                   # SSG generation (~3.400 routes)
pnpm start                   # production server

# manual data refresh
node scripts/scrape-auctions.mjs       # update remates + market prices
gh workflow run mag-detailed-prices.yml # trigger MAG cron manually

# typecheck before commit
npx tsc --noEmit
```

---

## Where to look when

| Question | File |
|---|---|
| "What changed in version X?" | `CHANGELOG.md` |
| "What's planned for vX.Y?" | `ROADMAP.md` |
| "How do I add a new auction source?" | `scripts/scrape-auctions.mjs` + relevant scraper function |
| "Where's the API contract?" | `/api-docs` (live page) + route handlers |
| "Is this slug variant or canonical?" | `src/lib/data/consignataria-slugs.ts` |
| "Why is X being throttled?" | `src/lib/rate-limit.ts` + `src/middleware.ts` |
| "What's broken right now?" | `/admin/ops` dashboard (live) |
| "What's the strategic direction?" | `docs/EL-ORACULO-FRAMEWORK.md` + `ROADMAP.md` (post-2026-04-29 data-layer thesis) |
