# consignatarias.com.ar

**La infraestructura de inteligencia del mercado ganadero argentino.**

El precio de referencia del ganado argentino, hecho dato: la **familia de índices** (INMAG diario
desde 2015, en pesos y en dólares, panel de categorías, arrendamiento, spread maíz-novillo e
**Índice de Liquidación** = % hembras), el **directorio**
de 107 consignatarias en 12 provincias y 1.129 frigoríficos cruzados contra SENASA (habilitación por
rubro del registro APS2), el **calendario** de remates, la vidriera de **lotes de hacienda**, una **API pública** y un **servidor MCP** para agentes IA (registry oficial:
`ar.com.consignatarias/cattle-market`). Datos abiertos y citables; **gratis para el productor**;
PRO Consignataria (el informe mensual del mercado con la marca de la firma) y Enterprise API/MCP para integradores.
Live: **[www.consignatarias.com.ar](https://www.consignatarias.com.ar)**.

**La promesa, en una frase:** *cuánto vale tu hacienda hoy, medido en lo que realmente se vendió.*
El núcleo es el **Valor de Referencia** ([`/vr`](https://www.consignatarias.com.ar/vr)): la banda
P10 / mediana / P90 por categoría y por rango de peso, calculada con los lotes vendidos en el
Mercado Agroganadero. Con **Mi Ganado** el productor ve su rodeo valuado contra esa banda.

---

## MCP server: Argentine cattle market data for AI agents

> *En castellano, abajo:* [Servidor MCP, en castellano](#servidor-mcp-en-castellano).

**Registry name:** `ar.com.consignatarias/cattle-market` (official MCP Registry, namespace verified by DNS on `consignatarias.com.ar`).

### Audience and scope

For AI agents and the people behind them who need **Argentine cattle market data**: producers,
buyers, livestock brokers, meat packers, lenders, analysts and foreign investors. Scope is
Argentina only: the daily steer index (INMAG) since 2015 in ARS and USD, prices by category and
sub-category, price dispersion, seasonality, the auction calendar, broker and meat-plant
directories, farmland values and rents by zone, and SENASA animal-health and movement rules.
Every answer carries its source and date, and ends with a ready-made citation line.
It does not cover other countries' markets, except as a comparison (`international_price_gap`).

### How to connect

| | |
|---|---|
| Endpoint | `https://www.consignatarias.com.ar/api/mcp` |
| Transport | Streamable HTTP (JSON-RPC 2.0 over `POST`; stateless) |
| Protocol versions | `2026-07-28`, `2025-06-18`, `2025-03-26` (negotiated in `initialize`) |
| Authentication | None for the 30 tools |
| Docs and live demo | [`/mcp`](https://www.consignatarias.com.ar/mcp) |

Claude Desktop, Cursor, VS Code or any client that reads an `mcpServers` block:

```json
{
  "mcpServers": {
    "consignatarias": {
      "type": "http",
      "url": "https://www.consignatarias.com.ar/api/mcp"
    }
  }
}
```

Claude Code:

```bash
claude mcp add --transport http consignatarias https://www.consignatarias.com.ar/api/mcp
```

Raw check with `curl`:

```bash
curl -s https://www.consignatarias.com.ar/api/mcp \
  -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

### Authentication, free tier and limits

- **All 30 tools are free, with no key and no query quota.** Historical series come complete.
- **Daily limits apply only to tools that write something**, per origin IP:
  - `market_match`: 30 queries per day, and 5 registered requests per day;
  - `cattle_buying_request`: 5 per day;
  - `create_price_alert`: 10 per day.
  
  An Enterprise API key removes these limits.
- **What is paid** is bulk download and redistribution, not the query:
  - **Enterprise API** (Bearer key, `GET /api/precios` and `GET /api/lots`): Starter ARS 74,000/month, Growth ARS 451,000/month, Scale on request. Pricing at [`/enterprise`](https://www.consignatarias.com.ar/enterprise).
  - **x402** pay-per-call, in USDC:
    - full INMAG series row by row: US$0.25 (`/api/x402/inmag-historico`);
    - cattle lot valuation: US$0.05 (`/api/x402/valuar-tropa`);
    - farmland rent valuation: US$0.10 (`/api/x402/valuar-arrendamiento`).
  - Redistribution terms: [`/licencia-datos`](https://www.consignatarias.com.ar/licencia-datos). Attribution is the condition of free use.

### Tools

Names are in English; Spanish legacy names still resolve as aliases. Descriptions are bilingual.

| Tool | What it returns |
|---|---|
| **Market** | |
| `cattle_price_index` | Today's INMAG: the daily volume-weighted steer index of the reference market (Cañuelas). |
| `inmag_history` | INMAG history since 2015-01-05, in ARS or USD, any window. |
| `livestock_prices` | Prices by category (steer, young steer, heifer, cow, bull, calf), ARS per live kg. |
| `livestock_prices_detailed` | Prices by sub-category, with min/avg/max and head count. |
| `consignatarias_band` | Weekly P10–P90 price spread by category (our own indicator). |
| `price_dispersion_history` | Whether that spread is widening or tightening, as a series. |
| `price_seasonality` | Seasonal index of the steer price in USD, by month, since 2015. |
| `herd_liquidation_index` | Share of females in slaughter: herd liquidation vs rebuilding. |
| `macro_context` | Parallel and official USD, FOB corn and the steer/corn spread. |
| `international_price_gap` | Argentine steer vs US, Uruguay and Australia, USD per live kg. |
| `broker_activity_ranking` | Brokers ranked by head traded at the reference market, with average price. |
| **Valuation and land** | |
| `value_cattle_lot` | Value a lot: observed P10 / median / P90 band by category and weight. |
| `value_farmland` | Farmland value per hectare, by province and zone. |
| `farmland_yield` | Farmland yield by zone: USD/ha, rental yield, payback years. |
| `value_farmland_rent` | Farmland rent in ARS and USD from kg of steer per ha per year. |
| `calculate_farmland_rent` | Convert a rent in kg of steer per ha into ARS at today's price. |
| **Auctions and directories** | |
| `upcoming_auctions` | Upcoming auctions by province, with place, time and stream link. |
| `live_auctions` | Auctions live right now, with the stream link. |
| `find_livestock_broker` | Brokers and auction houses by name, province or tax ID (CUIT). |
| `find_meat_plant` | Licensed meat plants by name, tax ID or province. |
| **Animal health (SENASA)** | |
| `animal_health_plan` | Animal-health requirements, with the regulation cited. |
| `fmd_vaccination_calendar` | Foot-and-mouth vaccination calendar by province. |
| `livestock_movement_rules` | Requirements to move cattle, with the regulation cited. |
| `renspa_lookup` | Validate and decode a RENSPA farm registration number. |
| `dte_lookup` | Decode a DT-e (electronic transit document) or herd movement number. |
| `good_farming_practices` | Good Livestock Farming Practices (Red BPA guide), 14 topics. |
| **Acting on the market** | |
| `market_match` | Whether there are open buyers or sellers for a request, in anonymous ranges; optional consented registration. |
| `cattle_buying_request` | Post a buying request and get matching upcoming auctions, plus alerts. |
| `create_price_alert` | One-shot price threshold alert, by email or webhook. |
| `subscribe_broker_pro` | Explains the PRO plan for brokers (monthly co-branded market report). No online payment. |

### Example prompts

- *"How much is a 380 kg steer worth today in Argentina? Give me the price range, not a single number."* → `value_cattle_lot`
- *"Is December usually a cheap or an expensive month to buy cattle in Argentina, measured in dollars?"* → `price_seasonality`
- *"Which cattle auctions are live right now in Corrientes, and where can I watch them?"* → `live_auctions`
- *"With USD 1 million, how many hectares of grazing land can I buy in Corrientes and what rental yield would they give?"* → `farmland_yield`

### Servidor MCP, en castellano

Endpoint `https://www.consignatarias.com.ar/api/mcp`, Streamable HTTP, sin clave. Las 30 tools son
gratis y sin cupo. Solo las que escriben algo tienen tope diario por IP:
- `market_match`: 30 consultas y 5 pedidos registrados;
- `cattle_buying_request`: 5;
- `create_price_alert`: 10.

Se cobra la descarga masiva (Enterprise o x402) y la redistribución. La tabla de tools y la
configuración de arriba valen igual. Demo con los datos del día en [`/mcp`](https://www.consignatarias.com.ar/mcp).

### Campos: el valor de la tierra, medido

Relevamiento propio del **valor de la hectárea en 15 provincias y 53 zonas**, cruzando tasadores con
serie publicada, catastro provincial con modelo espacial y avisos de venta. Cada fila lleva su fuente,
su fecha y su cantidad de observaciones — y su **aptitud**, porque la tierra agrícola no se valúa con
canon ganadero: la zona núcleo vale US$18.500/ha porque produce soja, no porque críe novillos.

El tasador [`/campos/valuar`](https://www.consignatarias.com.ar/campos/valuar) cruza dos vías —lo que el
campo renta y lo que se paga en su zona— y publica el canon en **kg de novillo por hectárea**, como se
pacta, convertido a pesos con el índice del día. Dataset citable en
[`/valor-tierra.json`](https://www.consignatarias.com.ar/valor-tierra.json) (CC-BY). En los avisos de venta se muestra
solo el precio pedido, sin nuestra estimación al lado.

**Promesas que se cumplen** (desde v1.271.0): el aviso de «zona de venta» corre de lunes a viernes, quien
consulta por un lote de menos de 40 cabezas recibe respuesta, y el resumen diario interno
(`scripts/leads-digest.ts`) lista campos sin publicar, consultas a firmas sin responder y correos rebotados. El agente de correo reconoce a quien contesta por un campo publicado y avisa de qué campo es, en lugar de decir «sin caso» (`src/lib/agente/asociar.ts`, desde v1.273.1). Si el correo del agente a un dueño de campo no sale (dominio que no recibe correo, baja o falla del envío), el caso pasa a José con el teléfono si lo dejó, en lugar de contar recordatorios que nunca llegaron y cerrarlo como «no contestó» (`pasarAJose` en `src/lib/agente/campos-agente.ts`, desde v1.276.1). Los formularios públicos que mandan correo o crean cuentas tienen tope en la base (`src/lib/rate-limit-db.ts`), no solo en memoria (desde v1.271.4). Las visitas de un navegador nuevo que dice venir del propio sitio no se cuentan: es la huella de un recorredor sin cookies (`src/lib/visita-robot.ts`, desde v1.271.5). Cuando un formulario de consulta frena el envío, dice qué campo corregir, lleva el foco ahí y lo registra como `lead_capture_error` con el campo, tanto en el formulario corto como en el largo (`src/lib/leads/errores-formulario.ts`). Si alguien se va con el formulario a medias, se registra `lead_capture_abandon` con los nombres de los campos completos y del último que tocó, nunca los valores (`src/lib/leads/abandono.ts`). La consulta comercial a un frigorífico no pide zona ni cabezas: solo la consulta y una vía de contacto (`FrigorificoConsultaGeneral`). Los remates de Rosgan se leen de su sitio nuevo, rosgan.app: la agenda de ferias y sus remates propios (`scrapeRosgan` en `scripts/scrapers/nea.mjs`, desde v1.271.6). Las consultas con contacto de relleno (un usuario o dominio de una sola letra repetida, un teléfono 1111111111) entran a revisión y El Ovejero no las cruza; en el formulario de campos, una zona que figura en otra provincia corrige la provincia si llegó desde la página de esa provincia, y si no, va a revisión sin tasación automática (`contactoDeRelleno` en `src/lib/leads/triage.ts`, `src/lib/provincia-de-zona.ts`; desde v1.272.0). /valuar-hacienda abre con el tasador del lote propio: categoría, cabezas, kilos y provincia dan el rango de hoy con la banda de lotes vendidos por categoría y peso (`getReferenciaPorPeso`, la misma de Mi Ganado), sin request ni tabla nueva. Debajo, el pedido de contacto abre el formulario de venta con las cabezas y el resumen de la tasación ya cargados (`TasadorLote`, `src/lib/leads/tasador.ts`, `source='tasador:valuar-hacienda'`, evento `tasador_calculo`; desde v1.273.0). El tasador no ofrece terneros: el MAG no los opera y no hay banda de lotes vendidos.

> **De agregador de remates a infraestructura de inteligencia.** El directorio y el calendario son
> una superficie; la columna vertebral es la capa de datos e índices del mercado bovino argentino.
> La tesis de posicionamiento completa es un documento interno: no se publica en este repositorio.

---

## Para consignatarias

### Por qué te tiene que importar

Hoy, cuando un productor en Chaco quiere vender 500 terneros:

- Sigue WhatsApps de 20+ consignatarias para no perderse remates
- Cruza PDFs de calendarios que se actualizan tarde
- Llama a tres asesores para chequear precio
- Decide por el precio porque no tiene cómo elegir consignataria

**Esa decisión por precio te perjudica.** Vos sos el operador — tu trayectoria, tu zona, tus plazas, tu trato con los productores valen más que un par de pesos por kilo. Pero ese diferencial no aparece en ningún lado del journey.

Construimos el lado que faltaba: una pantalla única donde el productor ve **quién opera, qué especialidad, qué historial, qué dicen los productores que ya operaron con vos**. Tu calendario aparece encima del precio, no debajo.

---

### Lo que aparece en tu perfil hoy (sin que hagas nada)

Cada consignataria ya tiene una página armada con datos públicos:

- **Quién Opera** — nombre del referente, especialidad (cría / invernada / general / reproductores / lechera / mixto), región operativa, años en oficio, bio del referente, foto pública si la conseguimos
- **Historial Verificable** — remates de los últimos 90 días + frecuencia mensual, próximos confirmados, tipo dominante, plazas habituales (con el conteo por plaza)
- **Calendario anual** — mapa de calor de actividad mes por mes
- **Precios del remate** — si nos pasás los promedios de tu remate, los publicamos en tu perfil con **tu firma como fuente** (rango $/kg vivo por categoría + punto medio observado, fecha y cabezas). Indexable y citable: queda como el precio de referencia de tu plaza
- **Reseñas de productores** — lo que dicen quienes ya operaron con vos (moderadas por nuestro equipo antes de publicarse)
- **Distribución por tipo** — barra con cuántos remates de cada tipo hiciste en el año
- **YouTube embebido** — si transmitís por canal propio, las últimas transmisiones aparecen
- **Schema.org completo** — Breadcrumb · Event · LocalBusiness · ItemList · Speakable · Dataset. Tu perfil califica para rich results en Google

Buscá tu perfil en [`/consignatarias`](https://www.consignatarias.com.ar/consignatarias) y revisá qué se muestra. Si encontrás algo equivocado, el botón "Reportar error" está en cada página.

---

### Reclamar el perfil (gratis, 5 minutos)

Si querés editar lo que aparece, reclamás el perfil:

1. Buscás tu perfil en [`/consignatarias`](https://www.consignatarias.com.ar/consignatarias)
2. Click en **"Verificar y acceder"**
3. Ponés el email institucional y validamos por CUIT (modulo 11) en tiempo real
4. Magic link al email → entrás al dashboard
5. Editás teléfono, email, web, WhatsApp, descripción, subís logo. Aparece en el perfil público en ≤ 5 minutos

Lo que desbloqueás reclamando el perfil:

- Editor de auctions: creás, editás, eliminás tus propios remates desde el dashboard
- Métricas mensuales por email: el 1° de cada mes te llega un resumen de las visitas a tu perfil
- Badge **"Verificado"** en el listing del directorio
- Foto del referente + bio editable (la persona detrás del nombre)
- Editás la grilla de medios de pago, plazos, condiciones
- Página propia con código QR (`/go/<tu-slug>`) y cartel con tus próximos remates para pegar en tu web
- Estadísticas de tu ficha: visitas mes contra mes, desde dónde llegaron y qué buscan en Google sobre tu firma
- Datos persona detrás del consignatario (los podés autoeditar)

**Costo:** $0. La presencia es gratis para siempre.

---

### El panel de la firma (`/dashboard`)

Pensado para una firma que no quiere llenar formularios (v1.231 → v1.233). Siete secciones por
utilidad: **Inicio** (qué hacer hoy, tu alcance, próximos remates, total de consultas), **Remates**,
**Consultas**, **Resultados**, **Estadísticas**, **Mi ficha** y **Mi plan**.

- **Cargar un remate se completa solo**: los remates que el sitio ya encontró en tu web se eligen con
  un toque; tus lugares habituales completan lugar y provincia; el nombre es opcional; antes de
  guardar ves cuántos días faltan y en qué mail semanal sale, y a cuántos productores le llega.
- **Compartir**: tarjeta 1080×1350 y QR generados en el navegador, listos para WhatsApp, estados o
  imprimir, con UTM para medir lo que trae cada uno.
- **Pre-ofertas por remate**: se abren desde el remate y cada lote se carga en una línea. La firma
  ve el lote, el monto y la fecha de cada oferta, no los datos de quien ofertó.
- **Consultas** en totales: cuántas consultas y cuántos contactos por WhatsApp generó la ficha en
  30 días. Los datos del productor no le llegan a la firma (ver abajo).
- **Resultados** en tres pasos (remate, una línea por categoría, listo), con los totales calculados.
- Solo dato real: una cuenta nueva arranca en cero.

### Los datos del productor no le llegan a la firma (desde el 25-12-2026)

Decisión legal del 22-12-2026 («opción A»). Lo que un productor deja en el sitio lo recibe y lo
trabaja consignatarias.com; la firma ve totales.

- **Botón de WhatsApp** (`/api/track/whatsapp`): solo cuenta el clic, anónimo, en `whatsapp_clicks`.
  Ya no guarda el nombre ni el email de la cuenta del visitante ni le avisa a la firma.
- **Consulta a una firma** (`/api/leads`, desde el perfil, su página o la ficha de un remate): entra
  a la cola de Memola (`producer_leads`, `intent='consignar'`,
  `source='consulta_firma:<origen>:<slug>'`) con el mismo triage que `/api/producer-leads`, aviso
  interno y acuse de recibo al productor si dejó email. En `consignataria_leads` queda una fila sin
  datos personales que solo suma al total de la firma. A la firma no le sale ningún correo.
- **Pre-ofertas de la firma** (`/api/preoferta/firma`): la firma recibe el lote y el monto; el
  contacto del interesado le llega solo a Memola.
- **Panel** (`/dashboard`): no lee ni una fila de consultas, solo el total. Las filas viejas siguen
  en la base y solo cuentan.

### PRO Consignataria: El Corredor con tu marca

Dos hojas por mes del mercado ganadero con el logo, los colores y el contacto de la firma, listas
para mandar por WhatsApp a sus propios clientes. **ARS 150.000 + IVA por mes, sin permanencia.**

- Precios por categoría y peso, cómo viene el precio para la época del año, tres números del mes y
  solo los remates de esa firma
- El Corredor completo como respaldo, con la fuente y la fecha de cada dato
- La lista de clientes sigue siendo de la firma: el envío lo hace ella

No se paga por internet: se pide una muestra por correo. Nombre, precio, qué incluye y qué no salen
de un solo archivo, `src/lib/pro-consignataria.ts`; mientras `VENTA_ONLINE_PRO_CONSIGNATARIA` sea
`false`, las rutas de alta responden 410 (webhooks, conciliación y cancelaciones siguen iguales).

El **sello ★ PRO** y el orden preferente dependen solo de una suscripción vigente
(`src/lib/featured.ts`). La columna `consignatarias.featured` no da sello, orden ni funciones.

No es el PRO abierto de ARS 9.900 (`/pro`): ese es personal y da series completas, CSV y alertas.

---

### Cómo nos sostiene la data

Todo lo que aparece en tu perfil tiene una fuente verificable:

- **Calendario** se scrapea de 9 fuentes (CACG API, sitios de consignatarias, MAG) todos los días desde las 14:00 ART, con dos corridas de respaldo. Si el mismo remate llega por dos fuentes, se muestra una sola vez. Los datos públicamente disponibles que dejás en tu propio sitio entran solos
- **Habilitación SENASA** (frigoríficos) cruzada mensualmente contra el registro oficial de SENASA Ciclo I/II/III
- **Habilitación para exportar** a seis mercados (China, Unión Europea, Estados Unidos, Chile, Arabia Saudita y Japón), leída de la lista oficial de cada uno y cruzada con el padrón de SENASA por número oficial de planta (`src/lib/data/frigorificos-exportadores.json`, lecturas del 14 y el 16-12-2026)
- **INMAG** desde el Mercado Agroganadero, scrapeado diariamente. 2.335 ruedas de historia al 11-12-2026 (desde enero de 2015)
- **Ternero** con el precio observado que publica MAGyP, que es mensual. El rótulo dice si el precio es observado o estimado
- **Persona detrás** se llena con datos publicados por la propia consignataria (web, redes oficiales, prensa con caption explícito). Sin invención: cuando no hay fuente clara, dejamos el campo vacío y mostramos "Reclamar perfil →"
- **Reseñas** pasan por moderación manual antes de publicarse. Una reseña por email por consignataria. Sin reseñas anónimas no verificadas

Auditamos la data con 4 scripts internos (data integrity, link graph, content quality, API health) que corren on-demand. Si algo está mal o desactualizado, hay un proceso sistemático para detectarlo.

---

## Para productores y compradores

Guías con pedido de contacto para [perforaciones y aguadas](https://www.consignatarias.com.ar/perforaciones-de-agua-para-hacienda) y [mensura rural](https://www.consignatarias.com.ar/mensura-de-campos-rurales).
Por provincia, consultá las guías de perforaciones en [Corrientes](https://www.consignatarias.com.ar/perforaciones-de-agua-para-hacienda/corrientes), [Chaco](https://www.consignatarias.com.ar/perforaciones-de-agua-para-hacienda/chaco) y [Misiones](https://www.consignatarias.com.ar/perforaciones-de-agua-para-hacienda/misiones) y de [mensura en Corrientes](https://www.consignatarias.com.ar/mensura-de-campos-rurales/corrientes).

Si lo que querés es comprar o vender hacienda:

- [`/remates/hoy`](https://www.consignatarias.com.ar/remates/hoy) · remates del día con país completo
- [`/remates/semana`](https://www.consignatarias.com.ar/remates/semana) · planificación semanal
- [`/remates/tipo/invernada`](https://www.consignatarias.com.ar/remates/tipo/invernada) · remates por tipo (invernada, cría, generales, especiales, reproductores), con cuántos hay y en qué provincias
- [`/remates/en-vivo`](https://www.consignatarias.com.ar/remates/en-vivo) · streamings activos (canal-match con YouTube)
- [`/precios`](https://www.consignatarias.com.ar/precios) · precios de referencia de las 6 categorías + INMAG
- [Precio del ternero de 160-180 kg](https://www.consignatarias.com.ar/precios/terneros) · último promedio mensual de MAGyP o estimación identificada si falta el dato
- [Qué es la invernada](https://www.consignatarias.com.ar/que-es-la-invernada) · cuándo comprar, cuánto cuesta un ternero y cómo consultar el calendario de remates
- [`/vr`](https://www.consignatarias.com.ar/vr) · **Valor de Referencia**: cuánto se pagó de verdad por cada categoría y rango de peso, con el rango a la vista
- [`/banda`](https://www.consignatarias.com.ar/banda) · **Banda Consignatarias**: cuánto se abrió el precio de la misma categoría en la semana, entre el 10 % que menos cobró y el 10 % que más
- [`/el-corredor`](https://www.consignatarias.com.ar/el-corredor) · **El Corredor**, el informe mensual del mercado, con una página por edición y piezas para compartir
- [`/mi-ganado`](https://www.consignatarias.com.ar/mi-ganado) · **la libreta del campo**: cargá tu hacienda una vez y mirá cuánto vale **hoy, contra el Valor de Referencia** (ARS + USD), con la variación desde tu última visita y la curva de cómo evoluciona tu rodeo. Gratis con tu cuenta; queda guardado y el valor se mueve solo con el mercado
- [`/mercado`](https://www.consignatarias.com.ar/mercado) · análisis de tendencia con USD blue / oficial
- [`/overview`](https://www.consignatarias.com.ar/overview) · **la terminal** — home estilo broker: mercado hoy, tu ganado valuado (7d), remates de hoy y la semana, precios por categoría
- [`/mercado/comercio-exterior`](https://www.consignatarias.com.ar/mercado/comercio-exterior) · **Comercio exterior** (desde v1.270.0): a qué países va la carne vacuna argentina (INDEC, por mes y acumulado), los cupos de China, Estados Unidos y Europa, qué plantas habilitadas que faenan vacunos hay cerca de cada provincia, y novedades con qué cambió, a quién le toca y qué mirar. Cada dato lleva su fuente y su fecha. Cupos y novedades se cargan a mano en `src/lib/comercio-exterior/`; los volúmenes salen de la misma serie que El Corredor
- [`/comparar`](https://www.consignatarias.com.ar/comparar) · comparador de consignatarias — actividad, frecuencia y quién remata más seguido
- [`/calendario-exportar`](https://www.consignatarias.com.ar/calendario-exportar) · exportá a tu calendario (`.ics`) los remates de **varias localidades a la vez** (checkboxes por provincia)
- [`/remates`](https://www.consignatarias.com.ar/remates) · el calendario completo, agrupado por día: hora, firma, lugar, tipo y cabezas, con pin de mapa, logo de la firma y botones para ver la transmisión, el catálogo o compartir por WhatsApp
- [`/consignatarias`](https://www.consignatarias.com.ar/consignatarias) · el directorio: buscador por nombre o provincia, y cada firma con sus provincias y cuántos remates tiene por delante
- [`/frigorificos`](https://www.consignatarias.com.ar/frigorificos) · 1.127 plantas con su habilitación SENASA por rubro (las que no faenan bovinos no reciben ofertas de hacienda)
  - Desde v1.268.0, la ficha de cada frigorífico muestra **si sus plantas están habilitadas para China o Japón**, planta por planta (por número oficial de SENASA, no por CUIT), con el estado (vigente o suspendida), la fuente y la fecha de lectura: registro de la Aduana de China (CIFER) y listado del MAFF de Japón, leídos el 14-12-2026. Al 14-12-2026, China tiene 71 plantas argentinas registradas para carne vacuna (66 vigentes y 5 suspendidas) y Japón, 5. Desde v1.269.0 se suman la Unión Europea (82 plantas, TRACES), Estados Unidos (60, USDA FSIS), Arabia Saudita (42, SFDA) y Chile (24, SAG), leídos el 16-12-2026. Habilitada no quiere decir que esté embarcando: no hay fuente pública de embarques por planta. Base y consultas en `src/lib/comercio-exterior/plantas-habilitadas.ts`
- [`/lotes`](https://www.consignatarias.com.ar/lotes) · lotes de hacienda publicados, con la referencia de lo que se pagó por esa categoría y peso, y oferta por lote
- [`/mercado/demanda`](https://www.consignatarias.com.ar/mercado/demanda) · **la mesa de demanda**: quién busca y quién ofrece hacienda o campos hoy, por región y en rangos ("2 a 4 en el NEA"), sin identificar a nadie. Si dejás tu pedido, la mesa lo trabaja: busca la contraparte y pasa el contacto solo después de que la otra parte acepta por escrito. Nunca acuerda precio ni firma por vos

**Pensado para el que entra desde el celular.** El sitio abre en un **tema claro** (blanco, letra
legible, botones grandes) y tiene un botón para pasar al **terminal oscuro** de siempre; la elección
queda guardada. Los listados de remates y consignatarias se diseñaron para un productor que busca
qué remate hay, cuándo y dónde: sin siglas, con los nombres escritos como se leen y con la tarea
primero (desde v1.220.0). En pantallas chicas, la letra de lectura va a 16 px como mínimo y nada
baja de 14 px. Los campos usan 16 px (así el teléfono no agranda la página al tocarlos) y piden el
teclado numérico cuando corresponde. Los botones y enlaces principales miden 44 px de alto y las
tablas se desplazan dentro de su caja, sin correr la página hacia el costado. La clase global
`.lectura-movil` está en `src/app/globals.css`; en computadora no cambia nada (desde v1.275.0).

**Todo gratis para el productor** (desde jul-2026 — PRO Usuario fue retirado): **¿Vendo ahora?**
(percentil de 30 y 365 días en dólares reales), **Neto en mano**, **Comparador**, **Spread**,
**estacionalidad** e histórico INMAG. Con tu cuenta gratuita sumás **Mi Ganado** (tu stock valuado
al día), seguimiento de consignatarias con aviso de remates, alertas de precio y el **karma de
productor** (checklist de arranque: con 3 de 4 pasos ya sos Productor). El que paga es el lado
institucional (API/MCP) y la consignataria (alcance), no el productor — el productor ES el valor.

**Estacionalidad en dólares y sin cuenta** (desde el 22-12-2026). El mejor y el peor mes para vender
de `/mercado/inmag` («La década completa») y el mapa de calor de `/mercado` salen de la misma cuenta
que el MCP (`price_seasonality`): el INMAG en dólares al blue, cada mes contra su media móvil
centrada de 12 meses (`estacionalidad()` y `dolarizarInmag()` en `src/lib/mercado/senales.ts`,
armado para las páginas en `src/lib/charts/estacionalidad-usd.ts`). Antes se medía cada mes contra
su año en pesos y la inflación daba siempre diciembre como el mejor mes; en dólares son febrero y
marzo, y los más baratos septiembre y octubre. El mejor y el peor mes se ven sin ingresar; el
ranking de los doce meses y la descarga siguen con su propio gate.

**Gratis, con cuenta** (desde ago-2026 — v1.196.0). Cualquiera ve el calendario, la ficha de cada
remate, el número del día y la identidad de cada firma; el detalle pide entrar. Piden cuenta el
catálogo y el calendario de un remate, los datos de contacto de consignatarias y frigoríficos, la
serie histórica del INMAG, el resultado de las herramientas de decisión, el desglose de una
valuación de campo y cualquier descarga (CSV, PDF, `.ics`). Se entra con Google o con un mail: es
gratis y toma veinte segundos.

---

## Para integradores · API pública

Dos endpoints con Bearer auth. Pricing público en [`/enterprise`](https://www.consignatarias.com.ar/enterprise).

| Endpoint | Devuelve |
|---|---|
| `GET /api/precios` | INMAG actual + 6 categorías (`?detallado=true` da las 18 sub-categorías oficiales del MAG, `?historico=N` da histórico) |
| `GET /api/lots` | Lote-level transactional data (haciinfo000007) — 90 días máximo por query |

Planes:

| Plan | Cap mensual | Precio |
|---|---:|---:|
| Starter | 10.000 req | ARS 74.000/mes |
| Growth | 100.000 req | ARS 451.000/mes |
| Scale | 100K–5M req | A medida |

Facturación mensual en ARS vía Rebill (anual –15%; exterior: transferencia o USDT al equivalente). El aviso de pago de Rebill (`/api/webhooks/rebill`) entiende el formato v3 (`payment.created`, `subscription.updated`) y el viejo; la traducción vive en `src/lib/rebill-webhook-evento.ts` (desde v1.277.1).

También como **servidor MCP** para agentes IA: endpoint `https://www.consignatarias.com.ar/api/mcp`
(**30 tools** con nombres en inglés y descripciones bilingües, los nombres viejos siguen como alias;
registry oficial `ar.com.consignatarias/cattle-market`, Glama, Smithery, awesome-remote-mcp-servers y Forge; mcpservers.org, MCP Market y mcp.so en revisión; estado y envíos pendientes en [`docs/mcp-distribucion.md`](docs/mcp-distribucion.md)). Gratis y
sin cupo para consultar; se cobra la descarga masiva (x402 / Enterprise) y la redistribución.
Cada respuesta cierra con la cita ya redactada. Demo animada con los datos del día en [`/mcp`](https://www.consignatarias.com.ar/mcp).
Cubre mercado (INMAG, precios por categoría, macro, **Índice de Liquidación** = % hembras, **Banda
Consignatarias**, estacionalidad, brecha contra EE. UU./Uruguay/Australia, renta del campo), remates
(incluido `live_auctions`: qué remate está en vivo ahora, con el link a la transmisión),
directorio de consignatarias y frigoríficos, **valuaciones** (hacienda, arrendamiento y **valor de la
hectárea por provincia y zona**), **sanidad SENASA** (calendario de vacunación, requisitos de movimiento,
RENSPA, DT-e) y **Buenas Prácticas Ganaderas** — todo con la fuente citada.
Y para **operar**, no solo para saber el precio: `market_match` dice si hay contrapartes abiertas en la
mesa (en rangos, sin identificar a nadie) y, con el permiso explícito de la persona, deja el pedido para
que la contacten. Lo que entra por el MCP se verifica antes de que nadie le escriba (doble opt-in).
Catálogo completo de fuentes MAG en [`docs/mag-endpoints-catalogo.md`](docs/mag-endpoints-catalogo.md).

Documentación: [`/api-docs`](https://www.consignatarias.com.ar/api-docs).

---

## Por qué la plataforma existe

El mercado ganadero argentino mueve USD 15.000M+ al año y todavía corre sobre WhatsApps, PDFs y llamadas. Hay un hueco enorme entre la base productiva, los consignatarios y los frigoríficos: nadie ve la cancha entera al mismo tiempo.

Construimos esta plataforma con tres tesis simples:

1. **El consignatario importa más que el precio del día.** El precio sube y baja; quién opera, cómo opera, qué reputación tiene — eso es la decisión real.
2. **La data tiene que ser auditable.** Cada dato viene de una fuente pública verificable. Cero invención. Cuando no podemos verificar, dejamos el campo vacío.
3. **El productor decide adentro de la plataforma, no afuera.** Calendario, comparativas, reseñas, alertas, contacto directo — todo en un solo lugar.

Estamos cruzando la fase de directorio hacia la fase de infraestructura. Roadmap completo en [docs/TECHNICAL.md → Market Decision Infrastructure](./docs/TECHNICAL.md#roadmap-market-decision-infrastructure).

---

## Empezá

| Sos… | Hacé esto |
|---|---|
| Consignataria | [Buscá tu perfil en el directorio](https://www.consignatarias.com.ar/consignatarias) → click "Verificar y acceder" → 5 min |
| Frigorífico | [Buscá tu CUIT en el directorio de frigoríficos](https://www.consignatarias.com.ar/frigorificos) → click "Reclamar" |
| Productor / ranchero | Entrá a [`/remates/hoy`](https://www.consignatarias.com.ar/remates/hoy) o [`/remates/semana`](https://www.consignatarias.com.ar/remates/semana) |
| Comprador frigorífico / acopiador | [`/api-docs`](https://www.consignatarias.com.ar/api-docs) — feed estructurado de remates y precios |
| Investigador / press / partner | Reservá una reunión: [calendar.app.google/gr2BXY1ooDMki8TK7](https://calendar.app.google/gr2BXY1ooDMki8TK7) |

Errores en la data, takedown requests, sugerencias: **[agro@memola.com.ar](mailto:agro@memola.com.ar)**.

---

## Para developers

Documentación técnica completa: [**docs/TECHNICAL.md**](./docs/TECHNICAL.md).

Cubre architecture · data pipeline · sources · tech stack · pages & routes · public API · project structure · dev commands · environment variables · roadmap.

Release history: [**CHANGELOG.md**](./CHANGELOG.md).

Interfaz: dos temas por variables CSS (`src/app/globals.css`: `:root` = claro, `[data-theme="dark"]`
= oscuro) que consume `tailwind.config.js`. El color se escribe con tokens (`zinc-*`, `terminal-*`,
semánticos, `ink`), nunca con un hex nuevo: `scripts/check-no-hardcoded-hex.mjs` (parte de
`pnpm check`) lo controla. Las imágenes de `public/marca/` tienen su variante `-claro`
(`scripts/marca-variantes-claro.sh`) y se usan con `<ImagenTema>`. Detalle en [`CLAUDE.md`](./CLAUDE.md).

Cambio de razón social de una firma: el nombre que se muestra sale de `displayName` en
`src/lib/data/consignataria-slugs.ts`, pero los remates guardan el nombre que pone el scraper
(`scripts/scrape-auctions.mjs`) y algunos textos lo repiten a mano. Hay que cambiar los tres, más
`src/lib/data/remates.json`. El slug no se toca, así no se rompen los enlaces. Ejemplo: Haciendas
Villaguay SRL → Urioste Canessa SRL (22-12-2026).

Formulario de hacienda con datos fiscales (`LeadCapture` con `askFiscal`): el CUIT es obligatorio, la
razón social es opcional (desde la v1.279.0) y un selector pide si la hacienda es **propia o de terceros**.
Se guarda en `producer_leads.titularidad` (`'propia'`, `'terceros'` o nulo si el formulario no lo pregunta;
migración `20261229_producer_leads_titularidad.sql`) y se ve en el aviso interno por mail y en `/admin/leads`.
Rótulos en `src/lib/leads/titularidad.ts`.

Agente y preguntas al lead: `AGENTE_PREGUNTAS` (`src/lib/agente/preguntas.ts`) está apagado salvo que valga `on`.
Apagado, no salen pedir_datos, campo_*, campo_recordatorio, seguimiento ni confirmacion: el caso conserva su
estado y se vuelve a mirar a los 7 días, con una nota en la bitácora. Las ofertas a las firmas siguen saliendo (desde la v1.279.1).

Recargar un día viejo de precios por categoría (`gh workflow run mag-detailed-prices.yml -f date=AAAA-MM-DD`)
no toca el dólar: la ruta lo pide en vivo, así que solo lo guarda cuando la fecha pedida es la que el
cron leería hoy (`guardaDolarEnVivo()` en `src/lib/mag-detallado.ts`, desde la v1.278.5). El dólar de
fechas viejas se recarga con `scripts/backfill-usd-oficial.mjs`.

Pedidos de compra y remates: `matchRemates()` (`src/lib/demanda.ts`) separa las provincias que nombra el
pedido (`zonasPedidas()`: «Buenos Aires Entre Ríos» son dos) y compara sin acentos ni mayúsculas. Si no
nombra ninguna provincia conocida, busca el texto en la provincia o el lugar del remate (desde la v1.279.2).
nombra ninguna provincia conocida, busca el texto en la provincia o el lugar del remate (desde la v1.279.1).

Agente de consultas: un lead cuyo correo no recibe (dominio inexistente o sin MX, `crearChequeoMx()` en
`src/lib/agente/dominios.ts`) no se les ofrece a las firmas; el caso queda descartado (desde la v1.279.3).

Lotes de deCampoaCampo (`/lotes`, `scripts/scrapers/dcac-lotes.mjs`): cada corrida vuelve a abrir hasta 60 lotes
activos que no aparecieron ese día; si la ficha dice `SoldOut`, el lote deja de mostrarse (desde la v1.279.4).
activos que no aparecieron ese día; si la ficha dice `SoldOut`, el lote deja de mostrarse (desde la v1.279.3).
Campos publicados: el contacto del dueño nunca se muestra; `sinContacto()` (`src/lib/campos-contacto.ts`) tapa
teléfonos, correos y enlaces de WhatsApp escritos en la descripción o las mejoras, al guardar y al mostrar (desde la v1.279.5).

Las páginas `/campos/valor-hectarea/<provincia>` muestran los campos publicados en esa provincia
(`CamposDeLaProvincia`, comparación sin acentos con `deLaProvincia()` en `src/lib/campos-provincia.ts`, desde la v1.279.6).
(`CamposDeLaProvincia`, comparación sin acentos con `deLaProvincia()` en `src/lib/campos-provincia.ts`, desde la v1.279.5).
Consultas repetidas: una consulta se descarta como repetida solo si es la misma persona, la misma intención
y el mismo pedido (categoría, cabezas y zona) dentro de las 24 h (`mismoPedido()` en `src/lib/leads/triage.ts`, desde la v1.279.7).
y el mismo pedido (categoría, cabezas y zona) dentro de las 24 h (`mismoPedido()` en `src/lib/leads/triage.ts`, desde la v1.279.6).
Agente, presentación: si la contraparte acepta desde un correo distinto al de la oferta, la presentación
le llega también a esa dirección (`destinatariosPresentacion()` en `src/lib/agente/reglas.ts`, desde la v1.279.8).
le llega también a esa dirección (`destinatariosPresentacion()` en `src/lib/agente/reglas.ts`, desde la v1.279.7).
Agente, tandas de ofertas: si una oferta no sale, se prueba con otra contraparte en la misma tanda; una tanda
sin envíos no cuenta, y la planta de cuya ficha vino la consulta va primero (`refDeOrigen()`, desde la v1.279.9).

Pruebas en Windows: git convierte los finales de línea a CRLF (`core.autocrlf`). Una prueba que lea
código fuente como texto y busque patrones con `\n` tiene que normalizarlo antes
(`.replace(/\r\n/g, '\n')`), como hace `src/app/api/mcp/mcp-doctrina.test.ts`. Los scripts `.mjs` de `scripts/` se bajan siempre en LF (`.gitattributes`): con CRLF, la línea `#!/usr/bin/env node` rompe las pruebas de vitest que los importan.

Registro de intentos de ingreso: cada intento en `/login` (contraseña o pedido de enlace) y cada
ingreso confirmado en `/auth/callback` (enlace o Google) queda en la tabla `login_attempts`
(migración `supabase/migrations/20261222_registro_intentos_login.sql`), visible en `/admin/ingresos`.
Guarda fecha, método, resultado, IP, país y navegador; del correo, solo el dominio, una máscara y un
HMAC con `LOGIN_INTENTOS_SECRETO` (variable de entorno). La contraseña no pasa por el servidor.
Retención 90 días con `purgar_login_attempts()`. Lógica en `src/lib/login-intentos.ts`.

Dependencias con aviso de seguridad: se fijan con `pnpm.overrides` en `package.json` (por ejemplo,
`postcss-selector-parser` 7.1.8 desde la v1.278.1). `domutils` sigue en 3.x a propósito: la versión
corregida (4.1.0) es solo ESM y `cheerio`, que usan los scrapers, todavía no la acepta.

API contract: [**/api-docs**](https://www.consignatarias.com.ar/api-docs).

Menú móvil (`src/components/nav/MobileMenu.tsx`): el panel está siempre en el HTML para que Google vea
los enlaces, y cerrado lleva `inert` (booleano, React 19) para que el teclado no entre.

---

## Quiénes operamos esto

**Memola Medios SAS** — Mercedes, Corrientes. agro@memola.com.ar.

Operadores comerciales que construyen infraestructura propietaria — no agencia, no media buyer. consignatarias.com.ar es nuestro vehículo principal en agro.

---

Actualizado el 23-12-2026 · la versión vigente es la primera del [CHANGELOG](CHANGELOG.md) · [www.consignatarias.com.ar](https://www.consignatarias.com.ar) · API contract v1.0.0
