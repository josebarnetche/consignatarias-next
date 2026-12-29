# Changelog

All notable changes to consignatarias.com.ar are documented in this file.

Format: [Semantic Versioning](https://semver.org/) with feature descriptions focused on platform evolution.
Versioning policy: [`docs/VERSIONING.md`](docs/VERSIONING.md). Releases are git-tagged from v1.29.0.

---

## [1.279.9] — 2026-12-29 — Una oferta que no sale ya no gasta la tanda

### Corregido
- `src/lib/agente/motor.ts`: si la oferta a una contraparte no sale (dominio sin MX, tope diario o filtro de contacto), esa contraparte no se vuelve a elegir y se prueba con la siguiente en la misma tanda (hasta `MAX_REEMPLAZOS_TANDA`, en `src/lib/agente/reglas.ts`). Una tanda sin ningún envío no se cuenta y se reintenta al día siguiente. Los casos 56 y 65 (vaquillonas, Córdoba) quedaron con 3 tandas y una sola oferta cada uno, y se cerraron como «sin contraparte».

### Agregado
- `elegirContrapartes()` acepta `preferida`. La planta de cuya ficha vino la consulta (`producer_leads.source` = `frigorifico:<CUIT>`, leído con `refDeOrigen()`) va primero si es apta. El caso 65 nació en la ficha de una planta habilitada y con correo, y nunca se le ofreció. Pruebas en `src/lib/agente/tanda-sin-envios.test.ts`.

---

## [1.279.7] — 2026-12-29 — La presentación le llega a quien aceptó, aunque escriba desde su correo propio
## [1.279.8] — 2026-12-29 — La presentación le llega a quien aceptó, aunque escriba desde su correo propio

### Corregido
- `src/lib/agente/motor.ts` (caso `acepta` de hacienda) con `destinatariosPresentacion()` en `src/lib/agente/reglas.ts`: cuando una persona de la firma acepta desde un correo distinto al de la oferta (por ejemplo, su Gmail), la presentación con el contacto ahora le llega también a ella, no solo a la casilla general. Así se cortó el contacto en la oferta 90 (18 al 20-11-2026). La respuesta al pedido de teléfono y la pausa del recordatorio ya estaban resueltas desde la v1.262.2. Pruebas en `src/lib/agente/presentacion-destinatarios.test.ts`.

---

## [1.279.6] — 2026-12-29 — Dos pedidos distintos de la misma persona ya no se pierden como repetidos
## [1.279.7] — 2026-12-29 — Dos pedidos distintos de la misma persona ya no se pierden como repetidos

### Corregido
- `src/lib/leads/triage.ts` (`mismoPedido`), usado en `src/app/api/producer-leads/route.ts` y en `src/lib/leads/insertar-lead.ts`: una consulta se descartaba como repetida si tenía el mismo correo (o teléfono) y la misma intención en 24 h, aunque pidiera otra cosa. Ahora además tiene que coincidir el pedido: categoría, cabezas y zona (sin acentos ni mayúsculas; un dato que falta en una de las dos no las distingue). El 28-12-2026 un comprador mandó dos pedidos distintos con dos minutos de diferencia y el segundo se perdió. El descarte queda en el registro del servidor con el id de la consulta original, sin datos personales. Pruebas en `src/lib/leads/mismo-pedido.test.ts`.

---

## [1.279.5] — 2026-12-29 — Las páginas del valor de la hectárea muestran los campos publicados de la provincia
## [1.279.6] — 2026-12-29 — Las páginas del valor de la hectárea muestran los campos publicados de la provincia

### Agregado
- `src/components/campos/CamposDeLaProvincia.tsx`, en `/campos/valor-hectarea/<provincia>`, antes de «Tasá tu campo»: hasta 6 campos publicados en esa provincia, con enlace a la ficha, a todos los campos y a publicar. Si no hay ninguno, no muestra nada. La provincia de la tabla `campos` viene escrita a mano («SANTA FE», «entre rios»), así que se compara sin acentos ni mayúsculas (`deLaProvincia()` en `src/lib/campos-provincia.ts`). Desde el 1-10, 419 personas pasaron por esas páginas sin ver ningún campo. Hoy suma 8 campos en 6 provincias con página. Pruebas en `src/lib/campos-provincia.test.ts`.

---

## [1.278.10] — 2026-12-29 — Los campos publicados no muestran el teléfono ni el correo del dueño
## [1.279.4] — 2026-12-29 — Los campos publicados no muestran el teléfono ni el correo del dueño
## [1.279.5] — 2026-12-29 — Los campos publicados no muestran el teléfono ni el correo del dueño

### Corregido
- `src/lib/campos-contacto.ts` (`ocultarContacto`, `sinContacto`): tapa teléfonos (8 dígitos o más), correos y enlaces de WhatsApp escritos en la descripción y las mejoras de un campo. Se aplica al guardar (`src/app/api/campos/route.ts`, que además avisa en el correo interno que se tapó algo) y al mostrar en `/campos` y en la ficha, así también queda cubierto lo que ya estaba publicado. Un campo publicado mostraba el WhatsApp del dueño; las consultas tienen que pasar por nosotros. Hectáreas, precios y años no se tocan. Pruebas en `src/lib/campos-contacto.test.ts`.

## [1.279.3] — 2026-12-29 — La página de lotes deja de mostrar lotes ya vendidos
## [1.279.4] — 2026-12-29 — La página de lotes deja de mostrar lotes ya vendidos

### Corregido
- `scripts/scrapers/dcac-lotes.mjs`: un lote que dejaba de aparecer en la vidriera de deCampoaCampo seguía «disponible» 21 días. Ahora, en cada corrida, se vuelven a abrir hasta 60 lotes activos que no aparecieron ese día, empezando por los más viejos. Si la ficha declara `SoldOut` en su JSON-LD (`disponibilidad()`), el lote sale de `/lotes` en el acto (`vendido_visto`). Si declara `InStock`, se mantiene activo aunque pasen los 21 días (`en_venta_al`). El 29-12-2026, 18 de 21 lotes activos abiertos a mano ya estaban vendidos. Pruebas en `scripts/scrapers/dcac-lotes.test.mjs`.

## [1.279.2] — 2026-12-29 — El agente no ofrece a las firmas un lead cuyo correo no existe
## [1.279.3] — 2026-12-29 — El agente no ofrece a las firmas un lead cuyo correo no existe

### Corregido
- `src/lib/agente/motor.ts`: antes de ofrecerles un comprador o un vendedor a las firmas, el agente controla que el dominio de su correo reciba (el mismo chequeo de MX que ya usaba para no escribirle). Si no recibe, el caso queda descartado con el motivo `CORREO_DEL_LEAD_NO_RECIBE` (`src/lib/agente/dominios.ts`). Caso real: una consulta con un correo inexistente se les ofreció a 7 consignatarias en 28 correos entre el 11-11 y el 04-12-2026. Pruebas en `src/lib/agente/correo-muerto.test.ts`.

## [1.279.1] — 2026-12-29 — Los pedidos de compra con varias provincias vuelven a recibir avisos
## [1.279.2] — 2026-12-29 — Los pedidos de compra con varias provincias vuelven a recibir avisos

### Corregido
- `src/lib/demanda.ts` (`matchRemates`): la provincia del pedido se comparaba como texto entero. Un comprador que pedía «Buenos Aires Entre Ríos» o «Buenos Aires Santa Fe Sur» no coincidía con ningún remate y no recibía avisos. Ahora `zonasPedidas` separa las provincias que nombra el pedido y `coincideZona` compara sin acentos ni mayúsculas. Si el pedido no nombra ninguna provincia conocida, el texto queda como zona libre (una ciudad, por ejemplo). Pruebas en `src/lib/demanda-zonas.test.ts`.
## [1.279.1] — 2026-12-29 — El agente deja de mandarles preguntas a los leads

### Cambiado
- Interruptor nuevo `AGENTE_PREGUNTAS` (`src/lib/agente/preguntas.ts`), **apagado salvo que esté en `on`**. Apagado, no salen los correos con preguntas al lead: `pedir_datos` y `seguimiento` (`motor.ts`), `campo_tasacion`, `campo_arrendamiento`, `campo_campo` y `campo_recordatorio` (`campos-agente.ts`) y `confirmacion` (`confirmacion.ts`). El chequeo va antes de `mandar()`: el caso (o la oferta, en el seguimiento) conserva su estado, su `proximo_at` pasa a 7 días, no suma recordatorio, no se duerme, no pasa a José ni se escala, y queda una sola nota en la bitácora. Un lead de campo nuevo se toma igual, sin el primer correo. El pedido de confirmación no tiene caso: no sale y queda una nota en el informe de la corrida.
- No cambian: `oferta`, `recordatorio_oferta`, `oferta_campo`, `aviso_ofreciendo`, `sin_contraparte`, `lote_chico`, `presentacion`, `presentacion_campo`, `traslado_*`, `respuesta_contacto`, `baja`, `aviso_comision` ni el acuse. El agente sigue con los que ofrecen hacienda.
- Pruebas: `src/lib/agente/preguntas.test.ts` (una por plantilla frenada y por plantilla que sigue saliendo, más el comportamiento en campos, confirmación y motor). Las pruebas de campos que esperan el envío ahora prenden el interruptor (`preguntas: true`).

## [1.279.0] — 2026-12-29 — Consulta de hacienda: razón social opcional y hacienda propia o de terceros

### Cambiado
- El formulario de hacienda que pide datos fiscales (`LeadCapture` con `askFiscal`: `/mercado/demanda` del lado vendedor y el tasador de `/valuar-hacienda`) ya no exige la razón social; el CUIT sigue siendo obligatorio. El servidor ya la aceptaba vacía, y ahora un texto en blanco se guarda como nulo.

### Agregado
- Un selector «La hacienda es: Propia / De terceros» (arranca en Propia). El dato va en la columna nueva `producer_leads.titularidad` (migración `20261229_producer_leads_titularidad.sql`, con regla de valores) y se muestra en el aviso interno del lead nuevo y en el detalle y la lista de `/admin/leads`. El servidor rechaza cualquier otro valor.
- Prueba: `src/app/api/producer-leads/titularidad.test.ts` (6 casos: sin razón social con hacienda propia y de terceros, razón social en blanco, sin el dato, valor inventado y panel).

## [1.278.6] — 2026-12-28 — Las pruebas de los scrapers vuelven a correr en Windows

### Corregido
- `scripts/scrape-auctions-cacg.test.mjs`, `-fixes`, `-venue` y `scripts/scrapers/rosgan.test.mjs` fallaban en Windows con «SyntaxError: Invalid or unexpected token» y sin ninguna prueba corrida. La causa es que git bajaba `scripts/scrape-auctions.mjs` y `scripts/scrapers/nea.mjs` con CRLF, y vitest no tolera el `\r` en la línea `#!/usr/bin/env node`. Un `.gitattributes` nuevo fija LF para `scripts/**/*.mjs`. El repo ya los tenía en LF, así que el contenido no cambia; en Linux, en la nube, no pasaba. Las 4 pruebas dan 52/52.

## [1.278.5] — 2026-12-28 — La recarga de un día viejo ya no pisa el dólar

### Corregido
- `POST /api/cron/scrape-mag-detailed?date=` guardaba el dólar blue y el oficial **del momento** (dolarapi en vivo) con la fecha pedida. El 28-12-2026 tres recargas manuales (01-09, 11-11 y 27-11) dejaron esos días con la cotización del 28-12. Ahora el dólar solo se guarda cuando la fecha pedida es la que el cron leería hoy (`guardaDolarEnVivo()` en `src/lib/mag-detallado.ts`, con prueba); en una recarga vieja la respuesta trae `usd_omitido: true`.
- Los valores ya pisados en `usd_blue_history` y `usd_oficial_history` se corrigen aparte en la base; este cambio solo evita que vuelva a pasar.

## [1.278.4] — 2026-12-28 — Aftosa 2027: fechas anunciadas por SENASA

- `/calendario-sanitario-bovino` y el MCP informan las fechas que anunció el jefe de aftosa de SENASA para 2027 (primera campaña desde el 15 de febrero; segunda prevista para el 7 de junio, sin confirmar) y aclaran que falta el calendario oficial por provincia. La fuente va enlazada en los dos lugares.

## [1.278.3] — 2026-12-28 — Menos builds por datos automáticos

- `scripts/ignore-build.sh`: demanda por ficha, precios internacionales, fetch local NEA y lotes de terceros ya no disparan un build propio; salen con el siguiente. Las corridas de respaldo del scraper que solo retocan remates esperan al build de la noche. Precios del MAG, banda VR, SENASA, faena y los remates que carga una firma siguen saliendo enseguida.
- La comparación es contra el último deploy publicado (`VERCEL_GIT_PREVIOUS_SHA`), no contra el commit anterior: un push de varios commits no pierde código porque el último sea de documentación. Si ese dato falta, se compara con el commit anterior, como antes.
- Prueba: `bash scripts/ignore-build.test.sh` (16 casos). Repasando los commits del 21 al 28-12, los builds por datos bajan de 66 a 30.

## [1.278.2] — 2026-12-28 — El resumen de mercado solo toma ruedas de verdad

### Corregido
- **Variación por categoría**: un día con pocas cabezas ya no pisa el precio ni la variación. El 23-12 una venta de 69 novillitos mostró −16,4 %, y el 28-12, con 7 cabezas, +29,3 %. Ahora el tablero por categoría y el de subcategorías se publican solo si suman 1.000 cabezas o más (`esRueda`, el mismo mínimo que ya usaba el ingreso por provincia); si no, queda la última rueda con su fecha.
- `market-prices.json`: se repusieron los valores de la última rueda completa, la del 22-12, con la variación medida contra la del 18-12.
- Aprobado por José el 28-12-2026 (decisión 54 del tablero).

## [1.278.1] — 2026-12-28 — postcss-selector-parser 7.1.8

### Seguridad
- `postcss-selector-parser` sube de 7.1.7 a 7.1.8 o más nueva (override en `package.json`) por el aviso de seguridad de severidad media que marcó Dependabot. Es una dependencia de la compilación de estilos, no del sitio en vivo.
- Queda abierto `domutils` (2 avisos altos y 4 medios): la versión corregida, 4.1.0, es solo ESM y `cheerio` 1.2.0 (la última, que usan los scrapers) todavía pide `domutils` 3. Forzarla con un override puede romper los scrapers; se espera a que `cheerio` la adopte.

## [1.278.0] — 2026-12-28 — Los datos del productor ya no le llegan a la firma

**Decisión legal «opción A» (22-12-2026).** Lo que un productor deja en el sitio (nombre, email, teléfono, mensaje) lo recibe y lo trabaja consignatarias.com. Las firmas ven solo totales. Motivo: el botón de WhatsApp le pasaba a la firma el email de la cuenta del productor sin avisarle, y la Ley 25.326 pide consentimiento previo para ceder datos a un tercero.

- **Botón de WhatsApp** (`src/app/api/track/whatsapp/route.ts`): solo cuenta el clic, anónimo, en `whatsapp_clicks`. Se sacó el registro en `consignataria_leads` con el nombre, el email y el teléfono de la cuenta, y el correo a la firma. La firma sigue viendo «contactos por WhatsApp».
- **Consulta a una firma** (`src/app/api/leads/route.ts`, desde el perfil, su página o la ficha de un remate): va a la cola de Memola, `producer_leads`, como las del formulario corto. Pasa por el mismo triage, avisa a Memola con la firma como candidata y le manda el acuse de recibo al productor si dejó email. En `consignataria_leads` queda una fila sin datos personales para el total de la firma (y para el tope de 3 por día). A la firma no le sale ningún correo.
- **Pre-ofertas de la firma**: la firma recibe por correo y ve en el panel el lote, el monto y la fecha; el nombre, el teléfono, el email y el mensaje del interesado le llegan solo a Memola (`sendPreofertaFirmaOferta` manda dos correos). `getOfertasDeFirma` ya no lee esos campos, así que tampoco salen por `/api/consignatarias/<slug>/preofertas`.
- **Panel de la firma**: «Consultas» muestra totales (consultas y contactos por WhatsApp en 30 días) en lugar de la lista con nombres, mensajes y, para PRO, teléfono y email. La bandeja ya no arma avisos con el nombre de quien consultó.
- **Textos**: los formularios de consulta, de pre-oferta y de reclamo de ficha dicen que los datos los recibe consignatarias.com y no la firma. El reporte mensual, el panel de rendimiento y el de origen de visitas ya no hablan de «leads con datos» ni de «consultas con su contacto». Los textos de PRO ya no prometían el contacto desde el 14-12-2026; no hubo que cambiarlos.
- No se borró ninguna tabla ni fila y no hace falta migración: las filas viejas de `consignataria_leads` quedan en la base y solo suman al total.
- Pruebas nuevas: `src/app/api/leads/route.test.ts` y `src/app/api/track/whatsapp/route.test.ts`.

## [1.277.1] — 2026-12-28 — Webhook de Rebill v3

### Corregido
- **Webhook de Rebill: ahora entiende los eventos que Rebill manda de verdad.** El handler esperaba `{ event, data }` con `payment.success`, `payment.failure` y `subscription.cancelled`. Según la doc oficial de Rebill v3 ([guía de webhooks](https://docs.rebill.com/guides/webhooks), [referencia](https://docs.rebill.com/api/reference/webhooks)), el sobre es `{ data, webhook }`, el tipo viaja en `webhook.event` y el pago llega como `payment.created` (aprobado o rechazado, según `data.payment.status`). Con un payload real el `switch` no entraba en ningún caso y el handler contestaba 200 sin otorgar nada. Nueva función pura `normalizarEventoRebill()` (`src/lib/rebill-webhook-evento.ts`): `payment.created` aprobado otorga, rechazado va al camino de pago fallido, cualquier otro status (`pending`, `refunded`, `chargeback`…) no otorga; `subscription.updated` a `cancelled` cancela y a `paused` pasa a past_due; `subscription.created` y el resto se registran como ignorados. La clave de dedup en v3 es el id del pago (o `webhook.logId`). El formato viejo pasa igual que antes, salvo que un `payment.success` con un `status` explícito no aprobado ya no otorga. Sin cambios en la verificación de firma ni en el fail-closed. Tests en `src/lib/rebill-webhook-evento.test.ts`.
- Pendiente fuera del código: `REBILL_WEBHOOK_SECRET` debe tener el signing secret `whsec_…` (no el id `we_…`) y el webhook tiene que estar suscripto a `payment.created` y `subscription.updated`.

## [1.277.0] — 2026-12-27 — Guías de servicios por provincia

### Agregado
- **Perforaciones de agua** en Corrientes, Chaco y Misiones, con consultas sobre permisos, el Plan Aguas correntino y el registro de pozos misionero.
- **Mensura rural en Corrientes** con enlace a Catastro provincial. Las cuatro páginas se enlazan con sus guías generales y reutilizan el pedido de servicio.

## [1.276.1] — 2026-12-27

### Corregido
- **Agente de campos**: si el primer correo o un recordatorio al dueño no sale (`mandar()` devuelve null: dominio sin MX, baja o falla del envío), el caso pasa a `escalado` y José recibe el aviso con el teléfono si lo hay. Antes se contaban los recordatorios igual y el caso se dormía como «no contestó» sin avisar. Pruebas en `campos-agente.test.ts`.

## [1.276.0] — 2026-12-27 — Guías de perforaciones y de mensura con pedido

### Agregado
- **/perforaciones-de-agua-para-hacienda** y **/mensura-de-campos-rurales**: guías para el NEA (Chaco, Formosa y Corrientes; Corrientes y Misiones). Citan las normas provinciales de agua (Chaco, Código de Aguas, arts. 45, 47, 79 y 145; Formosa, Ley 1246, arts. 186 y 187; Corrientes, Decreto Ley 191/01, arts. 43, 45 y 105) y la Ley 26.209 de Catastro, verificadas contra el texto oficial. No llevan precio por metro ni honorarios: no hay fuente verificable para 2026.
- **Pedido de servicio** en cada guía (`PedirServicio`): consentimiento expreso (Ley 25.326), se guarda en la tabla privada `pedidos_servicio` (RLS, solo service_role) y recién después del guardado sale el aviso interno `sendPedidoServicioAlert` a `LEAD_ALERT_TO`. El pedido no se deriva ni se vende. Pruebas en `pedido-servicio.test.ts`.
- Enlaces desde la guía del flete, la tasación de campos y el valor por hectárea.

## [1.275.0] — 2026-12-26 — Sitio cómodo en el teléfono

### Cambiado
- **Sitio cómodo en el teléfono.** Agrandamos la letra y los controles, mejoramos el contraste y separamos los accesos del menú. Ajustamos la portada, arrendamiento y sus guías, el directorio y las fichas de consignatarias, remates, precios, el tasador, la calculadora, el valor de la vaca, frigoríficos y la tabla de fletes. Las tablas anchas se desplazan dentro de su sección.

## [1.274.2] — 2026-12-26

### Corregido
- **Formulario de flete en el teléfono.** Los campos pasan a 16 px en pantallas chicas, así el iPhone no agranda la página al tocarlos. El texto del recuadro sube a 14 px, la casilla de consentimiento a 20 px y el botón ocupa todo el ancho. Cabezas abre el teclado numérico. En computadora no cambia nada (`CotizarFlete.tsx`).

## [1.274.1] — 2026-12-26

### Agregado
- **Aviso de cada pedido de flete.** Cuando se guarda un pedido en `cotizaciones_flete`, sale un correo interno (`sendFleteAlert`) a los destinatarios de las alertas de leads (`LEAD_ALERT_TO`), con origen, destino, hacienda, jaula, fecha, nombre, teléfono y un enlace a WhatsApp. No se avisa si el pedido no se guardó. Pruebas en `flete.test.ts`.

## [1.274.0] — 2026-12-26 — Cotización de flete

### Agregado
- **Pedido de cotización en la guía de flete.** `/cuanto-cuesta-el-flete-de-hacienda` suma un formulario (`CotizarFlete.tsx`) con origen, destino, cabezas y fecha. Tiene una casilla de consentimiento sin marcar, con el texto aprobado. Si la casilla no está marcada con ese texto exacto, `/api/producer-leads` rechaza el pedido. Los pedidos se guardan en la tabla `cotizaciones_flete` (migración `20261226_cotizaciones_flete.sql`, aplicada), sin acceso desde el navegador. La política de privacidad nombra el nuevo uso. Pruebas en `src/app/api/producer-leads/flete.test.ts`.

### Corregido
- **«Unidades productivas» en lugar de «establecimientos».** El dato de stock por departamento cuenta RENSPA, y un mismo campo puede tener varios. Se corrigió el texto visible y los metadatos en `/productividad` (índice, provincia y departamento), `/informes/productivo-departamental` y `/para-consignatarias/pro-territorio`. No se tocaron columnas, variables ni rutas. Quedan con «establecimientos» los avisos de privacidad («no contiene identificación de personas ni de establecimientos»), que hablan de campos concretos.

## [1.273.2] — 2026-12-26

### Seguridad
- **axios pasa a 1.22.0 o más nueva.** El override de `package.json` lo fijaba en 1.20.0 y dos avisos de seguridad pedían 1.21.0 y 1.22.0. Por ese override, Dependabot no podía armar el parche. axios llega como dependencia indirecta: el sitio no lo importa directamente.

## [1.273.1] — 2026-12-26

### Corregido
- **El agente de correo reconoce a los dueños de campos y los hilos.** Decía «Correo sin caso» a personas que sí estaban en la base. Los tres correos de personas que quedaron así (17, 19 y 22 de diciembre) eran de dueños de campos publicados. Lógica en `src/lib/agente/asociar.ts`, pruebas en `asociar.test.ts`.
  - **Dueños de campos.** Antes de decir «sin caso», el agente busca al remitente en `campos.contacto_email`. El aviso dice quién contestó, qué campo es, sus precios, el enlace, el teléfono que escribió y el del formulario. El mensaje se guarda como `duenio_de_campo`. Una BAJA se guarda en `agente_bajas`.
  - **Hilos.** El proveedor reemplaza nuestro Message-ID, así que de 15 respuestas ninguna coincidía con el identificador guardado. Ahora se busca el identificador real en `email_events`. Con lo registrado por el webhook reconoce 5 de esas 15; el resto sigue saliendo por la referencia del asunto o el remitente.
  - **Aviso de publicación.** Quien contesta «Tu campo ya está publicado» se atiende por su campo, aunque además tenga un pedido de hacienda.
  - **Bajas desde otra casilla.** Si una firma pide la baja desde una dirección distinta de la que usamos, se dan de baja las dos. Solo cuando lo prueba el hilo.
- **El Tasador ya no ofrece «Terneros».** El Mercado Agroganadero no opera terneros, así que no hay banda de lotes vendidos y esa opción nunca daba precio. La página ya aclaraba que el ternero no entra y manda a los remates de invernada. Prueba nueva en `src/lib/leads/tasador.test.ts`.

## [1.273.0] — 2026-12-25 — Tasador de lote

**Tasador de lote con pedido de contacto en /valuar-hacienda.** La página recibe la búsqueda «cuánto vale mi hacienda» (63 visitantes en 30 días según `value_events`) y no tenía cómo calcular el lote propio ni a quién pedirle comprador: 0 consultas.

- `TasadorLote` (cliente): categoría, cabezas, kilos promedio y provincia opcional. Muestra el rango conservador, central y optimista con la banda de lotes vendidos en el MAG por categoría y rango de peso (`getReferenciaPorPeso`, VR v1.0). Si no hay base, no da un número: lo dice (regla del VR; los terneros no tienen lote en el MAG).
- `src/lib/leads/tasador.ts`: cálculo puro (`tasarLote`, `validarTasacion`, `resumenParaConsulta`) con sus pruebas. No hay request ni tabla nueva.
- Debajo del resultado, «¿Querés que te contacten compradores?» abre `LeadCapture` en modo venta (con razón social y CUIT, como todo formulario de quien ofrece hacienda), con las cabezas, la categoría, la provincia y el resumen de la tasación ya cargados. `source='tasador:valuar-hacienda'`.
- `LeadCapture` suma `presetQuantity` y `presetMessage`.
- Evento nuevo `tasador_calculo` (peso 3, grupo lead): categoría, cabezas, kilos, provincia y si hubo banda. Nada personal.
- Sale de la revisión de la especificación del Tasador y del Semáforo hecha por Antigravity: el motor ya existía y faltaban la pantalla y el contacto.
- Datos: con OK de José se recargó el detallado del MAG del 9, 10, 11, 14 y 21-12 (9 y 11 completos, 10 en 16 de 18; 14 y 21 sin más datos en la fuente).

---

## [1.272.0] — 2026-12-23 — publicación de 14 ramas

Una sola publicación con 14 ramas que esperaban el OK de José, mergeadas en orden sobre `main`. Abajo va la nota de cada una, con el nombre de su rama.

- **Pendiente en la base, no incluido:** la migración `20261222_registro_intentos_login.sql` (tabla `login_attempts`) NO está aplicada en producción y necesita el OK de José. Sin ella el login funciona igual: el registro falla en silencio y `/admin/ingresos` queda vacío. Tampoco está cargada la variable `LOGIN_INTENTOS_SECRETO`.
- La migración `20261223_producer_leads_intent_contactar_frigorifico.sql` ya estaba aplicada en producción desde el 23-12, con OK de José. Este archivo solo la versiona.

## [1.272.0] — 2026-12-23 · rama `fix/leads-intent-frigorifico`

### Corregido
- **La «Consulta comercial a la planta» no se guardaba.** El formulario de cada frigorífico (`FrigorificoConsultaGeneral`) manda `intent=contactar_frigorifico` y la API lo acepta, pero la regla `producer_leads_intent_check` de la base no lo admitía: cada envío fallaba al guardarse y no aparecía en ningún tablero (20 aperturas del formulario, ninguna consulta guardada desde que existe).
  - Regla ampliada en producción el 23-12-2026 (con OK de José) y versionada en `supabase/migrations/20261223_producer_leads_intent_contactar_frigorifico.sql`.
  - Verificado con un alta de prueba dentro de una transacción deshecha: la base la acepta y no quedó ninguna fila.

## [1.272.0] — 2026-12-23 · rama `feat/leads-consulta-frigorifico-corta`

Va después de `feat/leads-abandono-formulario`, de la que sale.

### Cambiado
- **La consulta a un frigorífico pide solo lo que hace falta.** El bloque «¿Necesitás contactar a…?» de la ficha de cada planta usaba el formulario de operaciones de hacienda completo: zona, cabezas, nombre, contacto y un mensaje opcional. Ahora no pide zona ni cabezas, y «Tu consulta» pasa a ser el campo principal y obligatorio, con un ejemplo de consulta comercial. Motivo: el 23-12 a las 08:15 se abrió este formulario en un frigorífico y no se envió. Además, un «1500» cargado en el campo de cabezas de una consulta llegó a valuarse en 2.599 millones. `LeadCapture` suma las opciones `askOperacion`, `requireMessage`, `messageLabel` y `messagePlaceholder`; por defecto todo queda como antes. Pruebas en `src/components/leads/LeadCapture.test.tsx`.

## [1.272.0] — 2026-12-23 · rama `feat/leads-abandono-formulario`

Va después de `feat/leads-errores-formulario-largo`, de la que sale.

### Agregado
- **Se mide en qué campo se abandona el formulario (`lead_capture_abandon`).** Del 21 al 23-12 hubo cuatro aperturas de formulario sin ningún envío, con visitas normales, y no había forma de saber dónde se quedaba la gente. Ahora, si alguien deja la página o la manda a segundo plano con el formulario abierto y sin enviar, se registra un evento con los NOMBRES de los campos que tenían algo escrito y del último que tocó, nunca los valores. Se registra una sola vez por formulario y nunca después de un envío. Hook `useMedirAbandono` en `src/lib/leads/abandono.ts`, usado por el formulario corto (`HaciendaLeadCorto`) y el largo (`LeadCapture`). Evento nuevo en `src/lib/value-events.ts`, con peso 0. Pruebas en `src/lib/leads/abandono.test.ts`.
- Los campos que la página precarga, como provincia y categoría, cuentan como completos aunque la persona no los haya tocado. Por eso el dato que importa es `ultimo`, el último campo que sí tocó.

## [1.272.0] — 2026-12-23 · rama `feat/leads-errores-formulario-largo`

Va después de `feat/embudo-formulario-corto`, de la que sale: usa el evento `lead_capture_error` que esa rama declara.

### Cambiado
- **El formulario largo dice qué corregir y lleva el foco al campo.** `LeadCapture` (el de las herramientas, los remates, la página de precios y la consulta a un frigorífico) mostraba «Datos inválidos» al pie cuando el servidor rechazaba un campo, por ejemplo un email sin dominio, y el productor no sabía qué arreglar. Ahora `src/lib/leads/errores-formulario.ts` traduce cada respuesta de error a un mensaje llano y al campo afectado, el email mal escrito se frena antes de enviar y el foco va al campo que hay que corregir. El mensaje se anuncia a los lectores de pantalla (`role="alert"`). El límite de envíos (429) se explica sin jerga.

### Agregado
- **Medición de errores en el formulario largo.** Cada validación que frena el envío registra `lead_capture_error` con `form: 'largo'`, el campo (`nombre`, `contacto`, `email`, `razon_social`, `cuit` o `envio`) y la intención. Motivo: del 21 al 23-12 hubo cuatro aperturas de formulario sin ningún envío y no había forma de saber si alguna se cayó en una validación. Pruebas en `src/lib/leads/errores-formulario.test.ts`.
- Sin cambios en lo que se pide: este formulario sigue aceptando teléfono o email, como hasta ahora. Exigir el email acá queda en la decisión pendiente sobre las consultas solo con WhatsApp.

## [1.272.0] — 2026-12-23 · rama `feat/embudo-formulario-corto`

### Cambiado
- **La ficha de cada consignataria lleva a nuestro formulario.** En la tarjeta «Seguir / contactar» (`#contacto`), arriba del contacto de la firma y fuera del `LoginGate`, hay un enlace a `#vendo-hacienda`: «¿Tenés hacienda para vender o comprar? Te buscamos la contraparte en toda la zona →». El botón de WhatsApp de la firma no se mueve ni se saca. Motivo: en 30 días hubo 18 clics al WhatsApp de las firmas y ningún envío de nuestro formulario, que estaba más abajo («el lead es nuestro»).

### Agregado
- **Medición de errores por campo en el formulario corto (`lead_capture_error`).** Desde el 21-10 el formulario corto se abrió 84 veces y se envió 4, y no se sabía dónde se caía. Ahora cada validación que frena el envío registra el campo (`categoria`, `cabezas`, `ubicacion`, `nombre`, `email`, `cuit` o `envio`). Evento nuevo en `src/lib/value-events.ts`, con peso 0.
- Sin cambios en lo que se pide: el email sigue obligatorio, porque el agente trabaja por correo y descarta solo las consultas sin email (`src/lib/agente/motor.ts`). Aceptar solo WhatsApp queda como decisión pendiente.

## [1.272.0] — 2026-12-23 · rama `seo/ternero-invernada-ctr`

### SEO
- **Precio del ternero.** En las últimas cuatro semanas, `/precios/terneros` tuvo 3.038 impresiones y 16 clics en Google. El título indica el peso (160-180 kg), el precio por kilo y el mes del dato de MAGyP, leído del dato y no escrito a mano. La descripción da el precio por kilo y por cabeza. La página explica por qué el ternero suele valer más por kilo que el novillo y enlaza a los remates de invernada.
- **Enlaces al precio.** Desde `/precio-del-ternero-en-pie` (439 impresiones) y `/mercado/terneros` (255 impresiones) se identifica el peso en el enlace a la referencia de hoy. Se mantienen los canonical propios.
- **Qué es la invernada.** Con 1.591 impresiones, 1 clic y una posición media de 5,4, `/que-es-la-invernada` conserva el título y la definición con cifras (0,5 a 1 kg por día, 400-500 kg) y estrena descripción. Los nuevos apartados indican cuándo comprar y cuánto cuesta un ternero, con enlaces al calendario de remates y al precio.

## [1.272.0] — 2026-12-23 · rama `docs/licencia-datos-x402`

### Documentación
- **`/licencia-datos`: pago por uso para agentes de IA vía x402.** Resuelve la contradicción de que la página solo presentaba los tres niveles de licencia y no mencionaba x402, aunque el sitio ya cobra por consulta en USDC por ese canal. Se agrega la sección con las tres rutas activas de datos (`/api/x402/inmag-historico`, `/api/x402/valuar-tropa` y `/api/x402/valuar-arrendamiento`), lo que entrega cada una, su precio en dólares y el alcance de la compra (descarga puntual para uso interno; no habilita redistribuir ni incorporar los datos a un producto propio). No cambia ningún precio ni nivel existente.

## [1.272.0] — 2026-12-23 · rama `fix/test-mcp-doctrina-crlf`

### Corregido
- **Las pruebas de nombres del servidor MCP fallaban en Windows.** `src/app/api/mcp/mcp-doctrina.test.ts` lee `route.ts` como texto y busca patrones con `\n`; en una PC con Windows git deja el archivo con CRLF y las dos pruebas («toda tool tiene título humano…» y «cada tool declara también qué hace en inglés…») encontraban 0 tools y fallaban, aunque el servidor estaba bien. Ahora el texto se normaliza a `\n` antes de buscar: 22 de 22 pruebas pasan. En Linux (CI) no cambia nada.

## [1.272.0] — 2026-12-23 · rama `fix/menu-movil-inert`

### Corregido
- **Menú móvil: el panel cerrado volvía a recibir el foco.** `src/components/nav/MobileMenu.tsx` usaba `inert=""`, un truco de React 18. En React 19 `inert` es booleano y la cadena vacía cuenta como falsa, así que el atributo no llegaba al HTML: con el menú cerrado, la tecla Tab recorría los 35 enlaces invisibles y el modo desarrollo mostraba un error en pantalla. Ahora es `inert={!open}`.
  - Los enlaces siguen siempre en el HTML (Google indexa la versión móvil).
  - Prueba nueva: `src/components/nav/MobileMenu.test.tsx` (falla con el código anterior y pasa con el nuevo).

## [1.272.0] — 2026-12-23 · rama `seo/remates-tipo-titulos`

### SEO
- **Remates por tipo: title y description que se pueden clickear.** En las 4 semanas al 23-12, `/remates/tipo/invernada` tuvo 44 impresiones en posición 6 y ningún clic.
  - El title decía el mes del día en que se generó la página («Calendario diciembre de 2026»). Ahora dice cuántos remates hay y de qué meses, por ejemplo «Remates de invernada: 85 próximos (diciembre 2026 y enero 2027)».
  - La description prometía «0 cabezas estimadas» cuando las firmas no cargan cabezas. Ahora nombra las provincias con más remates, con tildes («Córdoba», no «CORDOBA»), y no da cifras de cabezas.
  - Todo sale del calendario en el render: `src/lib/seo/remates-tipo-meta.ts`, con 6 pruebas en `remates-tipo-meta.test.ts`. Vale para los cinco tipos.

## [1.272.0] — 2026-12-23 · rama `fix/leads-relleno-y-provincia`

### Corregido
- **El parte de El Ovejero ya no cruza consultas con datos de relleno.** El 21-12 armó cruces con consultas cargadas con `aaa@aaa.aaa`, `1@memo.com` y el teléfono `1111111111`. Ahora `contactoDeRelleno()` (`src/lib/leads/triage.ts`) las detecta con señales estrechas: teléfono de un solo dígito repetido o correlativo, usuario o dominio de email de un solo carácter repetido. Un error de tipeo como `hotmal.com` no cuenta.
  - Al entrar (formulario general, MCP y formulario de campos) van a `needs_review` con el motivo en `notes`. Nunca se descartan solas.
  - El Ovejero las deja fuera de cruces, ranking y consultas, y cuenta cuántas quedaron afuera en `totales.rellenoIgnorados`.
- **El formulario de campos valida la zona contra la provincia.** El 21-12 una consulta de Saladas (Corrientes) llegó desde la página de Corrientes con la provincia «BUENOS AIRES», y la tasación automática salió con el valor de Buenos Aires: US$ 3.400/ha en lugar de unos US$ 1.900. `controlarProvincia()` (`src/lib/provincia-de-zona.ts`) busca la zona en un padrón de 571 nombres: los departamentos de la serie oficial de MAGyP más las localidades de Corrientes. El padrón vive en `src/lib/data/departamentos-provincia.json` y se genera con `scripts/departamentos-provincia.mjs`.
  - Si la zona figura en una sola provincia, distinta de la declarada, y la consulta llegó desde la página de esa provincia, se corrige la provincia y se deja la nota.
  - Si no hay forma de confirmarlo, la consulta va a revisión y no sale ningún correo automático con un valor.
  - Si la zona figura en varias provincias (Mercedes) o en ninguna, manda la provincia declarada.

## [1.272.0] — 2026-12-23 · rama `feat/registro-intentos-login`

### Agregado
- **Registro de intentos de ingreso al login.** Hasta ahora no quedaba historia de quién intentó entrar. Cada intento con contraseña o pedido de enlace en `/login` avisa a `POST /api/auth/intento` (la contraseña no viaja; mismo origen y tope de 30 cada 10 minutos por IP en la base), y cada ingreso confirmado por enlace o Google se registra en `/auth/callback`. Queda una fila en `login_attempts` con fecha, método, resultado (ingresó, contraseña incorrecta, usuario inexistente, bloqueado, pidió enlace, error), IP, país (`x-vercel-ip-country`) y navegador recortado a 200 caracteres. El correo no se guarda en claro: dominio, máscara (`fu•••@dominio`) y un HMAC-SHA256 con `LOGIN_INTENTOS_SECRETO` para buscar por correo exacto; sin esa variable no se guarda hash. Un «ingresó» con contraseña solo se registra si hay sesión real, con los datos de la sesión. Se distingue «usuario inexistente» de «contraseña incorrecta» del lado del servidor (`login_email_existe`, solo service role); hacia el público el mensaje sigue siendo el mismo.
- **`/admin/ingresos`** (en Sistema): resumen de 7 días, los últimos 200 intentos y búsqueda por correo o IP.
- Migración `20261222_registro_intentos_login.sql`: tabla con RLS y sin políticas (solo service role), índices por fecha, correo e IP, y `purgar_login_attempts(dias)` para la retención de 90 días (falta programarla). Lógica pura y pruebas en `src/lib/login-intentos.ts`.

## [1.272.0] — 2026-12-23 · rama `fix/inmag-estacionalidad-usd`

### Corregido
- **Estacionalidad del INMAG en dólares (`/mercado/inmag` y `/mercado`).** La página daba diciembre como el mejor mes para vender y enero como el peor: comparaba cada mes con el promedio de su año en pesos, y con inflación el precio en pesos sube todo el año. Ahora usa la misma cuenta que el MCP (`price_seasonality`): el INMAG en dólares al blue, cada mes contra su media móvil centrada de 12 meses, mediana entre años. En dólares, los meses más caros son febrero y marzo, y los más baratos septiembre y octubre.
  - `dolarizarInmag()` pasa a `src/lib/mercado/senales.ts` (el MCP la usa desde ahí) y `estacionalidad()` devuelve también la razón de cada mes (`razones`) para pintar el mapa de calor.
  - Nuevo `src/lib/charts/estacionalidad-usd.ts`: arma el índice y las celdas para `InmagDecadaCompleta` y `SeasonalityHeatmap`.
  - Textos de la sección corregidos: ya no dicen «z-score» ni que la inflación «se cancela».
  - «La década completa» deja de estar detrás de `<LoginGate>`: el MCP y el video «La vuelta del año» mandan a esa página, y quien llegaba sin cuenta veía el cartel de ingreso. El ranking de los doce meses y la descarga CSV siguen con su propio gate.
  - Pruebas nuevas en `src/lib/mercado/senales.test.ts` (dólar del viernes para la rueda del lunes; una serie que se duplica cada año no da diciembre como pico) y `src/lib/charts/estacionalidad-usd.test.ts`.

## [1.272.0] — 2026-12-23 · rama `docs/consistencia-readme-changelog`

### Documentación
- **README, CLAUDE.md y docs al día con el repositorio (23-12-2026).** Cada dato se contrastó con el código, los datos versionados o la base:
  - **Sub-categorías del MAG: 18, no 16.** Lo decían el README (`GET /api/precios?detallado=true`), el nombre del workflow `mag-detailed-prices.yml` y el comentario de `src/app/api/cron/scrape-mag-detailed/route.ts`. Desde la v1.271.7 el lector trae las 18. Cambiar el nombre del workflow no afecta a `gh run list --workflow mag-detailed-prices.yml`, que lo busca por archivo.
  - **Frigoríficos: 1.129, no 1.127** (README y CLAUDE.md), según `src/lib/data/frigorificos-summary.json` del 21-12-2026: 873 habilitados.
  - **Calendario de tareas en CLAUDE.md**, tomado de los `cron` de cada workflow:
    - `scrape-auctions` corre a las 14, 16 y 18 (no solo a las 14);
    - `mag-detailed-prices` corre a las 19:37 de lunes a viernes (no a las 15:30) y GitHub suele demorarlo hasta pasada la medianoche;
    - `mag-lots-pipeline` corre a las 19:42 de martes a viernes (no a las 16:00 martes, miércoles y viernes);
    - `weekly-newsletter` corre lunes y martes;
    - `post-remate-outreach` está en `disabled/`, no corre cada hora.
  - **Cifras de CLAUDE.md con fecha:**
    - rutas API: 180 (antes decía 137);
    - remates: 1.574, con 166 próximos;
    - `mag_consignatarias`: 64;
    - `mag_inmag_history`: 2.340 filas;
    - `usd_blue_history`: 5.759 filas.
  - **Tesis de posicionamiento:** el README enlazaba `docs/strategy/POSITIONING-THESIS.md`, pero `docs/strategy/` está en `.gitignore`, así que el enlace daba 404 en GitHub. Ahora el README dice que es un documento interno. CLAUDE.md y `docs/README.md` aclaran que esos enlaces solo abren en una copia local.
  - Fecha de actualización del pie del README: 23-12-2026.

## [1.271.10] — 2026-12-22

### Corregido
- **Logo de Urioste Canessa SRL.** El perfil y los remates de la firma seguían con el logo de UMC Haciendas Villaguay (el yacaré entre los dos óvalos). Ahora usan el logo oficial nuevo, tomado de uriostecanessa.com:
  - `public/logos/urioste-canessa.png` (versión apilada) para el perfil y la grilla de la portada, con el azul de la marca (`#123b61`) en `logo-map.ts`;
  - el logo horizontal en `remates-enriq.json` para las tarjetas de remate, y la web de la firma pasa a uriostecanessa.com.
  - `umc-villaguay.png` queda en el repositorio sin uso.

## [1.271.9] — 2026-12-22

### Documentación
- **README: sección propia del servidor MCP, en inglés y en castellano.** Lo pidió el equipo del GitHub MCP Registry (pedido 179827, 22-12) antes de aprobar `ar.com.consignatarias/cattle-market`: el README hablaba de la plataforma y el MCP ocupaba un párrafo.
  - Cómo conectarse: endpoint, transporte, versiones de protocolo y configuración de ejemplo para clientes con `mcpServers`, Claude Code y `curl`.
  - Qué es gratis y qué se cobra: las 30 tools sin clave ni cupo; topes diarios por IP solo en las que escriben; descarga masiva por Enterprise o x402, con los precios del código.
  - Tabla de las 30 tools por tema, cuatro preguntas de ejemplo, público y alcance.
  - Verificado contra el servidor en vivo: `tools/list` devuelve 30 tools e `initialize` negocia `2026-07-28`.

## [1.271.8] — 2026-12-22

### Corregido
- **Urioste Canessa SRL, ex Haciendas Villaguay SRL.** La firma cambió de razón social el 04-12-2026 (mismo CUIT) y lo avisó por correo. La ficha ya mostraba el nombre nuevo, pero el scraper de `umchv.ar` seguía poniendo «UMC SA - Haciendas Villaguay SRL» en cada remate.
  - `scripts/scrape-auctions.mjs` (fuente 9) pasa a «Urioste Canessa SRL». El slug `umc-haciendas-villaguay` no cambia, así que los enlaces y el mapeo a `umc-villaguay` siguen iguales.
  - Se corrigieron los 72 remates de `src/lib/data/remates.json` (nombre, título y descripción).
  - También se corrigieron la reseña de la firma (`consignataria-persona-seed.json`), las páginas de remates de Entre Ríos y Corrientes y `/calidad`.
  - El remate de la Expo Mercedes del 04-09 queda con el nombre de ese momento.

## [1.271.7] — 2026-12-22

### Corregido
- **Precios detallados del MAG (`mag-detailed-prices`): fecha, huecos y lectura.**
  - **Fecha.** GitHub largó la corrida del lunes 21-12 a las 00:28 ART del martes. La ruta pidió la rueda del martes, que todavía no había pasado, y devolvió 500. Ahora, antes del mediodía argentino, lee el día anterior (`fechaObjetivoArg`).
  - **Huecos.** Cada corrida vuelve a pedir las ruedas de los últimos 10 días que están incompletas en `mag_prices_detailed`, como ya hacía el INMAG. Al 22-12 faltaban el 9, 10, 14 y 21 de diciembre, y del 20 al 27 de noviembre.
  - **Días de rueda.** Salen del INMAG (días con hacienda vendida), en lugar de martes, miércoles y viernes fijos: el MAG también operó el lunes 14 y el jueves 10 de diciembre. El aviso de error pasa a ser «cinco días sin ninguna rueda».
  - **Lectura.** El regex viejo perdía la primera fila de cada grupo (`<TD><BR>NOVILLOS…`) y las celdas sin cerrar, así que leía 11 de las 18 subcategorías. El lector nuevo va celda por celda (`parseDetallado`) y lee las 18.
  - La lógica pasó a `src/lib/mag-detallado.ts`. Pruebas en `src/lib/mag-detallado.test.ts`, con el HTML real del 01-12 y del 15-12 en `src/lib/__fixtures__/mag-detallado/`.
  - Fuera de la ventana de 10 días, el historial sigue con 11 subcategorías por día. Completarlo requiere una recarga aparte.

## [1.271.6] — 2026-12-21

### Corregido
- **Remates de Rosgan.** Rosgan mudó su sitio a rosgan.app y la API vieja (`api.rosgannet.com.ar`) dejó de existir: desde principios de diciembre el fetch local del NEA traía 0 remates de Rosgan en cada corrida (35 seguidas). `scrapeRosgan()` ahora lee los dos puntos públicos que usa su propia web: la agenda de ferias (`/api/ferias/agenda?month=`, mes corriente y dos siguientes) y los remates propios de Rosgan (`/api/remates`, hora UTC pasada a hora argentina). Pruebas en `scripts/scrapers/rosgan.test.mjs`.
- El enlace a Rosgan en los recursos para consignatarias apunta a `https://www.rosgan.app/`.

## [1.271.5] — 2026-12-20

### Cambiado
- **Las visitas de un recorredor sin cookies ya no se cuentan.** Desde el 12-12 un robot pide una página por vez, sin guardar la cookie `cid` y diciendo venir de una página nuestra; cada página contaba como un visitante nuevo (1.402 el 13-12 contra ~150 reales) e inflaba las visitas a las fichas. `/api/track/visit` y `/api/profile-views` no registran una visita que viene del propio sitio desde un navegador sin visita previa (`src/lib/visita-robot.ts`). Con los datos del 20-11 al 11-12, eso deja afuera la primera visita de ~1,5 personas reales por día; cuando vuelven se cuentan. Si la base no responde, se cuenta igual.

## [1.271.4] — 2026-12-19

### Seguridad
- **Dependencias con fallas conocidas al día:** next 15.5.29, vite 8.4.4, protobufjs 7.6.6 y semver 7.8.6 / 6.3.2. `pnpm audit` sin fallas.
- **Topes en la base para formularios públicos que mandan correo o crean cuentas.** Se suman a los límites en memoria, que no frenaban repartiendo pedidos entre instancias.
  - Propuesta PRO: 10 por hora por IP y 3 por día por destinatario.
  - Arrepentimiento: 10 por hora por IP; pasado el tope, ofrece escribir por correo.
  - Altas por pago público (Enterprise y PRO): 15 por hora por IP.
  - Consultas a firmas: 15 por hora por IP, para todas las firmas juntas.
- **Las conversiones (`subscription_paid`, `guia_purchased`, `informe_purchased`) las registra solo el servidor.** `/api/track/event` las rechaza: desde el navegador inflaban las métricas y daban karma sin tope.
- **El depósito `consignataria-assets` ya no acepta cargas con la clave pública.** Las cargas del sitio usan la clave del servidor. Migración aplicada el 17-12.

## [1.271.3] — 2026-12-17

### Cambiado
- **Los avisos de campos en venta muestran solo el precio pedido.** Se sacó la estimación propia y la frase que comparaba el pedido contra ella («por encima» o «por debajo»): jugaba en contra de quien publica. En los campos que solo se arriendan la estimación sigue, y el tasador `/campos/valuar` no cambia.

## [1.271.2] — 2026-12-17

### Cambiado
- **/categorias-de-hacienda: title y description orientados a las categorías de hacienda bovina.** La página tiene 1.925 impresiones, CTR 0,94 % y posición ~7,4 (GSC, 19/11–16/12). El title (85 car. con la plantilla) se cortaba y la description (260 car.) mostraba precios del día y fechas.
  - Title (64 car., sin sufijo de marca): «Categorías de hacienda bovina: ternero, novillito, novillo y más».
  - Description (157 car.): lista las siete categorías y anticipa sexo, edad, peso y cuál vale más por kilo. Open Graph alineado.
  - H1, cuerpo, schema y canonical sin cambios. Corrida SEO 512.

## [1.271.1] — 2026-12-17

### Cambiado
- **/precio-de-la-carne-hoy: title y description orientados a «precio de la carne hoy en Argentina» y «kilo de carne».** La página tiene 530 impresiones, CTR 0,57 % y posición ~9 (GSC, 19/11–16/12). El title (84 car. con la plantilla) terminaba en una fecha ISO y la description (304 car.) se cortaba.
  - Title (58 car., sin sufijo de marca): «Precio de la carne hoy en Argentina: kilo vivo y mostrador».
  - Description (138 car.): responde cuánto vale el kilo de carne y anticipa por qué el asado cuesta más que el kilo vivo. Open Graph alineado.
  - H1, cuerpo, schema y canonical sin cambios. Corrida SEO 510.

## [1.271.0] — 2026-12-17

### Agregado
- **El aviso de «zona de venta» queda encendido.** El formulario juntaba anotados desde septiembre y el aviso nunca había corrido. Ahora se revisa de lunes a viernes después del cierre del mercado. El registro público muestra solo cantidades.
- **Respuesta a los lotes chicos.** A quien consulta por menos de 40 cabezas el agente le escribe que no lo puede tomar y le deja los remates y las consignatarias. Antes lo descartaba sin avisarle.
- **Resumen diario de pedidos:** suma campos sin publicar, consultas a firmas sin responder y correos que rebotaron cuando hay un teléfono para llamar.

### Cambiado
- **Formularios que prometían de más.** Ya no dicen «lo publicamos en el día», «la consignataria te contactará» ni «le mandamos tu consulta a la firma».
- **Ficha de un campo:** la estimación de valor no se muestra en superficies de menos de 20 ha ni cuando el precio pedido se aparta más de tres veces, porque ahí no describe el campo.

## [1.270.1] — 2026-12-16

### Cambiado
- **/que-es-la-capitalizacion-de-hacienda: title y description orientados a «capitalización de hacienda».** La página está en posición ~4,3 con CTR 1,75 % (GSC, 28 días). El title (85 car. con la plantilla) se cortaba y la description (339 car.) se cortaba a mitad de la definición y terminaba en una fecha.
  - Title: «Capitalización de hacienda: qué es, contrato y reparto».
  - Description (154 car.): el reparto habitual 50/50 o 60/40 (ya en la FAQ), el contrato y la diferencia con el pastoreo. Open Graph alineado.
  - H1, cuerpo, schema y canonical sin cambios. Corrida SEO 508.

## [1.270.0] — 2026-12-16

### Agregado
- **/mercado/comercio-exterior: qué pasa afuera y qué significa para la hacienda.** Página nueva, en el menú de Precios y en el sitemap, enlazada desde /mercado, /mercado/internacional, /frigorificos y la ficha de cada frigorífico con plantas habilitadas.
  - **Plantas cerca del campo:** buscador por provincia y mercado sobre las plantas que faenan vacunos y están vigentes en al menos una de las seis listas. Si la provincia no tiene (todo el NEA), lo dice y muestra las más cercanas por límite provincial. Orden neutral, sin relación con planes pagos.
  - **Cuánto se exporta:** toneladas y dólares por destino, último mes y acumulado contra el año anterior (INDEC, octubre de 2026). Lee la misma serie que El Corredor, así que se actualiza con ella. Lo que está bajo secreto estadístico va como «reservado» o «sin cifra», nunca como cero.
  - **Cupos:** China (511.000 t en 2026 y 521.000 en 2027; 80 % alcanzado el 24-11-2026), Estados Unidos (20.000 t por año), Hilton (29.389 t) y Mercosur–Unión Europea (99.000 t para todo el bloque). Cada cifra, con su fuente y su fecha.
  - **Novedades:** siete fichas con qué cambió, a quién le toca y qué conviene mirar. No se publican suspensiones de empresas con nombre.

## [1.269.4] — 2026-12-16

### Cambiado
- **/como-funciona-un-remate-ganadero: title y description orientados a «remate de hacienda».** La página está en posición ~4,2 con CTR 1,63 % (GSC, 28 días). El title (85 car. con la plantilla) se cortaba y la description (268 car.) se cortaba antes de la comisión y terminaba en un precio diario.
  - Title: «Remate de hacienda: cómo funciona, comisión y gastos».
  - Description (160 car.): los 6 pasos, comisión habitual del 3 % al 5 % más IVA, gastos y remate físico o televisado, sin precio diario. Open Graph alineado.
  - H1, cuerpo, schema y canonical sin cambios. Corrida SEO 505.

## [1.269.3] — 2026-12-16

### Cambiado
- **/desbaste-de-la-hacienda: title y description orientados a «desbaste en ganadería».** La página está en posición ~4,2 con CTR 1,05 % (GSC, 28 días); las consultas «desbaste animal» y «que es el desbaste en ganaderia» no tienen clics. El title (85 car. con la plantilla) se cortaba antes de «cómo se calcula» y la description (275 car.) antes del ejemplo.
  - Title: «Desbaste en ganadería: qué es y cómo se calcula (3–8%)».
  - Description (159 car.): definición, rango habitual 3–8 % y ejemplo en kilos (450 kg con 5 % = 427,5 kg netos), sin precio diario. Open Graph alineado.
  - H1, cuerpo, schema y canonical sin cambios. Corrida SEO 501.

## [1.269.2] — 2026-12-16

### Corregido
- **RENSPA: son 13 dígitos, no 17.** `/que-es-el-renspa` (título y descripción incluidos), `/que-es-el-dte`, `/que-es-senasa`, `llms.txt` y el mensaje de `renspa_lookup` en el MCP decían «17 dígitos». Son 13 dígitos, que con los cuatro puntos forman 17 caracteres (00.000.0.00000.00); el validador ya lo aplicaba bien.

## [1.269.1] — 2026-12-16

### Corregido
- **Frigoríficos: «transferido» y «reposición» ya no se leen como «no faena bovinos».** Son estados de trámite del registro de SENASA. Contrastados con el padrón vigente y con la lista de mataderos de la Unión Europea, esas plantas faenan (General Pico, Carnes Pampeanas, Mercobeef, Rafaela, entre otras). Vuelven a mostrar el formulario para ofrecerles hacienda y a recibir propuestas. Siguen como «no» las suspendidas, las dadas de baja y las que no tienen el rubro.
- **El aviso «no encontraron un teléfono al que llamarte» sale sólo si la ficha no muestra teléfono.**

## [1.269.0] — 2026-12-16

### Agregado
- **Comercio Exterior: cuatro mercados más en la ficha del frigorífico.** A China y Japón se suman la Unión Europea (82 plantas, TRACES, lista del 11-12-2026), Estados Unidos (60, USDA FSIS, 16-11-2026), Arabia Saudita (42, SFDA, 17-03-2026) y Chile (24, SAG, 08-07-2026). Son 134 plantas en total, cruzadas con el padrón de SENASA por número oficial. Cada habilitación muestra su fuente y las dos fechas: la del listado y la de lectura. No se copiaron representantes, teléfonos, correos ni domicilios. Las cuatro plantas europeas de sólo equinos quedan afuera.

### Corregido
- **La ficha ya no dice «con perfil exportador» ni «exportador».** Ese dato salía de un relevamiento web sin fuente oficial. Ahora lo que se dice sobre exportación sale sólo de las listas oficiales.
- **Se saca la capacidad de faena de Arre Beef (311.000 cabezas/mes) y Frigorífico General Pico (144.000).** Valores no creíbles como mensuales, del relevamiento web de marzo; quedan sin dato hasta tener una fuente.

## [1.268.8] — 2026-12-16

### Agregado
- **/productividad: una línea en el pie con los terneros y terneras del país al 31-12-2025 (14.405.022, MAGyP sobre SIGSA/SENASA; ancla `#terneros`).** Calculado de `stock-departamental.json` en el render. Es el dato que cita el reel 25 de Instagram; el ritmo «por segundo» queda en redes, no en la web.

## [1.268.7] — 2026-12-16

### Corregido
- **Calendario antiaftosa 2026: fechas oficiales por provincia, en la página y en el MCP.** La segunda campaña figuraba como «segundo semestre», con septiembre a noviembre marcados; el calendario definitivo de SENASA la fija del 8 de junio al 10 de julio en la mayor parte del país.
  - /calendario-sanitario-bovino: tabla con las dos campañas por provincia y plan, vista de 12 meses corregida, y textos, preguntas y description alineados.
  - Campaña 2027: SENASA todavía no publicó el calendario (revisado el 16/12/2026). El 15 de febrero va como dato informado en reuniones de La Pampa y San Luis, sin confirmación oficial.
  - Elección de veterinario para 2027: el plazo figura como cerrado el 15/12/2026.
  - MCP `fmd_vaccination_calendar`: con provincia, devuelve inicio y cierre de cada campaña; siempre informa el estado de 2027.

## [1.268.6] — 2026-12-15

### Cambiado
- **/calendario-sanitario-bovino: title y description que entran enteros y ponen «SENASA» junto al término buscado.** La guía tiene 1.057 impresiones en 28 días, posición ~6,3 y CTR 1,6 % (GSC); la consulta más vista es «calendario sanitario bovino senasa» y el title rendido (93 car.) dejaba «SENASA» al final, cortado. La description (262 car.) se cortaba antes de los datos.
  - Title: «Calendario sanitario bovino SENASA: aftosa y brucelosis».
  - Description (162 car.): las dos campañas antiaftosa 2026 (Res. 711/2025) y el vacunador que se elige desde 2027 (Res. 201/2026), datos que ya están en la página con su fuente. Open Graph alineado.
  - H1, cuerpo, schema y canonical sin cambios. No se agregan fechas 2027: SENASA todavía no publicó el calendario oficial de campañas 2027. Corrida SEO 492.

## [1.268.5] — 2026-12-15

### Cambiado
- **/que-es-el-equivalente-vaca: title y description orientados a la búsqueda «equivalente vaca».** La página está en posición ~4 con CTR 1,3 % (GSC, 28 días); el title arrancaba con «Qué es…» y sumaba «receptividad», y la description (282 car.) se cortaba antes de los coeficientes.
  - Title: «Equivalente vaca (EV): qué es y tabla por categoría».
  - Description (161 car.): definición (vaca de cría de 400 kg = 1,00 EV) y coeficientes de la tabla (toro 1,20, novillo 1,10, novillito 0,75, ternero 0,55). Open Graph alineado.
  - H1, cuerpo, schema y canonical sin cambios. Corrida SEO 491.

## [1.268.4] — 2026-12-15

### Corregido
- **/mercado/canuelas no atribuye a la rueda del tablero los promedios por categoría de otra rueda.** El tablero (`detailedCategories`, haciinfo000502) se carga durante la rueda y el cierre por categoría (`categories`) llega después. La página decía «rueda del 15 de diciembre … la vaca promedió $3.147» con la vaca del cierre del 14/12 (provisorio del MAG del 15/12: $2.724).
  - `cierreVsRueda` en `src/lib/mercado/inmag-rueda.ts`: compara la `observedDate` de las categorías del MAG con `detailedCategories.date` (el ternero, mensual, no cuenta).
  - Si no coinciden: la description, el párrafo de respuesta y la FAQ 1 dan el tablero de la rueda con sus cabezas y rotulan novillo (INMAG), vaca, novillito y vaquillona como «cierre de la rueda del 14 de diciembre»; las tarjetas de categoría muestran esa fecha.
  - Si coinciden, el texto queda como en 1.268.2. Title, H1 y canonical sin cambios. Tests del helper. Corrida SEO 490.

## [1.268.3] — 2026-12-15

### Cambiado
- **/rendimiento-al-gancho: title y description que entran enteros en el resultado de Google.** El title rendido tenía 96 caracteres y la description 313, y Google cortaba la respuesta.
  - Title: «Rendimiento al gancho: cuánto rinde un novillo (56-58%)».
  - Description (~153 car.): rinde 56-58%, 450 kg vivos → ~`kgGancho` kg de res, fórmula y paso de precio vivo a gancho. El precio por kg fechado queda en el cuerpo de la página.
  - H1, Open Graph, cuerpo y canonical sin cambios. Corrida SEO 488.

## [1.268.2] — 2026-12-15

### Corregido
- **/mercado/canuelas no mezcla la fecha de la rueda con un INMAG de otra rueda.** Cuando el tablero por categoría (`detailedCategories`) es de una rueda cuyo INMAG todavía no cerró (el scraper descarta las filas «Falta cerrar»), el último INMAG es de la rueda anterior. La página decía «rueda del 14 de diciembre … novillo $3.882 (INMAG)» con el INMAG del 11/12.
  - Nuevo `src/lib/mercado/inmag-rueda.ts` (`inmagVsRueda`): compara la fecha del último punto de `inmag.series` con `detailedCategories.date`.
  - Si no coinciden: la description, el párrafo de respuesta, la FAQ, el Dataset y el Speakable usan las categorías de la rueda y rotulan el novillo como «INMAG de la rueda del 11 de diciembre»; la tarjeta «Novillo (INMAG)» muestra su fecha y `variableMeasured.observationDate` pasa a ser la fecha del INMAG.
  - Si coinciden, el texto queda igual que antes. Title, H1 y canonical sin cambios.
  - Tests del helper.

## [1.268.1] — 2026-12-15

### Corregido
- **Garrapata: norma vigente.** `senasa-sanidad.ts` (que alimenta `animal_health_plan`, `livestock_movement_rules` y las páginas de sanidad) citaba las Res. SENASA 382/2017 y 917/2024, que la **Res. 655/2026** (B.O. 22/07/2026, art. 29) abrogó.
  - Ahora cita la 655/2026 y describe sus tres estrategias por zona: RS, E y C (art. 5 y Anexo II).
  - Reglas de movimiento: inspección pre-despacho (FIDHA) y tratamiento precaucional para los egresos de zona C hacia zonas E y RS (art. 16); faena inmediata con DT-e «FAENA INMEDIATA GARRAPATA» (art. 17).
  - Ejemplo del Anexo II: Corrientes entera en C, Entre Ríos entera en E.
- **Aftosa: desde cuándo rige la segunda campaña sólo para terneros.** Decía «desde 2025/2026»; la Res. 711/2025, Anexo III, la fija «a partir del año 2026». Corregido en el calendario del MCP y en `/calendario-sanitario-bovino`.

## [1.268.0] — 2026-12-15

### Agregado
- **Comercio Exterior, etapa 1 (datos): qué plantas están habilitadas para China y Japón.** La base de plantas argentinas en los registros de destino entra al repo (`src/lib/data/frigorificos-exportadores.json`, 109 plantas, lectura del 14-12-2026): registro de la Aduana de China (CIFER) por especie y listado del MAFF de Japón, cruzados con el padrón de SENASA. La clave es el **número oficial de SENASA**, no el CUIT ni la matrícula: una empresa con varias plantas muestra cada una con su propio estado (Arre Beef Escobar, 1301, vigente; Pérez Millán, 2082, suspendida). Sin domicilios, teléfonos ni correos.
- **Consultas tipadas** en `src/lib/comercio-exterior/plantas-habilitadas.ts`: plantas por destino, especie, estado y provincia; vigentes para China que faenan vacunos (39; Brekan, 1974, queda afuera por su rubro de faena suspendido en SENASA); búsqueda por número oficial; y la línea de fuente de cada dato.
- **La ficha del frigorífico muestra la habilitación por destino**, planta por planta: «Habilitada para China · carne vacuna» o «Suspendida», con registro, vencimiento, fuente y fecha («Aduana de China (CIFER), leído el 14-12-2026»; «MAFF de Japón, listado del 30-11-2026»). Nunca dice «exporta». En las suspensiones sin causa publicada va «motivo no informado»; sólo la 2082 tiene motivo publicado, con su fuente. 71 fichas muestran el bloque.
- Tests: China vacuna 71 / 66 / 5, Japón 5, las 39 que faenan, Corrientes, Chaco, Formosa y Misiones sin plantas habilitadas, y el JSON sin datos personales.

## [1.267.0] — 2026-12-15

### Cambiado
- **La portada vuelve a abrir con el muro de consignatarias.** Las firmas con remates en los últimos 60 días, con su logo, son lo primero que se ve, bajo «Las consignatarias de hacienda de la Argentina, en un solo lugar». Después viene el productor (valuador, próximos remates y enlaces) y, para las firmas, la ficha gratis; el informe con su marca queda como un servicio más, no como el producto de la portada. El title y la description no cambian. Las secciones de venta del informe siguen en `src/components/pro/PortadaPro.tsx`, fuera de la portada.

### Restaurado
- `ConsignatariasShowcase`, el muro de firmas, con la opción `soloMuro` para usarlo sin su encabezado.

## [1.266.0] — 2026-12-15

### Cambiado
- **Portada completa para PRO Consignataria**, como un archivo de Figma (lienzo con grilla de puntos, frames con nombre, manijas y cursores). Las dos hojas del producto se dibujan con datos reales del sitio: las bandas de precio de los últimos 30 días y el INMAG y el dólar del día. Secciones nuevas: cómo le llega al cliente por WhatsApp, hoja por hoja con cada parte señalada, el respaldo de El Corredor con las tapas de las últimas ediciones y sus fuentes, cómo empieza en tres pasos y el precio con lo que incluye y lo que no. El bloque del productor (valuador, remates y enlaces) queda abajo, sin cambios de contenido. El title y la description no se tocaron.

## [1.265.1] — 2026-12-15

### Corregido
- **Frigoríficos: el ciclo sale del padrón SENASA.** En 22 plantas que ya estaban en el directorio, el ciclo venía de la lista curada original y no se actualizaba con el padrón. Por ejemplo, Duhalde y Cía (Curuzú Cuatiá) y la Municipalidad de Riachuelo figuraban como Ciclo III (depósito, «no faena») y SENASA las registra como Ciclo I, con faena bovina. `merge-senasa-into-frigorificos.mjs` ahora toma el ciclo del padrón cuando el CUIT figura en él. Se corrige en las fichas, el listado, el filtro por ciclo y el MCP (`find_meat_plant`). Conteo por ciclo: I 187→203, II 538→540, III 402→384.

## [1.265.0] — 2026-12-14

### Cambiado
- **PRO Consignataria ahora es El Corredor con tu marca.** Dos hojas por mes del mercado con el logo, los colores y el contacto de la firma, para mandar por WhatsApp a sus clientes. ARS 150.000 + IVA por mes, sin permanencia. Reemplaza al plan de ARS 45.000. Nombre, precio, qué incluye y qué no salen de un solo archivo (`src/lib/pro-consignataria.ts`).
- **Portada nueva para la consignataria**, con acceso directo del productor al valuador, el INMAG y los próximos remates.
- **El plan se pide por correo; no se paga por internet.** El checkout público, USDC, el canje de puntos y la suscripción desde el panel devuelven 410 para este plan. Las suscripciones existentes, los webhooks y los demás productos no cambian.
- **El sello ★ PRO y el orden preferente dependen solo de una suscripción vigente.** La marca manual `featured` ya no da sello ni funciones a consignatarias (frigoríficos sin cambios).
- **Correos al día con el plan nuevo:** propuesta a pedido, bienvenida, aviso de visitas, resumen mensual, pie del newsletter semanal y aviso de consulta. El aviso de consulta ya no ofrece el contacto del productor a cambio de PRO.
- **La ficha gratuita** suma el cartel de remates para la web de la firma y sus estadísticas: visitas, origen y búsquedas en Google.
- Planes, términos, propuesta en PDF, llms.txt, API de planes y servidor MCP actualizados con el plan nuevo.

### Corregido
- **Planes:** se sacó la cifra fija «500+ productores reciben los emails»; la lista tiene 240.

### Eliminado
- Componentes de la portada anterior, capturas y demos de la propuesta vieja y el canje de puntos del panel, que quedaron sin uso.

## [1.264.26] — 2026-12-14

### Corregido
- **El Corredor: la proporción de hembras se calcula sobre todas las cabezas del mes.** La página decía «todas las cabezas» y usaba una muestra de lotes que cubre cerca del 41 % (31.928 de 78.318 en noviembre). Ahora sale del informe mensual oficial del Mercado Agroganadero, con la serie recalculada desde noviembre de 2025: noviembre de 2026 pasa de 61,3 % a 59,0 % y julio, de 62,9 % a 59,2 %. La composición por categoría usa el mismo total, que coincide con el anexo.
- **El Corredor: lluvias en Corrientes.** El informe daba a entender que no había mediciones en Corrientes y Mercedes. El INTA mide en las dos: se aclara y se suma su último dato, con la cita. Vence solo a los tres meses.

### Eliminado
- **El Corredor ya no publica datos de Australia.** Los términos de MLA no permiten compartirlos ni usarlos comercialmente sin permiso escrito.

## [1.264.25] — 2026-12-14

### Cambiado
- **El Corredor: títulos de reporte corporativo.** Cada página lleva un título fijo que nombra la sección («Puntos principales», «Dispersión de precios por categoría», «Metodología y fuentes»), y el dato del mes va en una línea debajo. Antes el título le hablaba al lector («Si sólo leés una página, es ésta») o era el dato mismo. Sale de `encabezado()` en `informe_v2.py` y rige desde la edición de diciembre, que se publica el 1 de enero de 2027. Los números y la cantidad de páginas no cambian.
- **Asunto del correo de El Corredor:** «Informe mensual del mercado ganadero» en lugar de «tu copia adentro».

### Corregido
- **El Corredor:** el rótulo del último mes ya no pisa los de referencia en el gráfico de hembras, y los encabezados de las columnas de texto quedan alineados con su columna.

### Documentación
- Changelog con formato parejo: mismas separaciones en todas las versiones y las 1.179 en su lugar. No se tocó el texto de ninguna entrada.

## [1.264.24] — 2026-12-14

### Corregido
- **Pagos sin otorgar.** El webhook de Rebill no valida ningún pago, y la reconciliación salteaba el PRO de usuario, Enterprise y las suscripciones a informes: quien pagaba eso no recibía nada. Ahora otorga los tres. Si el acceso quedó dado y el mail no salió, reintenta solo el mail.
- **Cada pago se aplica una sola vez.** La reconciliación anota cada pago en un registro (`src/lib/rebill-turno.ts`), con la misma clave que va a usar el webhook para Rebill v3: no se duplica el mail, una baja posterior no se reactiva y, con dos planes de API pagados seguidos, queda el último. Las altas guardan el id de la suscripción, que es lo que habilita la baja. Un error al leer la base corta ese pago en vez de tratarlo como cliente nuevo.
- **El workflow falla si queda un pago cobrado sin otorgar.** La ruta respondía 200 igual y daba verde.

### Seguridad
- **Mail de compradores en un log público.** La reconciliación devolvía el mail y el workflow lo imprimía (pasó una vez, el 27-10). Se sacó de la respuesta, también de los mensajes de error (si fallaba la entrega de un informe, el error traía el mail), y las casillas internas, del log del digest de leads.

## [1.264.23] — 2026-12-14

> Puesta al día de la documentación. Incluye lo que entró a `main` sin anotarse entre el 18-11 y el 13-12.

### Agregado
- **MEMOLA, quién opera la plataforma:** bloques y líneas con enlace en arrendamiento, frigoríficos, consignatarias, remates y guías, y medición de cuántas veces se ven (`memola_block_view`). 18 al 24-11 y 02-12.
- **Control de la provincia de cada frigorífico** contra el padrón de SENASA (`scripts/check-frigorificos-provincia.mjs`). 07-12.

### Cambiado
- **`/mercado/arrendamiento` muestra el INMAG como valor principal**; el índice sugerido del MAG queda como referencia secundaria. Se suma el cierre mensual oficial, y el promedio del período deja de presentarse como el que se liquida. 18-11 y 01-12.
- **Títulos y descripciones para buscadores**, en tandas del 04 al 13-12: precios por categoría, arrendamiento, guías, directorio y valor de la hectárea en Buenos Aires. Se quitó el año fijo de los títulos que envejecían.

### Corregido
- **El calendario ya no lista dos veces la misma subasta** cuando una firma aparece en dos fuentes. Vale para `/remates`, sus vistas y el MCP. 22-11.
- **`/mercado/inmag` muestra la fecha del dato**, no la de la corrida. Una fecha sola ya no se corre al día anterior. 05-12 (#162).
- **El Corredor:** el encabezado muestra el INMAG mensual oficial de la edición y rotula aparte el dato del día. La publicación reintenta si `main` avanzó mientras tanto. 01 y 07-12.
- **`/precios/terneros`** dice «sin dato» en vez de una variación de +0 % falsa. 07-12.
- **Frigoríficos:** un establecimiento de Ezeiza pasa a Buenos Aires, como figura en SENASA. 07-12.
- **Fechas y porcentajes en formato argentino** en arrendamiento e INMAG. 07 y 09-12.

### Documentación
- README con las cifras de hoy (1.127 frigoríficos, 2.335 ruedas de INMAG) y con la Banda, El Corredor, los remates en vivo del MCP y el ternero observado. Decía tres endpoints públicos y son dos.
- El README ya no repite el número de versión, que había quedado en 1.252.0: remite a este archivo.

## [1.264.22] — 2026-12-14

### Corregido
- **El agente no escribe si no puede leer las bajas.** Un error al leer `agente_bajas` se tomaba como «nadie pidió la baja». Ahora la corrida se corta y queda en error.
- **Una baja que no se pudo guardar se reintenta.** Se guarda antes de dar el correo por procesado; si falla, el correo queda sin leer para la próxima corrida. El tablero de prospectos también avisa si no pudo leer las bajas.

## [1.264.21] — 2026-12-07

### Agregado
- **Scraper de remates, CACG: predio y web de la firma.** `mapCacgRow` (pura, exportada) agrega `venue` (el predio, `building_name`) y `firmWebsite` (web normalizada a `https://`, `null` si no es válida). Son campos opcionales y aditivos en `Auction`, y `deduplicateAuctions` los completa si faltan, como ya hacía con hora y cabezas. Habilita el pin del mapa a nivel predio. Test unitario sin red.

### Corregido
- **Filas viejas de feeds.** Las filas guardadas de Entre Surcos y Canal Rural nunca se reemplazaban, porque `scrapableSlugs` es por firma. Ahora `dropSupersededFeedRows` hace que el feed mande en su ventana (fechas futuras, de su primera a su última) cuando trae ≥10 remates futuros distintos: una cartelera vieja no borra lo que viene. Medido el 07/12 sobre `remates.json` (sin red): 66 filas reemplazadas por la fila fresca del feed y 7 que el feed ya no trae.
- **Identidad de firma antes del primer dedup.** `normalizeFirmIdentity` corre antes; se suma el alias `cyg-n-hacienda` → `campos-y-ganados`. Medido el 07/12: 14 filas cambian de firma canónica, y el dedup colapsa 21.
- **Provincias homónimas.** Washington pasa a Córdoba; San Roque y Esquina, a Corrientes. Además, `parseColomboHtml` ya no inventa «Buenos Aires» cuando falta el lugar.
- `scripts/remates-efecto-fixes.mjs`: medición del efecto, sin red ni escritura.

## [1.264.18] — 2026-12-11

### Corregido
- **El mismo remate de UMC / Urioste Canessa salía dos o tres veces en el calendario.** Haciendas Villaguay SRL pasó a llamarse Urioste Canessa SRL (aviso del 04-12-2026, mismo CUIT 30-58511655-2), y `uriostecanessa.com` publica los mismos remates que `umcsa.net` y `umchv.ar`. El slug `urioste-canessa-s-r-l` no estaba entre las variantes del perfil `umc-villaguay`, así que el colapso del calendario y de la ficha no lo juntaba. Se agregan `urioste-canessa-s-r-l`, `urioste-canessa` y `uc-urioste-canessa-consignatarios` (elrural.com) al perfil y su razón social canónica pasa a «Urioste Canessa SRL».
- Efecto medido sobre `remates.json` del 08-12 (sin red): Mercedes 10-12 (1301/1321/1323), Durazno 11-12 (1332/1350) y Villaguay 18-12 (1429/1430/1433) quedan una vez cada uno. Comandante Fontana y Durazno del 11-12 siguen siendo dos remates distintos (test).
- **«Canal Rural - Honduras 5952 Palermo, CATAMARCA».** El televisado de Campos y Ganados del 03-12 (id 1269) llegó con la dirección completa de los estudios y provincia Catamarca, y `VENUE_FIX` solo reconocía «PALERMO» a secas. Nuevo `venueFixOf` con patrones de sede: Canal Rural / Honduras 5952 → «Canal Rural, Palermo», CAPITAL FEDERAL. La usa `applyLocalityProvince`, el paso que corre en producción. (El «Durazno» del 11-12 ya figura en Entre Ríos en la fuente.)
- **El agente cerrador no escalaba un aviso de cambio de razón social.** El 04-12 Haciendas Villaguay avisó que pasa a Urioste Canessa SRL con correos nuevos; el modelo lo leyó como «automatica» con `escalar=false` y quedó en la base sin que nadie lo viera. Nueva regla determinística `avisaCambioDeFirma` (razón social, CUIT, correos, domicilio, CBU o cuenta bancaria): `debeEscalar` la respeta aunque el modelo diga automática, el filtro de autorespuestas por encabezado no la descarta, también si el aviso viene solo en el asunto, y el prompt lo aclara. Sobre los 15 correos entrantes guardados, marca solo ese.

## [1.264.14] — 2026-12-04

### Seguridad
- Dependencias con alerta abierta, vía `overrides`: `ws` 8.23.1, `dompurify` 3.5.1, `cross-spawn` 7.1.2, `glob` 14.0.7 y `minimatch` 11.0.10 (también en el adaptador de `vendor/`). Las alertas de `next` se cierran con la PR #143.

### Corregido
- **Fichas de firmas: 644 errores de Postgres por día.** La galería de videos filtraba `consignatarias` por `slug`, una columna que no existe; ahora usa `canonical_slug`.
- **El fetch local del NEA respeta `AGENT_STOP`.** La guarda vivía solo en la copia de la PC y se perdía al alinearla con GitHub.

## [1.264.13] — 2026-12-04

### Corregido
- **La variación por categoría ya no cae a 0 %.** El scraper corre varias veces por día y en la segunda corrida medía la rueda contra sí misma: el novillo bajó 4,2 % en la rueda del 02/12 y se publicaba 0 %. Ahora la variación se mide entre ruedas (`scripts/rueda-categoria.mjs`).
- **Los precios por categoría salen el mismo día que el INMAG.** El scraper pedía solo la rueda de ayer, así que iban una rueda atrás hasta la madrugada, y una corrida salteada perdía esa rueda. Ahora pide la de hoy si ya pasó el cierre (14:00) y, si no hay datos, retrocede hasta 5 días. Una rueda más vieja nunca pisa a la publicada.
- **Origen de la hacienda: un día sin rueda ya no borra las provincias.** El 03/12, jueves sin rueda, el sitio pasó de 3.821 cabezas a 30, todas de Buenos Aires, y `/mercado/origen/*` deja sin página a las provincias que faltan. Con menos de 1.000 cabezas se conserva la última rueda.
- **Maíz, soja y dólar: la variación es contra el día anterior**, no contra la corrida anterior (se borraba en la segunda corrida del día).
- **`/mercado`, comparativa por categoría:** decía «Precio actual» sobre un dato de diciembre de 2024. Ahora dice el mes.
- **Respaldo para el atraso de los crons de GitHub.** Si el scraper no corrió desde las 14:00, lo lanza el agente de operaciones (`agente.yml`), que siempre está vivo. Entre el 29-11 y el 02-12 el cron llegó a salir 21 h tarde. También lanza cada 30 minutos la reconciliación de pagos, que está programada cada 10 y corría una vez por día.

## [1.264.12] — 2026-12-03

### Cambiado
- **Agente cerrador: un solo recordatorio a la contraparte, el día 7.** `CADENCIA_CONTRAPARTE_DIAS` (`src/lib/agente/reglas.ts`) pasa de `[0, 3, 7, 14]` a `[0, 7]`. Medido el 13-11-2026: de 171 correos salientes, 77 fueron `recordatorio_oferta` y ninguno trajo una respuesta positiva; el único ACEPTO llegó a la hora del primer correo y las dos respuestas a recordatorios fueron negativas (una terminó en baja definitiva). El único efecto es mandar menos: no cambia ninguna regla de envío (días hábiles 8–19, tope de 20 contactos nuevos por día, BAJA para siempre, contacto solo después de un ACEPTO por escrito, el agente nunca acuerda precio ni comisión). `DIAS_OFERTA_VIVA` sigue en 17. Para volver atrás alcanza con restaurar el arreglo.
- **El recordatorio trae un dato nuevo en vez de «les reenvío la consulta».** Con precio observado de la categoría esta semana (`precioReferencia()`, nuevo en `src/lib/agente/precio-referencia.ts`, lee el mismo `market-prices.json` que la tool MCP `livestock_prices` y descarta los valores derivados por ratio, como terneros), dice ese precio como referencia de mercado y aclara que el precio lo acuerdan las partes. Sin precio, dice cuántos días lleva abierto el caso (el comprador buscando o la hacienda ofrecida). Mantiene ACEPTO, el cobro solo si se concreta y «con un "no" alcanza y no insistimos». El motor lee `created_at` del lead para ese conteo.

### Tests
- `cadencia.test.ts` y `mensajes-tipos.test.ts`: 0 y 1 recordatorios, nada después del día 7. `recordatorio.test.ts` (nuevo): `precioReferencia` con fuente inyectada y la plantilla con y sin precio.

## [1.264.11] — 2026-12-03

### Corregido
- **`/remates/en-vivo` y `live_auctions` no veían el canal de Néstor Hugo Fuentes.** El canal estaba mapeado (`nestor-fuentes` en `youtube-channels.json`), pero el scraper publica sus remates como `nestor-hugo-fuentes` (19 de 23 en `remates.json`), un slug que no canonicalizaba: la pared no encontraba canal y 6 remates de los próximos 30 días quedaban sin transmisión posible. El slug se suma a los `allSlugs` del perfil (`consignataria-slugs.ts`), así que también redirige 308 al perfil canónico. Test nuevo `src/lib/youtube-live.test.ts`: todo canal del mapa con `channelId` `UC…` de 24 caracteres, URL y título, sin canales repetidos, y Fuentes resuelto desde los tres slugs del scraper.
- Medición de cobertura (ventana 20-09 → 19-12-2026): de 100 firmas con remates, 11 tienen `youtubeUrl` en algún remate y 8 de ellas están mapeadas. Las 3 que transmiten sin canal (Ganaderos de Ceres, Soc. Agrícola Ganadera de San Martín, Etchevehere Rural; más Alzaga Unzue fuera de la ventana) quedan pendientes: el repo no guarda el canal de sus videos y no se resolvió por red.

## [1.264.10] — 2026-12-02

### Corregido
- MCP, tools de listado: el `limite` del inputSchema declara `minimum: 1` y `maximum` con el tope real de cada tool (upcoming_auctions 50, find_livestock_broker 25, broker_activity_ranking 45, find_meat_plant 30), así un agente sabe cuánto pedir. El servidor sigue recortando igual. Server card en espejo. Nota de d4.

## [1.264.9] — 2026-11-29

### Corregido
- **CI de `main` en verde otra vez.** `precio-estimado.route.test.ts` clasificaba las categorías solo por `source` y daba por hecho que el ternero siempre es INMAG × 1,10. Desde que el scraper trae el ternero observado de MAGyP (`observado: true`, primer dato el 20-11), el MCP lo informaba bien y el test fallaba: CI rojo del 21-11 al 29-11, que además frenaba las PRs #155 y #156. El test ahora usa la misma regla que el route (observado = `observado: true` o fuente MAG) y la rama ESTIMADO se prueba aparte con un dato fijo, para que no quede sin cubrir el día que todas las categorías vienen observadas.
- **MCP `livestock_prices`: la fecha deja de ser «Sem 9».** `sioWeek` se escribió a mano el 10-03 y el scraper nunca lo actualizó, así que cada respuesta decía «observación SIO (Sem 9)» durante nueve meses. Ahora `week` (mismo campo, mismo contrato string|null) lleva la fecha de la última rueda observada del MAG (`observedDate`) y el texto dice «última rueda: 27/11/2026».

## [1.264.6] — 2026-11-20

### Corregido
- **El Corredor v2: el anexo nombra el corte real.** Deja de decir «noviembre completo» como texto fijo: el título sale del mes y de la fecha de corte de los datos («noviembre al 13/11» cuando el mes no cerró).
- **El Corredor v2: remates sin provincia fuera del gráfico.** Los remates del calendario sin provincia se graficaban como una barra «Sin dato»; ahora van como nota al pie y no pueden quedar en el titular.
- **Mail de El Corredor: eyebrow en castellano** («Mesa de hacienda · cierre mensual», el mismo que usa la página), en la entrega y en la corrección.

## [1.264.5] — 2026-11-20

### Corregido
- MCP, tools de listado: sin key se devolvían hasta 50 filas aunque la tool tuviera un tope menor, así que el anónimo recibía más que quien tiene key (find_meat_plant 50 contra 30, find_livestock_broker 50 contra 25, broker_activity_ranking 50 contra 45). Ahora `techoListado()` aplica el tope de la tool en los dos casos. Hallazgo de d4.

## [1.264.4] — 2026-11-20

### Cambiado
- **MCP: tercera pasada de descripciones para Glama (TDQS).** Las 7 tools con nota más baja entre las 17 que no tocaron las dos pasadas anteriores (fuente: subpáginas `/tools/<nombre>` de Glama, nota del 13-11-2026): price_seasonality, herd_liquidation_index, livestock_movement_rules, subscribe_broker_pro, create_price_alert, find_meat_plant y renspa_lookup. Cada una dice qué devuelve, a qué tool vecina derivar y, en el `inputSchema`, la semántica de cada parámetro (sin listas `Params:`/`Args:` en la descripción). create_price_alert documenta lo que hace el código: dispara una sola vez y se cierra, se evalúa una vez por día, no deduplica, el webhook es un intento sin reintento, y sin key tiene 3 activas y 10 creaciones por día. subscribe_broker_pro deja la lista de beneficios para la respuesta. find_meat_plant ya no dice "1.102" ni "máx 30" (son 1.123 plantas y el techo depende de la credencial). La server card vuelve a ser espejo exacto del route (create_price_alert decía "Única tool de escritura"). `/mcp`: renspa_lookup decodifica establecimiento y productor, no "titular". Sin cambios de schema (salvo textos `description`), nombre, alias ni respuesta.
- **MCP: notas de disponibilidad sin tono de venta (decisión #3, opción B).** Cuatro líneas que quedaban con oferta pasan a decir qué hay y dónde, sin pregunta ni pitch: el cierre de `instructions` (y su espejo en `llms.txt`) ya no dice "Key Enterprise para alertas ilimitadas, históricos bulk y soporte" sino qué cambia con la key; la nota RECORTADO de price_dispersion_history; el `serie_completa` y la nota de recorte de inmag_history (`notaDeRecorte()`, que además decía "pagá esta misma consulta" cuando la consulta es gratis), y el cierre de create_price_alert sin key ("¿Más alertas + históricos bulk + soporte?"). Se mantiene la información de cómo obtener la serie completa (key Enterprise o x402, con URL). Las ramas de recorte de las dos series no se alcanzan desde el de-gateo del 03-10-2026; el texto queda corregido por si vuelven.

## [1.264.3] — 2026-11-20

### Cambiado
- **MCP: segunda pasada de descripciones para Glama (TDQS).** value_farmland_rent, inmag_history, price_dispersion_history y value_cattle_lot: sin el "GRATIS y sin cupo" (sigue en `instructions`), sin lista de parámetros que repite el schema y con el `[EN]` reducido a una frase. Derivación cruzada en los pares que Glama marca: calculate_farmland_rent ↔ value_farmland_rent (canon pactado con precio propio o por mes, contra escenarios sin canon o monto en USD), price_dispersion_history → consignatarias_band (una semana con la cita), y market_match ↔ cattle_buying_request (contrapartes abiertas en la mesa, contra remates programados con aviso). El `[EN]` de calculate_farmland_rent ya no dice USD: la tool devuelve sólo ARS. Sin cambios de schema, nombre, alias ni respuesta. Espejo en `server-card.json`.

## [1.264.2] — 2026-11-20

> Versión placeholder: el número final lo fija quien integre la rama.

### Corregido
- **Corrientes: la producción provincial pasa de 62 a 34 kg de carne/ha/año.** El 62 era el modelo de INTA EEA Mercedes para campos de **loma** con tecnología básica (Calvi y col. 2016b, citado en Calvi y col., CIEA 2019), no lo que produce la provincia: el mismo trabajo da 35 para campos bajos y 56 ponderado. El 34 es el promedio provincial medido 2017–2021 (García Olano y Schutt, *Revista Veterinaria* UNNE 34(2), oct-2023, Tabla 1, sobre superficie ganadera), la misma publicación que da el canon y los 55 de Curuzú Cuatiá. Se recalculan `usd_por_kg` (30,6 → 55,9) y `anos_repago` (10,5 → 19,1). El valor de la hectárea, el canon y la renta no cambian: en Corrientes manda el canon relevado.
- **`farmland_yield` dice de dónde sale el canon relevado.** En Centro-sur (Cuchillas) la línea decía «36 kg novillo/ha/año» como si fuera relevado en la zona; ahora agrega la fuente, que aclara que es el rango PROVINCIAL. Nuevo campo `canonFuente` en `rentaCampo`.
- **Recursos MCP `tierra/{provincia}` y `catalogo/provincias`:** `kg_novillo_ha_anio` traía la producción de carne (62 en Corrientes) al lado del canon mensual (3 kg); ahora es el canon anual, como en `/valor-tierra.json`. La producción va en `produccion_kg_carne_ha_anio` y los años en `anos_repago_sobre_produccion`.
- Felipe Yofre y Mariano I. Loza verificados en el departamento Mercedes (INDEC 18105010 y 18105020, georef de datos.gob.ar).

## [1.264.1] — 2026-11-20

> Versión placeholder: el número final lo fija quien integre la rama.

### Corregido
- **`value_farmland` y `farmland_yield` distinguen el centro-sur de Corrientes.** «Mercedes», «Curuzú Cuatiá», «Perugorría», «Sauce», «Felipe Yofre» y «Mariano I. Loza» devolvían el promedio provincial (US$1.900/ha, rango 1.300–3.600). Ahora caen en la zona nueva **Centro-sur (Cuchillas)**: US$1.400/ha, rango US$1.200–1.600 para cría, de la Compañía Argentina de Tierras (Zona 1 Corrientes, actualizada en mayo de 2026). Con aptitud agrícola o arrocera la misma fuente da US$1.600–2.000 y queda dicho en la fuente de la fila.
- El canon de la zona es el **provincial** (UNNE 2023, 24–48 kg/ha/año) y la fila lo aclara: no hay canon relevado por zona. La producción de 55 kg/ha/año es la del departamento Curuzú Cuatiá 2017–2021 (misma publicación).
- El resto de Corrientes (malezales, noroeste arrocero, costa del Uruguay, forestal) sigue en el valor provincial: no hay fuente fechada por zona. Tabla `ZONA_POR_PARTIDO` con Corrientes y 14 tests (`src/lib/valuacion-campos.test.ts`).
- Base de tierra: de 52 a **53 zonas** (descripción de `value_farmland`, `instructions`, server card, `/mcp`, `llms.txt`, nav, guías, `/mercado/arrendamiento`, README).

## [1.264.0] — 2026-11-20

- **feat(datos): ternero observado de MAGyP (mensual) en lugar de INMAG × 1,10; helper único de rótulo**

- **feat(ternero): ninguna superficie afirma a mano qué es el precio del ternero**
  Las ~20 páginas que decían «estimado / INMAG × 1,10 / no es un precio observado»
  ahora toman el rótulo de src/lib/ternero.ts y son correctas en los dos casos:
  observado mensual de MAGyP (fuente y mes, «último dato», sin «hoy» ni atribución
  al MAG/INMAG) o estimación sobre el INMAG. Se elimina TERNERO_ESTIMADO_NOTA;
  precios.json arma estimado/observado/fuente/mes/metodo desde terneroDato();
  Dataset del ternero observado cita FUENTE_MAGYP. Helpers nuevos: terneroCuando,
  terneroValorFrase. De paso, la FAQ de /que-es-el-rosgan era un string con comillas
  simples y mostraba «$${fmt(ternero)}» literal: pasa a template.

- **fix(ternero): con el dato mensual de MAGyP, el panel compara contra el mes previo, no la semana**

- **docs: CLAUDE.md — el ternero es observación mensual de MAGyP, rótulo desde src/lib/ternero.ts**

## [1.263.3] — 2026-11-20

### Corregido
- MCP `livestock_prices`: las categorías que no son observadas (hoy terneros, que el MAG no opera y sale del INMAG × ratio) dicen «ESTIMADO desde el INMAG, no observado» en el texto y `observado: false` en lo estructurado. Se apoya en el `source` de cada categoría de `market-prices.json`, con `estimado` y `metodo` (INMAG × ratio) en lo estructurado y la descripción corregida (incorpora el parche de d4, 058f1dec). También le llega a la integración anónima (Misiones, el 81% de quienes reciben este número): solo cambia su línea de terneros, que suma «· ESTIMADO: INMAG × 1,10 (…)», y sigue sin structuredContent. Decisión de José, 20-11. Un precio que el scraper marca `observado: true` desde otra fuente (el ternero mensual de MAGyP) sale observado, con su fuente y fecha.

## [1.263.2] — 2026-11-20

### Cambiado
- **MCP: descripciones de las 5 tools con peor nota en Glama (TDQS).** value_farmland, consignatarias_band, farmland_yield, international_price_gap y fmd_vaccination_calendar: sin lista de parámetros que repite el schema, sin el bloque `[EN]` que traducía el castellano (queda una frase corta), sin tono de venta, y con una línea "para X usá Y" hacia la tool vecina. consignatarias_band documenta que `fecha` es un corte (último dato hasta ese día, contra 7 días antes), tal como lo hace `bandaSemanal()`. Sin cambios de schema, nombre ni respuesta. Espejo en `server-card.json`.

## [1.263.1] — 2026-11-20

### Corregido
- **El Corredor v2: un solo dólar de cierre.** La página de la tierra tomaba el último dólar de la serie (posterior al cierre: USD 2,69 en la edición de octubre) mientras la portada y la brecha internacional usaban el del cierre del mes (USD 2,56). Ahora las tres usan el cierre.
- **El Corredor v2: título del precio real.** Cuando el último mes con IPC es la base, el título nombraba el mismo mes dos veces ("en pesos de septiembre… en septiembre"). Ahora lo dice una vez y aclara que la variación es descontada la inflación.
- **Mail de El Corredor: describe el informe v2.** El mail de envío seguía describiendo el v1 ("12 páginas… 18 buckets del MAG… tesis del mes próximo") y firmaba consignatarias.com. Ahora describe lo que trae el v2, sin cantidad fija de páginas, y firma consignatarias.com.ar.
- **El Corredor: el PDF y las piezas ya no se pierden por el código de salida de Chrome.** Con el perfil de la máquina Chrome escribe el PDF y sale con 2 ("Teardown watchdog expired"); el render lo contaba como falla, lo callaba y la publicación cortaba con "¿chromium?" (dos veces el 12 y el 13/11). Ahora corre con un perfil propio y descartable, decide por el archivo y no por el código, y si no sale nada imprime el motivo. `informe.chrome()` lo usan el PDF y las piezas.
- **El Corredor: un rechazo de Resend ya no cuenta como envío.** `sendElCorredorDelivery` y `sendElCorredorCorreccion` usaban `resend.emails.send` sin mirar `{ error }` (el SDK no lanza). Un mail rechazado, por ejemplo por el tope de 100 por día, quedaba registrado en `el_corredor_envios` como enviado, y la continuación del día 2 nunca se lo reintentaba. Ahora pasan por `enviarOFallar`. Tiene test propio (`email-el-corredor.test.ts`). Importa el 01/12/2026, que cae martes: ese día también sale la segunda tanda del newsletter semanal (40–72 mails los martes medidos) y juntos superan el tope.
- **El Corredor v2: una sola fecha de corte para la Banda.** Las tablas y la portada leían `vr-bandas.json` (corte al 10/11 en el ensayo de noviembre) y los paneles, los precios relativos y el "vs 4 semanas" leían `vr_bandas_history` hasta su último día (13/11). En la misma página salía novillo $4.200 y 28,6% en un lado y $4.300 y 30,0% en el otro, y la vaca en 0,69 y 0,67 del novillo. Ahora la historia se recorta al corte del JSON (`datos_v2.hasta_corte`) y el "vs 4 semanas" cuenta 28 días desde ese corte. Tiene tests propios (`test_banda_corte.py`).
- **El Corredor v2: el aviso de ruedas nombra las que no tienen lotes** (en el ensayo de noviembre, 05/11 y 12/11), y la Banda de cada panel lleva siempre un decimal ("30,0%", no "30%").

## [1.263.0] — 2026-11-20

### Agregado
- **Remates: pin de mapa, logo de la firma y hora faltante.** `src/lib/data/remates-enriq.json` (112 lugares con pin: 41 en el predio, 71 en el centro de la localidad; 58 firmas con logo verificado; 12 horas con fuente) se cruza al leer (`src/lib/remates-enriq.ts`) y nunca pisa una hora existente. `/remates` muestra el logo y el botón «Cómo llegar» / «Ver zona en el mapa». MCP `upcoming_auctions` suma `pin`, `logo_url` y `web_firma` al structuredContent, sobre el filtro `scheduled`/`live` y la fecha argentina de 1.260.0; descripciones sincronizadas en `route.ts`, `/mcp`, `llms.txt` y `llms-full.txt`.

## [1.262.2] — 2026-11-20

> Se apila después de #135 y #137; la versión se rebasea al mergear.

### Corregido
- **La firma que pedía un teléfono recibía su pregunta trasladada al lead.** El 18-11 una consignataria contestó una oferta "Comprador buscando" pidiendo "un número de teléfono de contacto". El modelo la leyó `pregunta` y el motor se la mandó al comprador con `traslado_productor`. El contacto se entrega solo después de un ACEPTO escrito, así que ahora:
  - `pidePasarContacto` (reglas.ts) reconoce el pedido de teléfono, WhatsApp, mail, "pasame el contacto" o "con quién hablo", sin tildes; "número de cabezas/tropa/RENSPA" no cuenta;
  - si la contraparte pide el contacto antes del ACEPTO (`pregunta` u `otro`, sin nada que escalar), el agente le contesta a ella en el mismo hilo con `respuestaPideContacto` (plantilla `respuesta_contacto`): "Para pasarles el contacto directo del comprador/vendedor, respondan ACEPTO a este correo (servicio de contacto: …). Apenas llegue, se lo enviamos." La condición sale de `cobroCorto`, así que el modo tarifa también se dice en un solo lugar. Al lead no le llega nada, la oferta sigue en `enviada` y la cadencia sigue igual;
  - la respuesta no es un contacto nuevo (no crea oferta) y pasa el tope de 24 h por la regla de respuesta directa de `tope.ts`, igual que cualquier respuesta a quien acaba de escribir. Si además pregunta algo de la hacienda, o la respuesta no sale, lo ve José;
  - la comisión, un tema legal o `escalar` del modelo siguen escalando como antes.
- **"Hola Oferta,".** `OfertaLote.tsx` carga "Oferta por lote" como nombre porque la API lo exige. `nombrePila` ahora descarta los rótulos (Oferta, Consulta, Comprador, Lead…), y la presentación tampoco los muestra como nombre del productor.
- **"Un interesado en tu hacienda" a un comprador.** `traslado` recibe el `lado` del caso y el `tipo` de la contraparte: al comprador le dice "Una consignataria que puede cubrir tu pedido pregunta:"; al vendedor, "Una consignataria interesada en tu hacienda pregunta:". La vuelta a la contraparte dice "comprador" cuando corresponde.
- **El recordatorio genérico después de una respuesta.** `tocaRecordatorio` solo miraba los días y los recordatorios enviados. Ahora cualquier respuesta de la contraparte marca `respondida_at` en la oferta y `tocaRecordatorioOferta` no le manda "les reenvío la consulta" a quien ya contestó.
- Tests nuevos en `pregunta-contacto.test.ts` (37), con el motor de punta a punta sobre una base en memoria.

## [1.262.1] — 2026-11-20

### Corregido
- **El agente no respetaba la baja que leía el modelo.** El 06-11 una consignataria contestó "Por favor NO isistir" en el caso #50. El modelo lo clasificó `baja`, pero el motor solo daba de baja si coincidía la regla fija `pareceBaja`, que pedía que el texto ARRANCARA con "baja" o "no me escriban", y la frase quedó afuera. El mail nunca entró en `agente_bajas`. Ahora:
  - una respuesta clasificada `baja` por el modelo hace lo mismo que la regla: entra en `agente_bajas`, se confirma la baja, la oferta queda en rechazo y se anota en la bitácora;
  - `pareceBaja` acepta la cortesía adelante ("por favor", "les pido") y reconoce "no insistir/isistir" y "no nos vuelvan a contactar/escribir/molestar", sin tildes;
  - una firma que pide la baja sin oferta identificada se da de baja ella, pero ya no le retira el caso al productor. Solo el productor retira su caso.
- Tests nuevos en `agente.test.ts` (5 frases).

## [1.262.0] — 2026-11-20

### Agregado
- **MCP: `live_auctions` — qué remate está en vivo AHORA** (alias `remates_en_vivo`, param opcional `provincia`). Usa la misma pared que `/remates/en-vivo` (`construirPared`: YouTube y nuestro capturador) y la cruza con el calendario del día en hora argentina. La respuesta separa `al_aire` (transmisión confirmada, con link), `en_horario` (el calendario lo pone entre su inicio y 3 h después, sin transmisión que lo confirme), `mas_tarde` y `sin_hora`. Si YouTube no contesta en 8 s, responde con el calendario solo. Lógica pura en `src/lib/mcp/remates-ahora.ts` (7 tests); outputSchema propio; cita a `/remates/en-vivo`. Dada de alta en las superficies: `/mcp`, `llms.txt`, `llms-full.txt`, server card e `instructions`.

### Corregido
- **`upcoming_auctions` no mostraba los remates del día.** Filtraba `status === 'scheduled'` y el scraper marca `live` a todos los de hoy: el 12-11-2026 quedaban afuera los 25 del día y la lista arrancaba mañana. Ahora entran `scheduled` y `live`, también en la región sugerida (`remates-region.ts`).
- **`upcoming_auctions` usaba la fecha UTC.** De 21 a 24 h (hora argentina) "hoy" ya era mañana y los remates del día desaparecían. Ahora usa la fecha argentina.
- **serverInfo MCP: 1.10.0** (tool nueva: cambia el contrato; route, server card y los tres `server.json`). Tools: 30.

## [1.261.4] — 2026-11-20

### Corregido
- **`vr.test.ts` deja de depender de qué provincia califica hoy para el ajuste por origen.** El test fijaba San Luis como «factor < 1»; el recálculo diario del 18/11 (`052964f7`) la sacó de `origen.VACA` (35 lotes el 14/11 → menos de 30 en 90 días) y la referencia cayó, correctamente, a la banda nacional ($2.900 = $2.900). La lógica no cambió: ahora el test verifica la regla sobre todas las filas de origen que califican (banda = nacional × factor, en la dirección del factor) y agrega un caso de regresión: una provincia sin fila cae a la nacional y lo declara. Versión placeholder: se renumera al mergear.

## [1.261.3] — 2026-11-20

### Corregido
- **Lotes del MAG: la corrida atrasada ya no encola el día siguiente.** Sin `date`, el encolado usa `fechaDeRueda()` (`src/lib/mag-lots-rueda.ts`): antes de las 12:00 de BA la rueda es la de AYER. GitHub atrasaba la corrida de 19:42 hasta 5h09; pasada la medianoche encolaba un día sin rueda y los 128 jobs quedaban `done` con 0 filas. Noviembre: 05, 11, 12, 17 y 18/11 sin lotes (22.394 de 53.975 cabezas del INMAG, 41,5%).
- **Jueves agendado** (`'42 22 * * 2,3,4,5'`): el MAG tiene rueda de jueves (13 desde jun-2025). El lunes (9) no se agenda: lo cubre el autocurado de la corrida del martes.

### Agregado
- **Autocurado acotado del encolado por defecto.** Revisa los últimos 7 días: si un día tiene INMAG con cabezas y sus lotes no llegan al 10% de esas cabezas, encola lo que falte y vuelve a `pending` SOLO los jobs de ese día que quedaron `done` con 0/null filas. La respuesta trae `autocurado.reencoladas`. `ventana=` (1-31; input `ventana` del workflow) alarga la revisión para ponerse al día. `date=` y `backfill_month` no cambian.
- **Nunca sábado ni domingo.** `fechaDeRueda()` corre al último día hábil (`ultimoDiaHabil`): una corrida que cae el fin de semana encola el viernes. Los feriados no se modelan: sin INMAG, el autocurado no los reintenta.
- **Alerta de frescura de la Banda** (`scripts/check-vr-bandas-freshness.mjs`, sin deps): si el último punto de `vr_bandas_history` tiene más de 2 días hábiles de atraso, falla con `::error::`. Corre al final de `compute-vr-bandas` y en `data-freshness-alert.yml` (22:00 ART). La serie estuvo congelada del 13 al 20/11 con todo en verde.

## [1.261.1] — 2026-11-19

### Agregado
- **Alerta de consumo MCP: vigila a la integración anónima de Misiones.** Cuenta sus llamadas por firma (4 alias, sin UA, fuera de IPs propias) en los últimos 7 días y avisa por mail si los dos últimos días hábiles quedan debajo de 76. Un aviso por par de días (`misiones_alerta` en el watermark).

### Corregido
- **Sin falsos positivos por tope de filas:** si la consulta de Misiones llega a 1000 filas, se reporta `error` en vez de contar de menos.
- **Ruido:** `stork-relay`, `SignalLabTester`, `RadialScout` y `agent-index` (directorios y auditores) ya no disparan el aviso de «consumo real»; dispararon los mails del 17 y 18/11.

## [1.259.4] — 2026-11-13

### Agregado
- **`/banda`: «pedíselo a tu asistente de IA».** Bloque con el JSON de conexión del servidor MCP y la tool `consignatarias_band`, con link a `/mcp#conectar`.
- **Bienvenida PRO: «usá tu asistente de IA con nuestros datos».** Tres prompts listos (valuar un lote, la banda de la semana, aftosa por provincia) y link para conectar Claude, ChatGPT o Cursor. No promete posicionamiento en el MCP: el plan PRO es del sitio (#132).

## [1.259.3] — 2026-11-13

### Corregido
- MCP: textos que un revisor del directorio de Claude podía leer como contenido patrocinado. La respuesta de `subscribe_broker_pro` aclara que los beneficios valen en el sitio web y el newsletter, no en las respuestas del servidor; el bullet de PRO en `instructions` ya no promete "perfil destacado"; la Banda deja de decir que "no existe en ninguna otra fuente" (route.ts y server-card). Sin cambios de comportamiento.

## [1.259.2] — 2026-11-13

### Corregido
- **La alerta de consumo MCP ya no está ciega.** `/api/cron/mcp-consumption-alert` buscaba `metadata.client` en los `tools/call`, pero el clientInfo solo viaja en `initialize` (0 de 13.550 `tools/call` lo traían en 60 días): el `real_found: 0` diario no probaba nada. Ahora el cliente se resuelve por el `initialize` de su mismo `origen`, con el user-agent como respaldo (`src/lib/mcp-alert-cliente.ts`). Si la consulta de `initialize` falla, devuelve 500 sin avanzar el watermark.
- **Fuera de la alerta:** probes, el proyecto propio trazabilidad-simple, las sesiones Claude de José (claude-code, Claude-User, claude-ai, Anthropic/ClaudeAI), las pruebas propias (verif-39, smoke-39), cinco escáneres nuevos (Agoranome-seller-tools, polly-catalog-verify, dollardollardollar-signals, mcp-index, mcp-discovery-measurement) y el uso del MCP como proxy de un LLM (args con `model` o `messages`, visto el 06-11). 9 tests.
- **El recurso MCP `consignatarias://remates/provincia/{provincia}` filtra por provincia exacta.** Comparaba con `includes`: «Buenos Aires» traía también los remates de la Ciudad Autónoma de Buenos Aires, y el test `resources.route.test.ts` quedó rojo con la carga de remates del 13-11. No toca la tool `list_remates`.

## [1.259.1] — 2026-11-08

### Corregido
- **El Corredor llega a todos, no a los primeros 80.** El envío del día 1 se topea por día (`capForFreePlan`) y lo que pasaba del tope no salía nunca: **17 de 97** en septiembre y **34 de 114** en octubre (`cron_runs`). Ahora cada envío queda en `el_corredor_envios` (edición, tipo, correo) y `/api/el-corredor/blast` manda solo a quien no tiene fila. `el-corredor-continuar.yml` (días 2 a 7, 15:00 ART) lo llama con `mode: "continuar"` hasta terminar; si el día 1 no mandó nada, `continuar` no abre la edición. Re-disparar el envío del día 1 ya no duplica, y un rechazo de Resend queda pendiente para el día siguiente.
- **Pedir El Corredor no le quita a nadie su mail.** `/api/el-corredor/subscribe` hacía upsert con `source='el-corredor'`: quien estaba por el cierre mensual, la faena o el canon de arrendamiento dejaba de recibirlo. Ahora el source se conserva y el pedido se marca en `newsletter_subscribers.el_corredor`; el envío y la invitación (`/api/el-corredor/invitar`) lo leen. La audiencia (`EL_CORREDOR_AUDIENCE`) pasa a `src/lib/newsletter-segments.ts`.
- Migración `20261106_el_corredor_envios.sql` (columna + tabla con RLS, sin acceso para anon/authenticated). Tests nuevos: `blast/route.test.ts` (6) y `subscribe/route.test.ts` (3).

## [1.259.0] — 2026-11-08

### Agregado
- **Una página por edición de El Corredor**, `/el-corredor/[edicion]` (p. ej. `/el-corredor/octubre-2026`), estática desde el manifest: los cinco hechos del mes en HTML, lo que la edición no pudo medir, tapa y PDF, compartir (WhatsApp primero) con la cita lista, alta a la próxima y navegación entre ediciones.
- **Piezas compartibles** leídas del manifest (`piezas: [{ tipo, ruta, titulo, texto? }]`, ver `src/lib/el-corredor-ediciones.ts`): en el celular se comparte la imagen con Web Share y, si no se puede, `wa.me`; sin piezas, la sección no aparece.
- `opengraph-image` por edición con el primer hecho; JSON-LD `Report` (helper `buildReport` en `schemas.ts`); archivo en `/el-corredor#archivo` y una URL por edición en el sitemap.
- Respaldo de hechos de septiembre y octubre en `src/lib/data/el-corredor-hechos.json`; si el manifest trae `hechos`, manda el manifest.
- Eventos GA4: `el_corredor_pdf`, `el_corredor_pieza_compartir`, `el_corredor_pieza_descarga`.

## [1.258.0] — 2026-11-08

### Agregado
- **El Corredor v2 es el formato mensual por defecto** (`scripts/monthly-report/`: `informe_v2.py`, `datos_v2.py`, `graficos_v2.py`, `plantilla_v2.html`, `piezas.py`); `--v1` arma el anterior. Reemplaza a los PR #126 y #128.
- **Fuentes públicas en la corrida mensual** (`fuentes_nuevas/`, tolerantes a fallo: si una no baja queda el cache con su fecha y la página se omite; flag `--sin-fuentes-nuevas`). Páginas nuevas, 17 en total:
  - **Precio real:** novillito e Índice Novillo deflactados por el IPC del INDEC, desde 2017-01.
  - **Exportación:** toneladas peso producto, USD FOB, USD/t con y sin la 0202.20 y destinos contra el año anterior.
  - **Faena y stock nacional:** % de hembras, categorías, peso de res y producción (MAGyP); stock al 31/12 desde 2012 (SENASA).
  - **Clima:** RONI (índice operativo del CPC desde el 01-02-2026) con el ONI, y lluvias contra la normal 1991–2020 en 16 estaciones.
- Semáforo con faena y peso de res; línea de ausencias con el feedlot; piezas nuevas (destinos, hembras nacional). La FAO no se publica (licencia).
- Sale la planilla "Tu lote, tu cuenta"; la metodología remite a `/valuar-hacienda`.
- `el-corredor-publish.yml` instala poppler y commitea `cache/externa-*.json`; no cambian ni el cron ni el disparador.

## [1.257.1] — 2026-11-08

### Seguridad
- **Tres alertas de Dependabot cerradas con `pnpm.overrides`** (todas transitivas):
  - `follow-redirects` 1.16.1 → 1.16.2 (alta, viene por `axios` de `@coinbase/cdp-sdk`): podía reenviar credenciales en un redirect.
  - `zod` 3.25.76 → 4.6.7 (alta, lo pedía `@coinbase/cdp-sdk` y `abitype`): agotamiento de memoria con colecciones grandes. No hay parche en la rama 3; se probó la firma JWT de `@coinbase/cdp-sdk/auth` (lo único que usa `src/lib/x402.ts`) con zod 4.
  - `minimatch` (moderada, DoS por patrones): `rimraf` 5 → 6.1.4 (trae `glob` 14 con `minimatch` 11) y la copia 10.x de `@typescript-eslint/typescript-estree` → 11.0.4. **No se forzó `minimatch` 11 sobre `glob` 10:** no da error pero deja de encontrar archivos.
- **`minimatch` 3.1.5 (la que pide ESLint 9 y sus plugins) → adaptador local `vendor/minimatch-v3-compat`.** ESLint, `@eslint/eslintrc`, `@eslint/config-array`, `eslint-plugin-import`, `-jsx-a11y` y `-react` piden `^3` y la usan como función por defecto (`require('minimatch')(…)`, `import minimatch from`), que la 11 no exporta; ni sus últimas versiones la actualizaron. El adaptador se llama `minimatch` 3.99.0 y devuelve la función `minimatch` de la 11, que ya trae colgados `Minimatch`, `filter`, `sep` y el resto (override `minimatch@<4` → `file:`). Lo único que esos paquetes llaman es `minimatch()` y `new Minimatch()`. Verificado: ESLint recorre los mismos 1069 archivos con 0 mensajes que antes, una violación de prueba sigue saltando y `pnpm audit` (con dev) queda sin vulnerabilidades. `vendor/**` va al `ignores` de ESLint.
- **Cuando se actualice ESLint**, si ya pide `minimatch` ≥ 11, borrar `vendor/minimatch-v3-compat` y su override.

## [1.257.0] — 2026-11-05

### Agregado
- **Tope diario por dirección para el agente** (`src/lib/agente/tope.ts`). Cada dirección recibe como máximo un correo proactivo cada 24 h, sumando hacienda, campos, recordatorios y confirmaciones. Quedan afuera el BAJA, las presentaciones tras un ACEPTO, la respuesta directa a quien acaba de escribir, los traslados y el aviso de comisión. `mandar` lo vuelve a controlar como red de seguridad: si un llamador no lo respetó, el correo queda para la próxima corrida y nunca sale de más. En la oferta de campo, la oferta que no sale se borra y la tanda no cuenta.
- **Candado por corrida** (`src/lib/agente/candado.ts`, migración `20261030_agente_candado.sql`). Dos corridas superpuestas del cron ya no pueden mandar el mismo correo dos veces: la corrida toma un candado con vencimiento (10 min, tope 15) y la segunda se saltea. Si la migración no está aplicada, el agente corre igual que antes.
- **Tablero `/admin/agente` con los casos de campo.** Muestra tipo, hectáreas, aptitud, zona, tanda N/3 y las ofertas enviadas, sin respuesta y con ACEPTO, sin suponer que todo es hacienda. La comisión aparece como estimación interna en USD, marcada «no pactado».

### Cambiado
- **Un ACEPTO con condiciones no presenta.** Si la firma acepta pero agrega porcentaje, comisión, exclusividad, montos o condiciones (`aceptacionConCondiciones`, `reglas.ts`), el agente no pasa el contacto: el caso va a José. El agente sigue sin pactar precio ni comisión.

## [1.256.3] — 2026-11-03

### Cambiado
- **`subscribe_broker_pro` aclara que PRO es un plan del sitio web.** La descripción decía "primera en el directorio y en el muro de la home", y el revisor del directorio de conectores de Claude podía leerla como contenido patrocinado dentro del MCP. Ahora dice que los beneficios valen en el sitio y en el newsletter, y que las respuestas del servidor MCP no cambian con el plan. Mismo texto en la server card. Test nuevo en `broker-neutral.route.test.ts`.

## [1.256.2] — 2026-11-02

### Corregido
- **El aviso a la integración anónima del MCP ahora le llega.** Desde v1.243.0 el aviso para que escriba a agro@memola.com.ar iba solo en `_meta`, y `soloTexto()` se lo sacaba antes de responder: en 11 días nunca lo recibió. Ahora el calendario de remates (`list_remates` / `upcoming_auctions`, la tool que consulta la integración de Misiones) suma una línea al final del texto. El resto de las tools le responde igual que antes.

## [1.256.1] — 2026-11-02

### Cambiado
- **MCP 1.9.2: la Banda se cita en `/banda`.** `consignatarias_band` y `price_dispersion_history` citaban `/vr` y `/mercado`; ahora la línea de cita y `structuredContent.fuente` apuntan a la página pública de la Banda (v1.255.0). La forma de la respuesta no cambia. Sincronizados route.ts, server-card, los tres manifiestos, `/mcp`, `llms.txt` y `llms-full.txt`; test nuevo en `mcp-doctrina`.

## [1.256.0] — 2026-11-02

### Agregado
- **Agente: las ventas de campo se ofrecen a consignatarias de la zona.** Decisión de José del 26-10: las consignatarias tienen la matrícula y saben cómo manejarse con el sitio, que es un portal que no intermedia y solo ofrece el contacto. Un caso de venta de campo con superficie, aptitud y zona pasa a `ofreciendo` y `ofrecerCampos` (`src/lib/agente/campos-agente.ts`) se lo ofrece a consignatarias de la misma provincia y después a las de provincias limítrofes. Son 3 por tanda, una tanda cada 4 días y hasta 3 tandas. Se mantienen las reglas de hacienda: solo días hábiles de 8 a 19, cupo de 20 contactos nuevos por día compartido con hacienda, nadie dos veces en 24 h, BAJA para siempre. Si se acaban las firmas, el caso pasa a José.
- **Plantillas `ofertaCampo` y `presentacionCampo`** (`mensajes-tipos.ts`). La oferta muestra superficie, aptitud, zona y una línea de detalle escrita por una persona. No lleva el nombre ni el contacto del dueño, ni un porcentaje, y tiene pie comercial con BAJA. El contacto del dueño sale solo cuando la firma responde ACEPTO por escrito: el motor manda la presentación a los dos y le avisa a José. Las demás respuestas de una firma le llegan a José sin frenar la oferta a las demás. Las presentaciones de campo no tienen seguimiento automático, porque el de hacienda habla de cabezas.
- **Resguardos de la oferta de campo, por la revisión previa al merge.** Un dueño sin mail o dado de baja no se ofrece (el caso pasa a `retirado`), y si ya había un ACEPTO no se presenta: va a José, para que la firma nunca reciba sus datos sola. El BAJA del propio dueño ahora se guarda en `agente_bajas`. Si la presentación no sale, el caso pasa a José con aviso en vez de quedar trabado. El ACEPTO cuenta solo si la oferta es de ese mismo caso, y el dueño no recibe su propio campo si figura como firma. Cuando las firmas que quedan solo esperan la regla de 24 h, la tanda se corre un día en vez de escalar. El aviso distingue "se agotaron las 3 tandas", "falta la provincia" y "no quedan consignatarias". Una tanda en la que no salió ningún mail no cuenta. Tests nuevos en `campos-ofrecer.test.ts`.

### Cambiado
- **`TIPOS.campo` ya no tiene bloqueo legal.** El 2,4% queda solo como referencia interna (ESTIMADO) para valuar el caso en el tablero: el mail no menciona comisión. Arrendamiento sigue bloqueado y sin oferta.

## [1.255.3] — 2026-11-02

### Cambiado
- `/.well-known/glama.json`: el maintainer de Glama pasa a ser agro@memola.com.ar, la casilla de soporte del MCP, en lugar de un mail personal.

## [1.255.2] — 2026-11-02

### Cambiado
- **La portada se ordena para el productor que llega por WhatsApp desde el celular.** Antes el hero era el pitch de PRO Consignataria (ARS 45.000) y la valuación estaba en la sexta sección. Ahora, en este orden: (1) hero con el Índice Novillo (INMAG) del último cierre, con su fecha y la variación contra la rueda anterior, y el botón "¿Cuánto vale mi hacienda?" que lleva a la herramienta de valuación de la misma página; (2) la Banda Consignatarias en corto —P10–P90 y mediana de novillo y las dos categorías con más cabezas— con "Ver la banda completa" → `/banda`; (3) "Compartir por WhatsApp" con el precio del día y la URL de la portada, sin nada del que comparte; (4) la valuación (widget + semáforo), los próximos remates en filas `RemateFila`, el directorio, El Corredor (edición del mes, desde el manifest) y el calendario sanitario; (5) recién abajo, el bloque PRO (`HeroPro`, ahora con h2), el alcance y los beneficios. El botón del header pasa de "PRO" a "Valuar".
- El hero nuevo es solo texto y números (sin imagen ni JS): es el LCP.
- La banda de la portada sale del JSON del VR (`getPuntosBandaPublicos()` en `lib/vr.ts` + `categoriasPrincipales()` en `lib/mercado/banda-consignatarias.ts`), con la misma cuenta que la tool MCP `consignatarias_band`. La portada sigue sin consultar la base. Si no hay banda publicable, el bloque no se muestra.

### Eliminado
- `/preofertas` (piloto cerrado, noindex) sale de la grilla "Todo lo que hay adentro".

## [1.255.1] — 2026-11-02

### Cambiado
- **Una pregunta, una página.** Siete rutas que competían con otra por la misma búsqueda, cada una con su canonical, ahora son 301 (`vercel.json`, `statusCode: 301`) hacia la sobreviviente de su familia, elegida por impresiones en Search Console (`reports/gsc/2026-W29…W43`):
  - `/el-novillo-en-dolares` y `/mercado/inmag-dolares` → `/mercado/novillo-historico`. Se suman el INMAG en dólares blue de los últimos 12 meses (`#inmag-dolares`), los días que movieron la serie con el valor del novillo calculado del INMAG de ese día (`#dias`) y la alerta por mail (`#alerta`). Un solo Dataset.
  - `/relacion-maiz-novillo` → `/mercado/spread`, con "Cómo se lee" y tres preguntas más.
  - `/reporte-semanal` → `/informes/parte-semanal`: el reporte gratuito en PDF pasa a ser una sección de la misma página (`#reporte-gratis`).
  - `/vender-hacienda-guia` → `/como-vender-hacienda`: de qué se compone el precio que cobrás, el boleto de marca, cinco términos y dos preguntas. La comparativa de canales (`/vender-en-remate-vs-venta-directa-vs-consignacion`) responde otra pregunta y queda.
  - `/sanidad` → `/calendario-sanitario-bovino`: el régimen SENASA citado (calendario 2026, planes, vacunador 2027, movimientos, trámites) entra como secciones con las mismas anclas. El plan por época se alinea con la Res. 711/2025.
  - `/upgrade` → `/planes`: era una página que solo redirigía con un 307; sale también del `Disallow` de `robots.txt` para que Google lea el 301.
- Enlaces internos, sitemap e índice de guías apuntan a la sobreviviente. Quedan dos enlaces viejos en el cuerpo de la portada, que reordena otro PR: caen en un solo 301.
- **Menú:** "Banda Consignatarias" (`/banda`) como segunda entrada de Precios y **El Corredor** como enlace directo de nivel superior (un grupo sin items en `lib/nav.ts` se pinta como link en el escritorio, la portada y el teléfono). "INMAG en USD" y "Novillo 20 años" pasan a ser una entrada: "Novillo en dólares".
- **Un solo footer** (`src/components/SiteFooter.tsx`) para el terminal y la portada, con las guías agrupadas por tema (Vender, Campos, Sanidad, Glosario) y sin Preofertas, Upgrade ni Manifiesto. El logo usa tokens y ya no desaparece en el tema claro.

### Agregado
- `src/lib/arquitectura-fusiones.test.ts`: cada ruta fusionada es 301, no tiene `page.tsx`, no encadena, no está en el sitemap y nada en `src` la enlaza; el menú y el footer no apuntan a rutas sacadas y cada enlace interno del footer tiene su página.

### Eliminado
- `src/components/NovilloEnDolares.tsx` (la máquina scrollable de `/el-novillo-en-dolares`).

## [1.255.0] — 2026-11-02

### Agregado
- **`/banda`: la Banda Consignatarias tiene página propia.** El número propio del sitio vivía sólo en la tool MCP `consignatarias_band`, en llms.txt y en /mcp: lo leía un agente y no lo podía enlazar un periodista. La página muestra, arriba, qué mide en dos líneas y la fecha del dato; después las barras P10–P90 por categoría con la mediana marcada, en una escala común de $/kg (`role="img"` con el dato dicho en palabras) y la tabla real debajo (P10, mediana, P90, amplitud, cambio semanal, lotes); la serie de la amplitud por categoría desde que arranca; la cita para copiar y el botón de WhatsApp (`Compartir`, el mismo de las otras páginas: texto de la cita + URL, sin datos personales).
- **No calcula nada nuevo.** `src/lib/mercado/banda-datos.ts` lee la misma serie que el MCP (`vr_bandas_history`, VR v1.0, vía `leerSerieVr`) y la pasa por la misma `bandaSemanal()`: la cita de la página es la que recibe un agente. Con esas filas sale también la serie de amplitud (lo que devuelve `price_dispersion_history`). ISR de una hora. Si la base no responde, cae a `vr-bandas.json` y la cita sale **sin récord**: con los 12 puntos de la tendencia corta, decir "el valor más alto de la serie" sería falsa precisión.
- Se publica una categoría sólo con 30 lotes o más (`MIN_LOTES_BANDA_COMPLETA`, la regla que ya usan /vr y `compute-vr-bandas.mjs`). Helpers puros con tests en `src/lib/mercado/banda-pagina.ts`; `etiquetaCategoria()` exportada de `vr.ts`.
- **Tarjeta OG** (`/banda/opengraph-image`, 1200×630) con las barras de la banda: es la pieza que viaja por WhatsApp. JSON-LD `Dataset` con licencia propia, canonical y entrada en el sitemap.

## [1.254.15] — 2026-10-30

### Cambiado
- **El MCP ya no pone primero a las firmas PRO ni las marca.** `find_livestock_broker` devuelve el directorio en el orden de la base, sin `★ PRO` ni `pro: true`, y no consulta quién pagó. Así se puede contestar con verdad que el servidor no devuelve contenido patrocinado (lo pregunta el directorio de conectores de Claude). Los listados del sitio siguen ordenando a las PRO primero.
- **PRO ya no promete lugar en los agentes de IA.** Fuera "primera en el directorio que consultan las IAs" de `subscribe_broker_pro`, la server card, el endpoint x402 de PRO, /planes, /para-empresas, /para-consignatarias, la landing, la lista de beneficios del panel y la propuesta (web y PDF). Lo que sí queda es medir las visitas que llegan desde asistentes de IA.
- MCP 1.9.1 (`route.ts`, los tres `server.json` y la server card).

## [1.254.14] — 2026-10-30

### Seguridad
- **`visitor_stats()` deja de ser pública**: la función SQL que alimenta el panel VISITANTES de `/admin/ops` es `SECURITY DEFINER` y se podía ejecutar con la clave anon por `/rest/v1/rpc/visitor_stats` (advisor de Supabase, lints 0028/0029), exponiendo totales, fuentes y los últimos 12 visitantes. Migración `20261030_visitor_stats_revocar_anon.sql`: revoca `EXECUTE` a `PUBLIC`, `anon` y `authenticated`; queda sólo `service_role`, que es lo único que la usa (`createAdminClient()` en `/admin/ops`). Pendiente de aplicar en producción con el OK del dueño; el rollback está en la misma migración.

## [1.254.13] — 2026-10-30

### Corregido
- **Webhook de Rebill: el rechazo ahora dice si la clave cargada es la equivocada.** Los webhooks llegaban con `x-rebill-signature` (hex, 64) y se rechazaban con `firma_invalida`. Según la documentación oficial de Rebill, la firma es HMAC-SHA256 del cuerpo crudo en hex, sin timestamp ni prefijo, con el *signing secret* `whsec_` + 64 hex como clave — exactamente uno de los esquemas que ya probábamos. El valor guardado en `REBILL_WEBHOOK_SECRET` tiene 35 caracteres y prefijo `we_`, que es la forma del **ID del webhook**, no de su secret. La causa es de configuración, no de código.
- El diagnóstico de `ops_events` suma `secret_forma` (`whsec` / `id_de_webhook` / `otra`) y `secret_largo`. Nunca el valor. Se corrige también el comentario del handler, que atribuía el prefijo `we_` a un esquema estilo Stripe.

## [1.254.12] — 2026-10-30

### Corregido
- **Salud de email ya no muestra cero como si fuera un dato.** `email_events` está vacía porque el webhook de Resend nunca se registró en Resend (la única llamada en `ops_events`, el 01-10, se rechazó con `secret_sin_configurar`). Con cero eventos, el card ahora lo dice, muestra el diagnóstico a partir del último intento en `ops_events` y los pasos: crear el webhook en Resend apuntando a `https://www.consignatarias.com.ar/api/webhooks/resend` y cargar `RESEND_WEBHOOK_SECRET` en Vercel. Sin tasas en 0%.
- **Los badges de Outreach ya no dicen "s/d".** El estado de cada motor se leía de `.github/workflows/` con `fs`, y esa carpeta no viajaba al Lambda de Vercel: en producción el badge decía "s/d" siempre. `next.config.js` la incluye para `/admin/dashboard`; si igual falta, el badge muestra el último envío real de ese motor, y si tampoco hay, "sin dato" con el motivo.

### Eliminado
- Cuatro cards del admin que nadie importaba: `SystemHealthCard`, `GodCommandsCard`, `ConversionRevenueCard` y `ModerationQueueCard`.

## [1.254.11] — 2026-10-30

### Corregido
- **La presentación del agente dice quién es quién.** El correo que sale cuando la contraparte responde ACEPTO rotulaba a la otra parte "un productor de Rosario" al lado de su email, y se leía como si hubiera dos productores. Ahora cada renglón de contacto lleva el rol según el lado del caso (vende / compra) y qué es esa parte según el tipo de la oferta (productor, frigorífico, consignataria), con su nombre si lo tenemos. Cuando la contraparte es otro lead, el agente lee su nombre y teléfono en vez de usar el rótulo interno.

## [1.254.10] — 2026-10-30

### Corregido
- **El agente ya no le escribe a dominios que no reciben correo.** Antes de mandar, `mandar()` consulta el MX de cada destinatario (`src/lib/agente/dominios.ts`, una consulta por dominio por corrida) y saltea los dominios inexistentes o sin MX. El salteo queda anotado en las notas de la corrida. Pasaba con @arnet.com.ar: la consulta del kosher a Logros (20-10) y C-49-47 (26-10) quedaron en "entrega demorada" y nunca llegaron. Un error o timeout del DNS no frena el envío.
- Directorio: se quitó el mail de Swift Argentina en `consignatarias.json`, que apuntaba a `swiftargentinasa-ar.com`, un dominio estacionado y sin MX.
- `src/lib/email.ts`: el comentario decía que hola@ no tenía buzón; lo tiene desde el 18-10 y reenvía a agro@.

## [1.254.9] — 2026-10-29

### Corregido
- **El agente ya no queda parado entre corridas, ahora sí.** La 1.254.8 suponía que el cron de GitHub larga cada 2 h y que su corrida quedaba en espera detrás de la viva. En la práctica larga cada 6-7 h: el 29-10 la corrida de las 06:05 terminó a las 11:37 y la siguiente arrancó a las 13:25. Ahora el primer paso de cada corrida hace un `workflow_dispatch` de `agente.yml`, que queda en espera y arranca apenas termina la viva. El cron queda de respaldo.
- Freno contra un lazo rápido: si una corrida dura menos de 20 minutos (falló antes de trabajar), el último paso cancela la que quedó en espera y el agente vuelve a depender del cron.

### Cambiado
- Para frenar el agente hay que deshabilitar el workflow (`gh workflow disable agente.yml`): cancelar la corrida viva no alcanza.

## [1.254.8] — 2026-10-28

### Corregido
- **El agente ya no queda parado entre corridas.** `agente.yml` pasa a `cancel-in-progress: false`: la corrida que larga el cron queda en espera y arranca apenas termina la viva, en vez de cancelarla. Antes, cuando la viva terminaba sola, el agente quedaba quieto hasta que GitHub largaba el cron tarde: hasta 2 h 26 min el 28-10, y de 113 a 141 vueltas por día contra las 144 previstas.

### Cambiado
- **Ritmo del agente: cada 30 minutos en vez de cada 10** (10 vueltas por corrida, ~5 h). Los horarios de envío no cambian: los decide el código.
- Un `workflow_dispatch` de `agente.yml` ahora queda en espera detrás de la corrida viva. Para probar en seco se usa `POST /api/cron/agente?dryRun=1`.

## [1.254.7] — 2026-10-26

### Corregido
- **`/campos/valor-hectarea` daba 404.** El mail de tasación del agente (`mensajes-tipos.ts`) manda a esa dirección como "referencia de valor por zona", pero solo existen las páginas por provincia y zona. Ya les llegó a dueños de campo que respondieron. Ahora redirige (302) a `/campos`, que lista el valor por hectárea provincia por provincia. Es temporal para que una futura página índice lo reemplace. Hallazgo del smoke post v1.254.6 (sesión 39).

## [1.254.6] — 2026-10-26

### Seguridad
- **Next.js 15.5.27 → 15.5.28.** Cierra dos avisos de Dependabot de runtime: GHSA-2464-fhr4-w9xw (crítico: ejecución remota en la optimización de imágenes con SVG, por la versión de `sharp`, que ahora es 0.35.5) y GHSA-p3m5-59mp-jv5r (alto: denegación de servicio con Server Actions en el App Router). En Vercel la optimización de imágenes la hace la plataforma, así que la exposición real era baja, pero el parche es de la misma rama 15.5.
- **zod ^4.3.6 → ^4.6.7** (GHSA-mrhx-c7xc-m3w5, alto: memoria agotada al validar colecciones muy grandes). Queda una copia de zod 3.25.76 que trae `@coinbase/cdp-sdk` (x402): no tiene parche en la rama 3 y forzarla a la 4 rompe ese SDK, así que esa alerta sigue abierta hasta que Coinbase actualice.

## [1.254.5] — 2026-10-26

### Corregido
- **Agente: un caso cuyo email está dado de baja se retira.** Si el email del lead estaba en `agente_bajas` (por ejemplo, porque respondió BAJA como contraparte de otro caso), `mandar()` no lo dejaba salir, como corresponde, pero el caso quedaba vencido sin cambiar de estado y se reevaluaba cada 10 minutos para siempre, ocupando lugar en el cupo de 30 vencidos por corrida. Ahora pasa a `retirado` con motivo "el email está dado de baja". En producción había uno solo (caso 27). Hallazgo de la sesión 39.

## [1.254.4] — 2026-10-23

### Corregido
- **MCP: los dos tools de arrendamiento dan el mismo canon.** `calculate_farmland_rent` usaba el índice oficial del día y `value_farmland_rent` el promedio del período vigente, con una diferencia de ~6% para el mismo canon. Ahora los dos usan el promedio del período, igual que `/mercado/arrendamiento`.
- **MCP: `price_seasonality` sin `mes` contesta por el mes corriente.** Por defecto mide el último mes con índice, unos 6 meses atrás porque la media móvil centrada necesita medio año por delante. Ahora suma una línea con la norma estacional del mes en curso y explica el rezago. Las instrucciones del server dicen lo mismo.

## [1.254.3] — 2026-10-23

### Corregido
- **"Leads sin trabajar" cuenta solo lo que espera a una persona.** El agente descarta y trabaja sin tocar `producer_leads.status`, así que el contador (badge del menú y bandeja de /admin) mostraba 30 cuando eran 5: 12 descartados, 9 pidiendo datos y 4 ofreciendo los lleva el agente solo. Ahora cuenta los que no tienen caso o están `escalado` (`idsLeadsSinTrabajar` en `src/lib/admin/pendientes.ts`), y la lista de la portada usa el mismo criterio.
- **"Potencial de fee" de /admin/leads** excluye los leads que el agente descartó, durmió, retiró o cerró, igual que `PorTipo` en /admin/agente. Sumaba ~$6,5M de más.
- **Cobros de Rebill:** la línea de /admin/dashboard decía "no hubo cobros, altas ni bajas" porque solo miraba `processed_webhook_events`. En octubre Rebill mandó webhooks que rechazamos por `firma_invalida` (5) y una compra entró solo por la reconciliación. Ahora muestra los webhooks rechazados de los últimos 30 días.
- **Latencia de /admin/ops = la de la API paga.** Mezclaba todo `ops_events`: el 99% eran `mcp_call` con 0 ms y el tope de 1.000 filas cubría ~9 h, no 24. El p50 daba 0 ms; ahora mide `api_call`.
- **Embudo del MCP:** las tools inexistentes (`unknown_tool`, `status='probe'` sin `metadata.probe`) ya no cuentan como consultas reales. Hallazgo de la sesión 39.
- **MCP `value_farmland`:** el total del campo trae su propio valor por hectárea (60% renta del canon, 40% comparables). Antes el titular era el relevamiento de la zona y US$3.400 × 500 ha no daba el total.

## [1.254.2] — 2026-10-23

### Corregido
- **MCP: la descripción de `create_price_alert` decía "Única tool de escritura".** Hay tres que guardan datos (`create_price_alert`, `cattle_buying_request` y `market_match` con `registrar: true`), como ya dicen las instrucciones del server. Los revisores del directorio de conectores de Claude leen las descripciones, y no tienen que contradecirse.
- **`docs/mcp-distribucion.md`:** el texto de manejo de datos ahora dice que `cattle_buying_request` con `contacto_para_operar: true` tiene el mismo doble opt-in que `market_match`. La medición del uso se da en rangos.

## [1.254.1] — 2026-10-22

### Corregido
- **/admin/ops sin crons en rojo falsos.** Los 5 rojos eran crons que ya no corren solos: `post-remate-outreach` y `pro-consignataria-outreach` (workflows en `disabled/`, José bajó los envíos automáticos a las firmas), `weekly-digest` (workflow borrado) y `el-corredor-invitar` / `campos-oferta-outreach` (endpoints a mano). Sin cadencia declarada caían en el default de 24 h. Ahora van en `CRONS_RETIRADOS` (`src/lib/ops.ts`) y no se listan; `ovejero` y `alerta-novillo-usd` (lunes a viernes) quedan declarados con 72 h.
- **Los crons mensuales ya no se "pierden".** `getCronHealth` leía las últimas 500 filas de `cron_runs`, pero el agente escribe ~140 por día: en ~3 días `monthly-close`, `el-corredor-publish`, `arrendamiento-cierre` y `faena-newsletter` iban a salir de la ventana y figurar como "nunca corrió". La última corrida del agente se lee aparte.
- **Sesión vencida en el middleware.** Con un refresh token que ya no existe, cada request reintentaba y dejaba un `AuthApiError: refresh_token_not_found` en Vercel (16 en 48 h, 2 usuarios). Se borran las cookies `sb-*` y la persona vuelve a entrar.

## [1.254.0] — 2026-10-22

### Agregado
- **/admin/agente → "Del MCP a la operación": paso de confirmación** (doble opt-in de la v1.249.0). Entre "pedidos cargados" y "verificados" aparece "confirmación enviada" (`agente_mensajes`, dir `out`, `clasificacion.plantilla = 'confirmacion'`), y debajo de los verificados se ve cuántos confirmó la persona con el link (`lead_activity`, `actor = 'confirmacion'`); el resto los verificó José a mano. Todo en rangos, como el resto de los pedidos.
- **Corte "uso humano"** en el mismo embudo: de las consultas reales (sin la marca `probe`) saca la integración anónima, las librerías HTTP (python-requests, httpx…), los bots y escáneres por user-agent y los orígenes que en un día llaman 15 tools distintas o más (barrido del catálogo). Hallazgo de la sesión 39 el 22-10: de ~1.600 consultas "reales" por semana, unas 40 son de un asistente con una persona detrás, y buena parte son nuestras.

### Cambiado
- **/privacidad §4**: refleja el doble opt-in de la v1.249.0. Los pedidos del MCP se verifican con un único correo de confirmación al email cargado o por una persona del equipo; si no se confirma, no se vuelve a escribir. Antes decía que solo los verificaba el equipo.

## [1.253.0] — 2026-10-22

### Agente: las decisiones de cobro quedan listas para un clic

José pidió el 22-10 "avanzá sin mí". Las tres decisiones abiertas de la investigación del 22-10 (`docs/agente/decisiones-2026-10-22-siocal-arrendamiento-campos.md`) quedan preparadas en el código. Lo que sale hoy no cambia, salvo dos correcciones de texto.

- **Hacienda: tarifa fija por contacto, detrás de un interruptor.** Se prende con `AGENTE_COBRO_HACIENDA=tarifa` y está **apagado**. La oferta pasa a cobrar ARS 45.000 + IVA por contacto entregado, sin condición de éxito. El monto es ESTIMADO, anclado al abono PRO Consignataria, y se puede pisar con `AGENTE_TARIFA_CONTACTO_ARS`. Por defecto sigue el 1% a éxito. Fuente: `src/lib/agente/mensajes-contacto.ts` (`textoCobro`, `cobroCorto`).
- **Corrección de texto en la oferta.** Decía "no es consignataria ni intermediaria" y ahora dice "**ni mandataria**" (CCyC art. 1335): poner en contacto ya es intermediar, lo que no se hace es actuar por cuenta de nadie.
- **Corrección del recordatorio a contrapartes.** Seguía diciendo "comisión del 1%" aunque la oferta es "servicio de contacto" desde la 1.245.0. Ahora repite el mismo cobro que la oferta, en cualquiera de los dos modos.
- **Venta de campo.** `TIPOS.campo` lleva la propuesta de 2,4% + IVA al vendedor sobre el precio en USD, con un mínimo de USD 5.000 (ESTIMADO), y además **bloqueo legal**: esa comisión la cobra un corredor matriculado. No sale a contrapartes. En Decisiones, "comisión sin definir" pasa a "no sale a contrapartes".
- **Decisiones:** la tarjeta de hacienda dice cómo pasar a tarifa fija. Con la tarifa prendida, solo queda pendiente el abogado.

## [1.252.0] — 2026-10-22

### Cierre de la integración de sesiones: README, ROADMAP y CLAUDE.md al día

Versión final de la integración del 21 y 22-10. Del 19 al 21-10, tres sesiones de Claude construyeron en paralelo el mismo cerrador. El 22-10 se consolidaron en un solo motor (el agente) y se integraron en tres rondas coordinadas, de un PR por vez. Plan y bitácora: `INTEGRACION-SESIONES-2026-10-22.md` (local).

- **README:** la mesa de demanda (`/mercado/demanda`) en la sección de productores; el MCP para operar (`market_match`, verificación de lo que carga un tercero); registry v1.9.0; pie en v1.252.0.
- **ROADMAP:** estado v1.235 → v1.252: qué quedó andando, el resultado sin maquillar (ninguna operación cerrada, $0), las decisiones que esperan a José y los próximos pasos.
- **CLAUDE.md:** un solo motor, privacidad de leads (solo rangos), coordinación entre sesiones y la regla de conflictos en `package.json`.

#### Integración 21/22-10: PR → versión

| PR | Versión | Qué |
|---|---|---|
| #74 | 1.238.0 | Formulario corto vendo/busco en plantillas con tráfico |
| #73 | 1.239.0 | SEO de plantillas y puente precio → vender/comprar |
| #72 | 1.240.0 | Prospectos PRO: embudo medido e informe por firma |
| #75 | 1.241.0 | MCP: ficha lista para los directorios |
| #79 | 1.242.0 | Agente por tipo de operación, cola por plata y filtro MCP |
| #80 | 1.242.1 | Las demandas del MCP no se sincronizan sin verificar |
| #78 | 1.243.0 | MCP 1.9.0: `market_match`, `/mercado/demanda`, privacidad de leads |
| #81 | 1.244.0 | Demandas de compra solo con consentimiento para operar |
| #86 | 1.244.1 | `/mercado/demanda`: anclas fijas |
| #85 | 1.244.2 | Enlaces a la mesa desde precios, remates y quiero-comprar |
| #87 | 1.244.3 | CUIT obligatorio; términos y privacidad |
| #83 | 1.245.0 | Oferta como servicio de contacto, cadencia 0/3/7/14 |
| #88 | 1.246.0 | Cola de verificación |
| #89 | 1.247.0 | Embudo del MCP a la operación en `/admin/agente` |
| #90 | 1.248.0 | MCP: puente del dato a la operación |
| #91 | 1.249.0 | Doble opt-in |
| #93 | 1.249.1 | Seguridad: 11 alertas de Dependabot |
| #92 | 1.250.0 | MCP: la mesa desde el primer mensaje. **No llegó a producción** |
| #95 | 1.250.1 | Restaura el `package.json` de la 1.249.1 (arregla el deploy de la 1.250.0) |
| #94 | 1.251.0 | Arrendamiento valuado dentro de la escala legal |
| este | 1.252.0 | Docs de cierre |

**Sin versión (solo docs):** #82, estado de la distribución del MCP al 22-10, y #84, medición base del MCP del 22-10.

**Notas para cuadrar con el historial de git:**
- El commit squash de #83 dice "(v1.244.0)", pero la versión real es la 1.245.0 (`package.json`, este CHANGELOG y el tag).
- El título de #78 dice "MCP 1.9.0": es la versión del server MCP. La del producto es la 1.243.0.
- La 1.250.0 falló en Vercel (`ERR_PNPM_LOCKFILE_CONFIG_MISMATCH`) y producción siguió en la 1.249.1 hasta la 1.250.1.
- El cerrador genérico de la rama `closer-agentico` no se mergeó: quedó como tag local `archivo/closer-agentico-2026-10-21`.

## [1.251.0] — 2026-10-22

### Agente: el arrendamiento se valúa dentro de la escala legal

Hasta ahora el tablero valuaba el arrendamiento siempre en 0,8 meses de canon. La investigación del 22-10 (`docs/agente/decisiones-2026-10-22-siocal-arrendamiento-campos.md`) mostró que eso choca con las escalas provinciales. En Buenos Aires la escala tiene mínimo y máximo obligatorios (1%–2% por parte, sobre todo el plazo del contrato): con un contrato de 1 año los 0,8 meses equivalen al 6,7% y pasan el máximo; con uno de 4 años equivalen al 1,67% y quedan debajo del mínimo. Ronda 3 entre sesiones, frente del agente.

- **`comisionArrendamientoLegal`** (`src/lib/agente/tipos.ts`): lleva los 0,8 meses al piso y al tope de la provincia, sobre el valor total del contrato.
  - Buenos Aires: piso 2%, tope 4%.
  - Córdoba: tope 5%.
  - Santa Fe: tope 6%.
  - Resto: tope interno del 4% hasta confirmar la escala.
  - Ejemplo en Buenos Aires: 1 año → 0,48 meses; 3 años → 0,8; 5 años → 1,2.
- **Plazo:** sale de lo que contestó el lead (`plazoEnAnios`: "3 años", "2 campañas", "18 meses"). Si no lo trae, vale el mínimo legal de 3 años (Ley 13.246).
- **/admin/agente → Por tipo:** valúa con esta función. La decisión pendiente de arrendamiento queda en quién paga y con qué corredor matriculado.
- **No cambia** ninguna oferta, ningún mail, ni `TIPOS` (0,8 meses sigue como referencia comercial), ni el bloqueo legal.

## [1.250.1] — 2026-10-22

### Arreglo: el package.json de la v1.249.1 vuelve completo

El rebase de la v1.250.0 (#92) se quedó con un `package.json` anterior a la v1.249.1. Volvieron `xlsx` 0.18.5 y `vitest` 4.1.11, se cayeron los `overrides` de `follow-redirects` y `postcss-selector-parser` y desapareció `vite`. El lockfile ya no coincidía y Vercel no pudo desplegar la v1.250.0 (`ERR_PNPM_LOCKFILE_CONFIG_MISMATCH`); producción quedó en la v1.249.1. Se restaura el `package.json` de la v1.249.1, con la versión nueva. Sin cambios de código.

## [1.250.0] — 2026-10-22

### MCP: la mesa se ofrece desde el primer mensaje

Ronda 3 entre sesiones, frente del MCP. El puente (v1.248.0) aparece después de una consulta de precio; esto hace que el modelo sepa de la mesa desde que se conecta.

- **`instructions` del initialize:** la línea OPERAR pasa a ser la primera. Le dice al modelo que quien pregunta un precio muchas veces quiere vender o comprar, y que en ese caso ofrezca `market_match`.
- **Corregido:** la última línea decía que solo `create_price_alert` escribe. Ahora nombra también `cattle_buying_request` y `market_match` con `registrar: true`, siempre con permiso de la persona. Además, `cattle_buying_request` explica `contacto_para_operar` (consentimiento, v1.244.0).
- **Prompts:** `value_cattle_lot` sigue con `market_match` si la persona quiere operar; `arrendar_campo` busca campos ofrecidos (`arrendar_busco`); `comprar_hacienda` pide el consentimiento antes de `contacto_para_operar`.
- El test de prompts acepta parámetros reales por nombre y verifica que existan en los tools.
- Sin cambios en tools, parámetros ni manifiestos. El MCP sigue en 1.9.0.

## [1.249.1] — 2026-10-22

### Seguridad
- Cierra las 11 alertas abiertas de Dependabot (5 altas, 5 moderadas, 1 baja):
  - `xlsx` (2 altas, sin arreglo en npm): pasa al tarball oficial de SheetJS 0.20.3 (`cdn.sheetjs.com`). Solo lo usan `scripts/build-panel-productivo.mjs` y `scripts/scrape-senasa-habilitados.mjs`; probado leer y escribir con import default y namespace.
  - `vite` 8.1.3 → 8.3.5 (5 alertas, vía vitest): queda como devDependency directa, porque un override no alcanza a un peer de vitest.
  - `follow-redirects` 1.16.1 (2 altas, vía axios de @coinbase/cdp-sdk), `uuid` 11.1.1 (vía svix de resend) y `postcss-selector-parser` 7.1.7 (vía tailwind/postcss-nested), por overrides. El CSS de Tailwind sale byte a byte igual que antes.
- `pnpm audit` queda en 1 hallazgo: `braces` ≤3.0.3, sin versión arreglada publicada, solo en desarrollo (eslint-config-next → fast-glob). Se revisa cuando haya parche.

## [1.249.0] — 2026-10-22

### Agente: doble opt-in para los pedidos que cargó un tercero

Hasta ahora, un pedido del MCP o una demanda de compra sin verificar (`needs_review`) esperaba que José marcara "Contacto verificado" a mano (v1.246.0). Ahora lo verifica la propia persona. Es la ronda 2 entre sesiones, frente del agente.

- **Un mail, una sola vez por lead, con un link firmado** (`src/lib/agente/confirmacion.ts`). El link es un HMAC del lead y el mail, vence a los 14 días y no lleva el mail en la URL. Lo manda el motor en cada corrida, con las reglas de siempre:
  - días hábiles de 8 a 19;
  - nadie recibe dos mails el mismo día;
  - la BAJA es para siempre;
  - tope propio de 10 por día, aparte de los 20 contactos nuevos de las ofertas.
- **El correo arma el asunto y el texto solo con campos normalizados:** categoría de la lista, provincia del selector y cabezas enteras. No va ni el nombre ni la zona. El pedido lo cargó un tercero, y así no puede ponerle palabras propias en el correo a otra persona (revisión de la 39).
- **`/confirmar-pedido` → POST `/api/agente/confirmar`.** El GET no confirma nada, porque los escáneres de correo abren los links solos. Al confirmar, el lead pasa a `new`, queda en `lead_activity` con `actor='confirmacion'` y el agente lo toma en la corrida siguiente.
- **Se prende con `AGENTE_DOBLE_OPTIN=on`** (José dio el OK el 22-10). Sin secreto en el servidor (`AGENTE_CONFIRM_SECRET`, que si falta cae a `API_KEY_PEPPER`) no sale nada.
- **Decisiones pendientes:** la tarjeta de verificar contactos cambia el texto según el interruptor esté prendido o apagado.
- **Docs:** `docs/agente/decisiones-2026-10-22-siocal-arrendamiento-campos.md` junta la investigación de las 3 decisiones abiertas (SIOCAL, circuito y topes de arrendamiento, comisión por venta de campos). No cambia ningún valor de `tipos.ts`.

## [1.248.0] — 2026-10-22

### MCP: puente del dato a la operación

Medido el 22-10 (`docs/mcp-medicion-base.md`): ~1.500 `tools/call` por semana y ningún pedido por `market_match`. Quien pregunta el precio del ternero muchas veces quiere venderlo, pero el modelo que lo atiende no sabe que existe la mesa. Ronda 2 entre sesiones, frente del MCP.

- **Respuestas de precio, lote, remates y campos** (`livestock_prices`, `livestock_prices_detailed`, `cattle_price_index`, `value_cattle_lot`, `upcoming_auctions`, `value_farmland_rent`, `calculate_farmland_rent`, `farmland_yield`): agregan "Si quiere operar", una línea que le explica al modelo cuándo y cómo llamar a `market_match`. Pide permiso explícito antes de registrar y no promete datos de la contraparte. Va antes de la cita, que sigue cerrando cada respuesta. Fuente: `src/lib/mcp/puente.ts`.
- **La integración anónima (Misiones) no lo recibe:** su texto queda igual (`puente.route.test.ts`).
- Sin cambios en tools, parámetros ni manifiestos. La versión del MCP sigue en 1.9.0.

## [1.247.0] — 2026-10-22

### Agregado
- **/admin/agente → "Del MCP a la operación"** (`src/components/admin/agente/EmbudoMcp.tsx`, cálculo en `src/lib/agente/embudo-mcp.ts` con tests): consultas reales del MCP en 7 días (sin escáneres) y orígenes distintos por IP, ambos contra la base del 22-10 (`docs/mcp-medicion-base.md`); consultas de la integración anónima (`esIntegracionAnonima`); llamadas al puente (`market_match`, `cattle_buying_request`); y desde la base, pedidos `mcp:*` o de demanda de origen mcp → verificados → en operación en el agente. Los pedidos van en rangos (0 · 1–2 · 3–9 · 10–49 · 50+), nunca en conteos exactos. Ronda 2 de la integración de sesiones: mide el puente de la 39 y la verificación de la 50.

## [1.246.0] — 2026-10-22

### Cola de verificación: los pedidos del MCP y las demandas de compra tienen salida

Hasta acá un lead `mcp:%` o `demanda_compra:%` en `needs_review` quedaba trabado: el agente no lo toma (bien), pero "avanzarlo" en `/admin/leads` lo mandaba a `routed`, y ahí el agente no lo toma nunca. Repartido entre las sesiones el 22-10 (paso 2, zona del agente).

- **`/admin/leads`:** en esos leads, el botón sugerido es **"Contacto verificado → al agente"**. Lo pasa a `new` y el agente lo toma en la próxima corrida. "Descartar" sigue igual.
- **La API frena el resto** (`PATCH /api/admin/leads`, 409): un lead sin verificar no se rutea ni se marca contactado ni ganado. Solo se verifica, se descarta o se pierde. Regla pura en `verificacion.ts` → `pendienteVerificacion()`, `transicionBloqueada()`, con tests.
- **`/admin/agente` → Decisiones:** "N pedidos esperan que verifiques el contacto", con el conteo real. Desaparece cuando no queda ninguno.

## [1.245.0] — 2026-10-22

### Agente: la oferta de hacienda como "servicio de contacto", cadencia 0/3/7/14 y tablero que cuadra

José: «avanzá con todo» (22-10-2026), sobre las decisiones pendientes que listaba `/admin/agente`.

- **La oferta a contrapartes de hacienda pasa al encuadre "servicio de contacto"** (`mensajes-contacto.ts → ofertaHacienda`; el motor ya no usa `M.oferta`). Cobra lo mismo: el 1% del bruto si se concreta, a cargo de quien recibe el contacto. Cambia el resto:
  - **Ya no lleva el precio pedido por el productor**: era su piso y la contraparte lo veía antes de negociar.
  - **Lleva el aviso de comunicación comercial** con BAJA (Ley 25.326 art. 27, Disp. 4/2009).
  - **Aclara lo que no hacemos**: no negociamos precio, no cobramos ni pagamos por cuenta de nadie, no emitimos liquidaciones ni DT-e, no garantizamos el pago.
  - **Pide a las partes verificar SIOCAL y RENSPA.** Es por el riesgo SIOCAL (`docs/agente/investigacion-comisionista-hacienda.md`), que sigue pendiente de validar con un abogado y figura como decisión en el tablero.
  - La presentación (después del ACEPTO) no cambia.
- **Cadencia a contrapartes unificada en 0/3/7/14** (`reglas.ts`: `CADENCIA_CONTRAPARTE_DIAS`, `tocaRecordatorio`, `DIAS_OFERTA_VIVA`):
  - recordatorios a los 3, 7 y 14 días, en el mismo hilo, nunca un cuarto;
  - la oferta se da por perdida a los 17 días;
  - la tanda siguiente sigue saliendo a los 4 días (`DIAS_ESPERA_CONTRAPARTE`), así que el embudo no se frena.
  - Antes había un solo recordatorio, a los 2 días.
- **`/admin/agente` → "Por tipo de operación"** cuenta solo lo que se puede trabajar: saca los leads que el agente ya descartó, durmió, retiró o cerró. Así cuadra con "Potencial". Antes un lead descartado con muchas cabezas inflaba la tabla.
- **Decisiones pendientes:** salen solas "precio pedido en la oferta" y "falta el pie comercial". "SIOCAL" pasa a "falta validarlo con un abogado".

## [1.244.3] — 2026-10-22

### CUIT obligatorio en el formulario corto; términos y privacidad al día

- **El formulario corto "vendo / busco hacienda" pide el CUIT, obligatorio** (José, 22-10), con dígito verificador. `/api/producer-leads` lo exige para los `source` de ese formulario (`esFormularioCorto()`): la operación se trabaja a nombre de alguien y sin CUIT no se verifica a la contraparte.
- **Términos**: el punto 3 decía que el Sitio "no realiza intermediación", y desde octubre presta un servicio de contacto con 1% sobre el bruto. Nuevo punto 3 bis con cómo funciona (pedido sin datos de contacto, ACEPTO escrito, quién paga, lo que no hacemos, SIOCAL/RENSPA, BAJA, avisos de remates ≠ contacto para operar). El punto 11 ya no dice que el MCP es solo Enterprise. Conducta: prohibido cargar datos de otra persona, también vía IA o MCP.
- **Privacidad**: los datos de los pedidos (CUIT, teléfono, correos y constancias), a quién se comunican y cuándo, el reenvío a la planta desde la ficha de un frigorífico, los pedidos que llegan por IA o MCP (se verifican antes), el tratamiento automatizado con IA, Anthropic y Hostinger como encargados, y conservación de pedidos (24 meses desde el último contacto).

## [1.244.2] — 2026-10-22

### De las plantillas con tráfico a la mesa de demanda

- **`MesaDemandaLink`**: una línea "¿Hay compradores o vendedores de {categoría} ahora? Ver la mesa de demanda →" hacia `/mercado/demanda#hacienda`, para quien todavía no quiere dejar sus datos. Va dentro de `PuenteHacienda` (precios, cuánto vale una vaca/toro, arrendamiento, mercado), debajo del formulario corto en las fichas de remate y debajo del formulario de `/quiero-comprar`. Hasta acá la mesa solo se enlazaba desde `/mercado` y el sitemap.

## [1.244.1] — 2026-10-22

### `/mercado/demanda`: anclas fijas `#hacienda` y `#campos`

- Las plantillas con tráfico van a enlazar a `/mercado/demanda#hacienda`. Por eso las anclas existen aunque la sección quede vacía: los grupos k-anónimos aparecen y desaparecen.
- Se usan anclas y no `?categoria=` para no romper el ISR de 1 h.

## [1.244.0] — 2026-10-22

### Demandas de compra: el agente escribe solo a quien aceptó que lo contacten

- **Consentimiento explícito para operar** (José, 22-10). Quien deja un pedido en `/quiero-comprar` o en `cattle_buying_request` aceptaba solo avisos de remates, y el agente igual le escribía para armar la operación. Ahora `demanda_compra.consiente_contacto` (migración `20261022_demanda_consentimiento.sql`, default `false`) decide: sin consentimiento la demanda sigue recibiendo avisos de remates pero no entra al agente.
- **Formulario `/quiero-comprar`**: checkbox opcional "también quiero que me contacten para conseguir la hacienda". `/api/demanda` lo recibe como `contacto_para_operar`.
- Las demandas web #2 y #3, que ya están en el agente, siguen como están. Las del MCP con consentimiento siguen entrando en `needs_review` (v1.242.1).

## [1.243.0] — 2026-10-22

### MCP 1.9.0: `market_match`, la mesa en `/mercado/demanda` y privacidad de leads

José: «el MCP más avanzado, útil para la demanda actual, que traiga usuarios, tráfico y leads». Hasta ahora el MCP decía cuánto vale la hacienda. Desde esta versión también dice si hay alguien del otro lado de la operación, sin decir quién.

- **Tool `market_match`** (`src/lib/mcp/market-match.ts`): "¿hay compradores para mis 80 terneros en Entre Ríos?" devuelve la contraparte abierta en **rangos** por región ("2 a 4 en el NEA"), nunca el conteo exacto ni el volumen. Por diferencia en el tiempo o cargando pedidos falsos se deducía a la persona (dos revisiones independientes del 21-10).
  - Con `registrar: true` + `consentimiento: true` deja el pedido en `producer_leads` como `needs_review` / `mcp:market_match`. El agente no lo toma hasta que una persona verifique el contacto (`tomable()`, v1.242.0).
  - 30 consultas por día por IP.
- **`/mercado/demanda`** (`src/lib/mercado/demanda-agregada.ts`): la mesa agregada, k-anónima (grupos de 2 o más), de los últimos 90 días. No cuenta los `needs_review` ni los orígenes que cualquiera puede inventar (`mcp:*`, `demanda_compra:*`).
- **Spec MCP:**
  - prompts que terminan en una operación (`vender_hacienda`, `comprar_hacienda`, `tasar_campo`);
  - resources (`consignatarias://…`) y completions;
  - `structuredContent` + `outputSchema` en 6 tools, solo para clientes 2025-06-18 o posteriores.
  - La integración anónima de Misiones recibe el JSON idéntico al de v1.242.0 (verificado en sus 10 llamadas).
- **Privacidad:**
  - `/api/producer-leads` responde a un duplicado igual que a un alta nueva, así no revela si un email ya había pedido algo;
  - los logs del MCP redactan los campos de contacto por patrón.
- **Superficies:** route, `/mcp`, `llms.txt`, `llms-full.txt`, los tres `server.json` y la server card (regenerada desde `tools/list` y `prompts/list`) en **1.9.0**, con 29 tools y 16 prompts. `docs/mcp-distribucion.md` publica ahora la 1.9.0.
- Sin snapshots del texto del MCP: dependían de `remates.json` y de las bandas VR, que cambian todos los días.

## [1.242.1] — 2026-10-22

### Agente: las demandas que carga el MCP esperan verificación

- **Una demanda de compra cargada por el MCP (`cattle_buying_request`, origen `mcp`) entra como lead en `needs_review`**, y `tomable()` (v1.242.0) la frena hasta que una persona la verifique y la pase a `new`. Desde la v1.237.0 entraba como `new` y el agente le escribía al mail cargado, que puede ser de otra persona. Las de la web no cambian.

## [1.242.0] — 2026-10-22

### El agente cerrador, por tipo de operación (hacienda, arrendamiento, campo, tasación)

José: «redisená el cerrador para todo lo demás, no para este caso». El agente de v1.235–1.237 trabaja solo hacienda. Esta versión le da un registro de tipos y deja listos (y frenados donde corresponde) los leads que nadie trabajaba. Bitácora de la noche e informes con fuentes en `docs/agente/`.

- **Tipos de operación** (`src/lib/agente/tipos.ts`): datos mínimos, contrapartes, comisión y primer paso por tipo.
  - **Hacienda:** 1% del bruto, sin cambios.
  - **Arrendamiento:** 0,8 de un mes de canon (un mes de mercado con 20% off, decisión de José del 21-10), con **bloqueo legal**: CCyC arts. 1346 y 1351, la intermediación en locaciones exige corredor matriculado. Se calcula, pero no sale a contrapartes.
  - **Venta de campo:** sin comisión definida.
  - **Tasación:** califica si hay venta o arrendamiento detrás.
- **Leads de campo** (`campos-agente.ts`): le escribe solo a quien consultó. Pide ha, aptitud, zona y plazo, o en tasación pregunta si es para vender o arrendar. Recuerda a los 3 días (máximo 2) y después duerme el caso. Con datos completos o respuesta, pasa a José con aviso. **Apagado salvo `AGENTE_TIPOS=on`.** Nunca escribe a contrapartes. Los casos guardan `datos.tipo` (jsonb, sin migración) y el motor de hacienda los saltea.
- **Cola por plata esperada** (`cola.ts`): el cupo diario de contactos nuevos va primero a lo que más puede dejar (comisión estimada × peso de la etapa), no a lo más viejo.
- **Leads del MCP sin verificar** (`verificacion.ts`): un lead con `source 'mcp:%'` o `'demanda_compra:%'` en `needs_review` no se toma hasta que una persona lo pase a `new` (un agente externo puede cargar el mail de otra persona). Aplica a hacienda y a campos. Que las demandas del MCP entren en `needs_review` lo hace el PR de `demanda.ts` (v1.242.1). Acordado entre las sesiones antes de que entre `market_match`.
- **Un caso de campo nunca es contraparte de hacienda:** el armado de candidatos del motor saltea los casos con `datos.tipo` de campo.
- **Correos por tipo y cadencia** (`mensajes-tipos.ts`): 1 + 3 seguimientos en 14 días (0/3/7/14) y pie de comunicación comercial con BAJA (Ley 25.326 art. 27). Borrador **sin conectar** de la oferta de hacienda con encuadre "servicio de contacto" (`mensajes-contacto.ts`), por el riesgo SIOCAL.
- **`/admin/agente`:**
  - **Decisiones pendientes**, leídas del código: se van solas cuando se resuelven.
  - **Por tipo de operación:** leads abiertos, bruto de referencia, comisión y qué la frena.
- Investigación con fuentes en `docs/agente/` (comisionista de hacienda, inmobiliaria rural, cierre de operaciones).

## [1.241.0] — 2026-10-22

### MCP: la ficha lista para los directorios (sin publicar nada)

El uso del MCP viene casi todo de escáneres y la palanca es la distribución. Antes de mandar el server a más directorios había que arreglar lo que esos directorios leen, porque mostraban una versión vieja.

- **Server card al día** (`public/.well-known/mcp/server-card.json`): seguía en v1.5.0 con 24 tools y los nombres viejos en castellano, y eso es lo que Smithery tiene escaneado. Ahora declara las 28 tools con su `title`, `inputSchema` y anotaciones, y los 13 prompts. `scripts/check-mcp-manifests.mjs` (en `pnpm check`) exige que la versión coincida con el manifiesto y con `SERVER_INFO` del route, y que las tools sean exactamente las del route.
- **Manifiesto del registry v1.8.0, sin publicar** (`mcp-registry/server.json` = `server.json`): schema `2025-12-11`, `title` (los directorios mostraban el slug o "MCP-CATTLE-MARKET"), `icons`, `repository` con su id y `websiteUrl` a `/mcp`. La descripción pasa a inglés: los directorios que pullean del registry se buscan en inglés. La copia de la raíz queda idéntica a la que se publica; se terminó la divergencia de `$schema`. `mcp-publisher validate` da OK contra el registry.
- **`/llms.txt` nombra las 28 tools**: le faltaban `price_seasonality`, `international_price_gap`, `farmland_yield` y `consignatarias_band`, las cuatro que se hicieron para el comprador del exterior. Suma cómo conectarse desde Claude Code, Claude.ai y ChatGPT, que no hace falta autenticación, el nombre en el registry y la línea de cita. El conteo sale de la server card y no se escribe a mano.
- **`/llms-full.txt`**: el párrafo del MCP nombraba 15 tools y decía a la vez que la serie de dispersión se pagaba pasados 30 días y que iba completa y gratis. Ahora lista las 28 desde la server card y dice una sola cosa: las consultas son gratis y lo que se paga es la descarga masiva y la redistribución.
- **Página `/mcp`**: dos tools figuraban con su alias viejo (`get_estacionalidad`, `get_renta_campo`); van con el nombre canónico. Suma enlaces a Smithery, al registry y a la server card, y cómo agregarlo como conector en Claude.ai y ChatGPT.
- **Anotaciones honestas para el directorio de conectores de Claude**, que revisa título y `readOnlyHint` de cada tool. `cattle_buying_request` se declaraba de solo lectura y escribe: deja una demanda que trabaja el agente de operaciones. Ahora va con `readOnlyHint: false`, igual que `create_price_alert` (`TOOLS_QUE_ESCRIBEN` en el route). Además, diez tools no tenían título y mostraban el slug; ahora cada una tiene el suyo.
- **Server card con `serverInfo`**, que es lo que Smithery lee cuando no puede hacer el handshake.
- **Test nuevo** `src/app/api/mcp/mcp-superficies.test.ts`: `/llms.txt` y `/mcp` tienen que nombrar cada tool del route, sin alias; cada tool tiene que tener título, y las que escriben no pueden declararse de solo lectura.
- **`docs/mcp-distribucion.md`**: estado en cada directorio, verificado el 21-10, y el paso a paso de cada envío con el texto en inglés y en castellano. Nada se envió: cada paso espera el OK de José.

## [1.240.0] — 2026-10-21

### Prospectos PRO: a qué firma escribirle y qué decirle, con los números de la base

- **`/admin/prospectos`** (menú: Directorio → Prospectos PRO). Arriba, el embudo PRO medido: firmas, con mail/teléfono, con visitas en 30 días, reclamadas (y cómo terminaron los pedidos), PRO, pagando por Rebill, canceladas, ofertas del agente a firmas PRO y correos automáticos a firmas con su respuesta. Hoy: 130 firmas, 4 PRO —las cuatro por destaque manual—, **0 pagando**, 1 ficha reclamada, 82 correos post-remate a 22 firmas sin una sola respuesta registrada.
- **Firmas no PRO ordenadas por puntaje** (`src/lib/pro-adquisicion/prospectos.ts`, puro y con tests): pesa más la constancia (días distintos con visitas) que el volumen, porque un solo celular que recarga la ficha 40 veces en una tarde no es un mercado mirándola; suma Google (Search Console, 28 días), pedidos de hacienda de su provincia y las limítrofes, operaciones abiertas del agente en la zona (≥ 40 cabezas), remates próximos y ficha verificada. Sin mail vale la mitad. Avisa el pico de un día y a la firma que recibió correos automáticos y nunca contestó ("mejor llamar").
- **Informe redactado por firma**: sus visitas, sus apariciones en Google, la demanda de su zona, las operaciones abiertas que hoy se les ofrecen a las PRO —con la comisión del 1% sólo si se concreta— y el link a su propuesta y a activar. Toda cifra sale de una métrica medida; la que no se pudo medir no aparece. Se copia, se abre en el correo propio o se manda desde `hola@`.
- **Nada sale solo.** El envío es un botón por firma, con confirmación, y además exige `PRO_PROSPECTOS_ENVIO=on` en Vercel (apagado). El endpoint (`/api/admin/prospectos/enviar`) recalcula los números en el servidor y se niega si la firma ya es PRO, no tiene mail, se dio de baja o ya recibió el informe en 30 días; cada envío queda en `outreach_log` (`pro_informe_ficha`) con List-Unsubscribe e identificación legal.
- WhatsApp con el guion ya escrito para las firmas que no contestan mails.

## [1.239.0] — 2026-10-21

### SEO de plantillas: cada búsqueda a su página, y del precio al formulario que convierte

Search Console, 28 días del 19-09 al 16-10-2026 (`reports/gsc/consulta-pagina-28d.csv` y
`historico-por-pagina.csv`). Sin guías nuevas: todo es plantilla, enlazado y metadata con dato de la base.

- **Fichas de consignataria: el próximo remate en el snippet.** 72 fichas con impresiones, 14.186 impr,
  CTR 1,64 %, posición 7,0, casi todo búsqueda de marca con cero clics ("pedro noel irey" 402,
  "jauregui lorda" 324, "gananor pujol" 257, "mondino remates" 226). Arriba está el sitio de la firma; lo
  que nosotros tenemos y ese resultado no muestra es cuándo y dónde rematan. Si la firma tiene un remate
  programado, el título pasa a "Mondino: próximo remate 28 de octubre en Olavarría" y la description
  arranca con "Próximo remate: …". Sale de `remates.json` (el scrape diario redeploya), helper
  `src/lib/consignatarias/proximo-remate.ts` con tests; sin remate programado queda el título de siempre.
  No se tocan las firmas con canal de YouTube (título "en vivo" del 17-10) ni las de `profile-seo.ts`.
- **`PuenteHacienda`** (`src/components/PuenteHacienda.tsx`, server, sin JS): vender (formulario "Buscame
  comprador" de `/mercado/vender-ahora`, que alimenta al agente), comprar (`/quiero-comprar`) y lotes en
  venta (`/lotes`), con anchors exactos. Va en `/precios/[categoria]` (14.861 impr, CTR 0,42 %) y
  `/precios/[categoria]/[provincia]` (4.955 impr), `/mercado/arrendamiento` (44.506 impr, la página #1),
  `/mercado`, `/cuanto-vale-una-vaca` (9.749) y `/cuanto-vale-un-toro` (1.676). Ninguna de esas
  plantillas enlazaba a un formulario de venta o compra. No enlaza a `/mercado/[categoria]` aunque tenga el
  mismo formulario: compite con `/precios/[categoria]` por "precio del X hoy".
- **`/mercado` deriva cada búsqueda a su página.** El hub (8.731 impr, CTR 0,70 %, pos 7,3) recibía
  "inmag" (198, pos 9,7), "precio ternero hoy" (156), "kg de novillo hoy" (97) y "precio del novillo hoy"
  (75) con cero clics. Fila server-side con el anchor exacto y el número del día hacia `/precios/novillos`,
  `/precios/vacas`, `/precios/vaquillonas`, `/precios/terneros` (rotulado estimado), `/mercado/inmag` y
  `/mercado/arrendamiento`.
- **`/campos/valor-hectarea/[provincia]`**: `BreadcrumbList` (la de zona lo tenía, la de provincia no) y
  enlace "cuánto vale una hectárea en Argentina" a `/campos/valuar`: esa búsqueda y sus variantes (~300
  impr, pos 7-8, cero clics) caían en la página de Buenos Aires (1.931 impr, CTR 0,62 %).
- Línea base para medir a los 28 días, en el cuerpo del PR. Releer por query, no por página.

## [1.238.0] — 2026-10-21

### Conversión: "vendo / busco hacienda" en las plantillas con tráfico y cero leads

Línea de base (30 días al 21-10, vistas = `value_events.time_on_page` por plantilla, leads = `producer_leads` por `source`): ficha de frigorífico 5.358 vistas → 10 leads (0,19 %); provincia de frigoríficos 1.444 → 0; ficha de remate 1.289 → 0; ficha de consignataria 966 → 0; `/precios/*` ~550 → 0. Y de los 31 leads de compra/venta históricos, sólo 13 traían cabezas + categoría + zona + email: el resto obligaba al agente a pedir los datos por mail.

- **Formulario corto `HaciendaLeadCorto`** (`src/components/leads/`): vendo/busco, categoría, cabezas, provincia, localidad, nombre, email y WhatsApp opcional. Pide justo lo que el agente necesita para ofrecer (`DATOS_MINIMOS`) y exige el email porque el agente trabaja por correo (un lead sin email se descarta solo). Sin precio ni CUIT en el primer paso. Inline, sin modal; mide `lead_capture_open` (primer foco) y `lead_capture_submit` con su `source`.
- **Dónde va**: ficha de consignataria (debajo del encabezado), ficha de remate (después del contexto), provincia de frigoríficos (debajo del listado, con enlace desde la intro) y `/precios/[categoria]` (después de la descripción). En las fichas de firma y de remate aclara que lo trabaja consignatarias.com, no la firma.
- **Precarga desde la página** (`src/lib/leads/contexto-pagina.ts`, con tests): provincia y localidad de la firma o del remate, provincia de la página de frigoríficos, categoría de `/precios`. La Capital Federal no se precarga (hay firmas con sede en CABA que rematan en Tornquist) y en los remates no se precarga la categoría (un remate mezcla lotes). La ficha de frigorífico ahora también precarga la provincia de la planta en su formulario.
- **`source` por página**: `consignataria:<slug>`, `remate:<slug>`, `precios:<categoria>`, `frigorificos-provincia:<slug>`. `/admin/leads` los muestra con su grupo y enlace (`origenLead`).
- Una sola lista de provincias para todos los formularios (`PROVINCIAS_FORM`, suma Tierra del Fuego).

## [1.237.2] — 2026-10-21

### Agente: si no hay a quién ofrecer, se sigue buscando

- **Al cliente ya no le llega "lo ofrecimos a 0 contrapartes".** Tradefood recibió "ya estamos buscando" y una hora después "ofrecimos 200 vacas a 0 contrapartes y ninguna confirmó interés". Ahora, si no hay ningún candidato, el caso sigue en `ofreciendo`, se vuelve a buscar cada día y a José se le avisa una sola vez. El correo de "sin contraparte" sale solo después de consultas reales.
- **Los pedidos de compra se ofrecen también a las firmas no PRO con mail de la zona** (decisión de José, 21-10), con la misma comisión del 1% y el mismo ACEPTO escrito. La hacienda que vende un productor sigue yendo solo a leads, frigoríficos y firmas PRO, salvo `AGENTE_FIRMAS=todas`.
- **Los leads que todavía están dando datos también cuentan como contraparte** (estados `nuevo` y `pidiendo_datos`): un vendedor de vacas que no terminó de cargar puede cruzar con un comprador.

## [1.237.1] — 2026-10-21

### Agente: fuera las demandas de prueba

- **Las demandas con mail de dominio reservado (`example.com/.org/.net`, `.test`) no entran al agente.** La sincronización de `demanda_compra` de la v1.237.0 levantó tres demandas de prueba del MCP: el agente les escribió y cada 10 minutos intentaba ofrecer a `operaciones@example.com`, que Resend rechaza. Los tres casos quedaron descartados.
- **El workflow del agente ya no termina en rojo**: la última vuelta devolvía 1 por el `&& sleep`.

## [1.237.0] — 2026-10-21

### Agente: más contrapartes reales y corridas cada 10 minutos

- **Las demandas de compra entran al agente.** `demanda_compra` (formulario "busco hacienda" y la tool `cattle_buying_request` del MCP) se copia a `producer_leads` como lead de compra, una vez por demanda (`source = demanda_compra:N`). Había dos esperando que el agente nunca vio: 200 vacas gordas en Santa Fe y 60 terneros en Entre Ríos.
- **Un cruce con otro lead no espera la tanda.** Si aparece un comprador (o vendedor) real compatible, se le ofrece en la corrida siguiente aunque el caso esté esperando respuestas o haya agotado las tandas. Los casos `sin_contraparte` se reviven si aparece un cruce, y sus leads siguen contando como contraparte.
- **Tablero `/admin/agente`** (menú: Por decidir → Agente): comisión cerrada, en juego (presentados) y potencial (1% del bruto estimado de los casos vivos), embudo por estado, tasa de respuesta de las contrapartes, casos vivos ordenados por plata con su próximo paso, y los últimos correos. `agente` entra en la salud de crons de /admin/ops (rojo si pasa más de 1 h sin correr).
- **Un recordatorio a la contraparte que no contestó en 2 días**, uno solo y en el mismo hilo, antes de darla por perdida a los 4 (`RECORDATORIO_CONTRAPARTE_DIAS`).
- **La oferta habla bien en los cruces**: a otro lead le dice "ustedes", y al que compra lo llama comprador (Tradefood no es un productor).
- **"Para llamar hoy" en el tablero**: productores que no mandaron los datos, ofertas que nadie contestó y presentaciones abiertas, con teléfono y WhatsApp con el mensaje ya escrito.
- **Interruptor `AGENTE_FIRMAS=todas`** (apagado): con esa variable en Vercel el agente también ofrece a las firmas no PRO que tienen mail. Hoy, para las 200 vacas de Tradefood en Santa Fe no hay ninguna firma PRO cerca; hay 8 firmas con mail en Santa Fe y 13 en Entre Ríos y Córdoba.
- **El workflow corre cada 10 minutos de verdad.** El cron `*/15` de GitHub corría cada ~3 horas. Ahora cada corrida queda viva casi 6 horas llamando cada 10 minutos y el cron la relanza cada 2 horas.

## [1.236.2] — 2026-10-20

### Agente: los casos escalados quedan en manos de José

- Si un caso está `escalado` (lo lleva José a mano, como el #48 de faena kosher), el agente ya no clasifica ni contesta lo que entra: lo registra y se lo reenvía a José con responder-a quien escribió. Antes una respuesta de una planta podía leerse como ACEPTO y disparar una presentación.

## [1.236.1] — 2026-10-19

### Admin: retoques tras la revisión en producción
- Leads, Campos, Suscriptores y Consignatarias (páginas de cliente) tienen su título de pestaña (`layout.tsx` con metadata); antes heredaban el del sitio.
- El ítem "Firmas: ver como y alta" pasa a "Firmas" en la navegación: se cortaba en la columna lateral.

## [1.236.0] — 2026-10-19

### El panel de admin, rediseñado para el trabajo diario

- **Navegación lateral por tarea** (`src/lib/admin/nav.ts`): Hoy · Por decidir (Verificaciones, Leads, Campos, Reseñas, Pre-ofertas) · Directorio (Consignatarias, Firmas: ver como y alta, Propuestas PRO) · Métricas (En vivo, Negocio, Suscriptores, Productos) · Sistema (Ops, Calculadora). Contadores de pendientes y crons en rojo en cada ítem (`src/lib/admin/pendientes.ts`, soft-fail a `s/d`, nunca un 0 inventado).
- **Portada `/admin` (Hoy)**: lo que espera una decisión, la salud del sistema, cuatro números del negocio y los últimos leads sin trabajar. "Mi Panel" y `/dashboard` sin `?como=` llevan acá.
- **Verificaciones**: un solo tablero para consignatarias y frigoríficos (`VerificacionesBoard`). Exige el método de verificación de identidad para aprobar, avisa si hay otras solicitudes del mismo perfil que se rechazarán, el motivo de rechazo va en un diálogo (no `prompt()`), y muestra la advertencia de rol o el mail que no salió.
- **Leads**: bandeja por estado con buscador, detalle lateral con WhatsApp, descartar spam/pruebas en un clic con deshacer, j/k para navegar, origen con el nombre de la planta y enlace a su ficha.
- **En vivo / Negocio**: audiencia separada de ingresos/conversión/frescura/salud del mail; cada número aparece una sola vez.
- **Ops** abre con crons en rojo y errores; Mi Ganado plegado al fondo. **Directorio** con editor en panel lateral y lista paginada. **Suscriptores** con buscador y CSV. Campos, Reseñas, Productos, Pre-ofertas, Propuestas y Calculadora con el mismo kit (`src/components/admin/kit.tsx`, `kit-client.tsx`).
- Sin cambios de URL ni de API: siguen los enlaces de los mails, el digest de leads y `?slug=`. `/admin/overview` baja de 2 hex a 0 (baseline del ratchet).

## [1.235.2] — 2026-10-19

### Agente: los mails de sistemas no se le escalan a José

El primer correo que recibió la casilla fue la bienvenida de Hostinger, y el agente se la escaló
a José como "correo sin caso". Ahora un correo sin caso que viene de un sistema (no-reply,
notificaciones, rebotes, Hostinger, Resend, Google...) se registra y no se escala.

## [1.235.1] — 2026-10-19

### Agente: debajo de 40 cabezas no se ofrece

En la primera corrida real el agente tomó un lead de 2 novillos y lo iba a ofrecer a frigoríficos.
Ahora aplica el mínimo de José (`CABEZAS_MINIMAS = 40`, `src/lib/leads/calidad.ts`) al tomar el
lead y cuando el productor completa los datos: el caso queda descartado y no sale ningún correo.

## [1.235.0] — 2026-10-19

### El agente de operaciones: los leads de hacienda se trabajan solos hasta el cierre

José: «necesito que puedas cerrar operaciones por tu cuenta, no puedo supervisarlas». El digest
diario decía qué lead llevaba más días esperando, pero nadie lo trabajaba. Ahora lo hace un agente
(`src/lib/agente/`) que corre cada 15 minutos (`.github/workflows/agente.yml` → `/api/cron/agente`)
con su propia casilla, `agente@consignatarias.com`.

- **Qué hace:** toma los leads de vender/comprar, descarta los que no son hacienda bovina (spam,
  proveedores, consultas académicas, cabras), pide al productor los datos que faltan, ofrece la
  hacienda en tandas de 3 a leads que compran, frigoríficos de la base relevada y firmas PRO,
  presenta a las partes cuando una acepta y hace seguimiento hasta que informan el cierre.
- **Reglas de José:** comisión del 1% del bruto a cargo de quien recibe el contacto; el contacto
  del productor se entrega SOLO después de un "ACEPTO" por escrito (queda guardado como
  constancia en `agente_ofertas.aceptacion`); el agente nunca acuerda precio ni firma.
- **Límites:** máximo 20 contactos nuevos por día, en días hábiles de 8 a 19; a nadie se le
  escribe dos veces el mismo día; un "BAJA" se respeta para siempre (`agente_bajas`). Un
  frigorífico solo recibe hacienda de faena, nunca si SENASA dice que no faena bovinos o la base
  lo marca como porcino, caprino o cerrado. Las contrapartes se buscan en la misma provincia y
  las limítrofes.
- **El modelo solo lee** (AI Gateway, `anthropic/claude-sonnet-5.5`): clasifica las respuestas
  y saca datos de texto libre. Los correos salen de plantillas fijas, y un guardia frena
  cualquier texto a una contraparte que lleve el mail, el teléfono o el apellido del productor.
- **A José le escribe solo** cuando hay un cierre (hay que facturar la comisión) o algo que no
  debe resolver solo (enojo, tema legal, negociar la comisión, un correo que no entiende).
- Tablas nuevas `agente_casos`, `agente_ofertas`, `agente_mensajes`, `agente_bajas`; todo
  también queda en la bitácora del lead (`/admin/leads`). El digest diario ya no lista los
  leads que trabaja el agente.
- **Encendido:** sin `AGENTE_IMAP_PASSWORD` corre en seco y no manda nada. La casilla se crea
  con `scripts/agente/crear-casilla.sh` (genera la clave, la guarda en el Llavero y en Vercel
  sin mostrarla).

## [1.234.0] — 2026-10-19

### Leads: a qué frigorífico le escribió cada productor

- **/admin/leads** mostraba el origen como clave cruda (`frigorifico:30718669592:otra-consulta`) y no había forma de saber a qué planta le quería vender cada productor. Ahora cada lead dice "Escribió en la ficha de Frigorífico Ovechas (Chaco)", con enlace a la ficha. Campos y arrendamiento también se leen en palabras (`lib/leads/origen-admin.ts` + test, resuelto en el server contra el padrón de 1.100 plantas).
- **Por origen** agrupa por tipo (Frigorífico, Campos, Arrendamiento, Herramientas) en vez de 33 claves sueltas. Tocar un grupo filtra la lista.
- **Corrección**: las consultas de "otra consulta" (`frigorifico:<cuit>:otra-consulta`) buscaban la planta con el sufijo pegado al CUIT y nunca se le avisaban. Ahora el aviso sale igual que en las demás consultas, cuando la planta tiene un mail donde recibirlo.

## [1.233.0] — 2026-10-19

### Cargar un remate: se completa solo

Pensado para la firma que recién entra (Reggi): poner fecha y lugar alcanza, el resto lo calcula el panel (`lib/panel/remate-auto.ts` + test).

- **"¿Es uno de estos?"**: arriba de la carga aparecen los próximos remates que el sitio ya encontró en su web y la firma no completó. Con un toque se llenan fecha, hora, lugar, provincia, tipo y descripción, y solo falta subir el flyer.
- **Donde ya rematás**: botones con los lugares que la firma usó antes. Un toque completa lugar y provincia, y si escribe un lugar conocido la provincia se completa sola. Lo que viene de su web como "EA. Aguay, CORRIENTES" queda en "EA. Aguay" y la provincia en su campo.
- **El nombre es opcional**: si queda vacío se arma con el tipo y el lugar ("Remate de invernada en Mercedes") y se muestra antes de guardar.
- **Qué pasa al guardar**, calculado de la fecha: cuántos días faltan, que sale en el perfil y el calendario, y en qué mail semanal entra y a cuántos productores. En PRO va primero; en FREE entra si queda lugar. Si ya no llega a ningún envío, se dice.

## [1.232.0] — 2026-10-18

### Formularios simples y el reporte mensual que no bajaba

- **Reporte mensual**: "Descargar reporte" devolvía `RATE_LIMIT_EXCEEDED` (límite anónimo de 1 pedido por minuto) si la firma había abierto antes Estadísticas, que consulta la misma API. Las rutas de dueño (`report`, `preofertas`, `auctions`, `flyer`, `logo`, `leads`, `videos`) con sesión ya no cuentan para ese límite, también en GET; cada handler exige sesión y dueño (`lib/rutas-dueno.ts` + test).
- **Cargar resultado**, en tres pasos: elegir el remate de la lista (o "otro"), una línea por categoría (categoría, cabezas, peso, $/kg) y listo. Los totales (cabezas vendidas y promedio ponderado) se calculan solos y se muestran en vivo; lo opcional (ofrecidas, mínimo, máximo, notas) va plegado.
- **Mi ficha**: logo primero, WhatsApp, teléfono, email, web y "quiénes son, en dos líneas"; el CUIT, plegado.
- Calendario: el remate televisado de Reggi del 23/10 figuraba en Mercedes, **Buenos Aires** (así lo publica su web), con los lotes en Mercedes, Corrientes: se corrigió como remate de la firma (`reemplaza_clave`).

## [1.231.0] — 2026-10-18

### Panel de la firma v2: simple, pensado para usar, y las consultas donde está el productor

Rehecho a partir de la devolución de José: usuarios no técnicos, nada de formularios largos, estilo de producto moderno (sin los marcos con manijas de la versión anterior). Probado en local contra la base real con Reggi (escritorio y 390 px, sin errores ni desborde).

**Ordenado por utilidad.** Siete secciones: Inicio, Remates, Consultas, Resultados, Estadísticas, Mi ficha, Mi plan (las claves viejas de `?tab=` siguen andando, y ahora cambian la sección aunque el panel ya esté abierto).
- **Inicio** abre con **"Para hoy"**: el panel mira los datos y propone la próxima acción con su botón (compartir el remate que viene, abrir pre-ofertas, contestar una consulta, completar la ficha). Después **"Tu alcance"** con número real (apariciones en Google, visitas, productores que reciben sus remates en el mail semanal, visitas desde IAs), los próximos remates con "Compartir" y las consultas.
- **Consultas = lista**, no pipeline: quién escribió, cuándo, por dónde y el botón para contestar (WhatsApp, llamar, email).

**Remates**: una tarjeta por remate (propios y del calendario) con **Compartir · Pre-ofertas · Editar**. La carga va en una hoja lateral con el **flyer primero** y sólo nombre, fecha, hora, lugar y provincia a la vista; el resto, plegado.

**Pre-ofertas por remate**: se abren desde el remate (sin volver a escribir título, fecha ni lugar; columna `preofertas_firma.remate_clave`, migración `20261019_preofertas_remate`). Cada lote se carga en una línea: cabezas, categoría, peso y link del video; el título se arma solo. Publicar, compartir y ver las ofertas por lote, en la misma hoja.

**Compartir y QR**: el QR se genera en el navegador (antes, un servicio externo a 140 px). Botón **Compartir** del celular con una **tarjeta 1080×1350** (firma, remate, QR) para el estado de WhatsApp o Instagram, **descargar tarjeta**, **descargar QR** en alta y copiar link, todo con UTM.

**"Consultar a la firma por este remate"** en la ficha de cada remate próximo: sin login, nombre + WhatsApp + mensaje ya escrito, va a `/api/leads` con `source: remate` y le llega a la firma por mail y a su panel. Hasta hoy el único formulario estaba en el perfil (y sólo para firmas sin contacto público): la ficha del remate, adonde llegan el calendario, el mail y Google, no tenía cómo consultar.

## [1.230.0] — 2026-10-18

### El panel de la firma, rediseñado como CRM

Mismo lenguaje que la landing (lienzo con grilla de puntos, frames con su nombre y manijas de selección) y estructura de CRM: barra lateral con las secciones y sus contadores (Inicio, Consultas, Remates, Resultados, Pre-ofertas, Audiencia, Mercado, Perfil, Mi plan). Probado en local contra la base real con Reggi y Cía. y con una firma sin datos (Casa Lago, "ver como" FREE y PRO), en escritorio y celular.

**Todo es dato real.** Se sacaron las muestras de ejemplo que veía una firma FREE (`MuestraPro` con cartera, benchmark, origen de visitas, etc. inventados): ahora ve el número real que le corresponde y, donde el dato es PRO, qué trae PRO, sin cifras de ejemplo. Una cuenta nueva ve todo en cero con estados vacíos que dicen qué va a aparecer y cómo llega.

**Inicio**: los cinco indicadores de 30 días (vistas, consultas, clics en WhatsApp, seguidores, marcas en remates) con el cambio contra el mes anterior, el pipeline de consultas, los próximos remates (propios y del calendario), vistas por día (PRO), lo pendiente (la bandeja), el avance de la ficha campo por campo y los últimos resultados.

**Consultas = pipeline.** Cada consulta pasa por Nueva → Contactada → Ganada / Descartada y lleva notas de la firma. Se guarda en `consignataria_leads` (columnas nuevas `notes`, `updated_at`, `contacted_at`; migración `20261019_leads_seguimiento`) con `PATCH /api/consignatarias/<slug>/leads/<id>` (sólo el dueño). Muestra tiempo de respuesta (mediana) y consultas ganadas sobre cerradas. Hasta hoy el estado de una consulta no se podía cambiar desde ningún lado. En FREE el contacto sigue sin llegar al navegador.

**Audiencia** (mes contra mes, origen de las visitas, búsquedas de Google, distribución) y **Mercado** (agenda regional, bloques de Cañuelas, pulso del MAG, seguir a otras casas) pasan a secciones propias. El QR, el link y el widget van a Perfil; el reporte PDF y el canje de puntos, a Mi plan.

**Arreglo de contenido**: `/remates/expo-rural-mercedes` decía "primera del interior" fijo; con el scrape del 18-10 Río Cuarto empata a 6 firmas. El título ahora sale del dato ("a la par de Río Cuarto en el interior" si hay empate) y el test fija que ninguna plaza del interior la supere.

## [1.229.0] — 2026-10-18

### Panel de la firma: sus remates, su flyer y sus resultados, de punta a punta

Probado en producción con la cuenta de Reggi y Cía. (usuario y contraseña) y de punta a punta en local contra la base real: corregir un remate del calendario, subir flyer, crear/editar/borrar un remate, cargar/editar/borrar un resultado.

**Remates**
- Los remates que el sitio encuentra solo ya no son de sólo lectura: **Editar** precarga el formulario y lo que la firma guarda reemplaza a ese remate (columna `reemplaza_clave` = fecha|localidad original, porque los ids de `remates.json` se renumeran en cada scrape).
- **Flyer**: subida desde el formulario (`POST /api/consignatarias/<slug>/flyer`, JPG/PNG/WebP hasta 5 MB, bucket `consignataria-assets/flyers/<slug>/`). Se muestra en la ficha del remate. La API sólo acepta flyers de ese bucket y de esa firma (`lib/remates-firma.ts` + test).
- Lo que carga la firma llega al **calendario general, la ficha del remate y el mail semanal**: `scripts/remates-de-firmas.ts` lo une en `remates.json` (idempotente: saca lo de la corrida anterior y vuelve a poner), en el scrape diario y en `remates-de-firmas.yml` cada hora de 8 a 22 (commitea sólo si cambió). Hasta hoy un remate cargado desde el panel sólo se veía en el perfil, el widget y el iCal.
- Provincia con desplegable (antes texto libre, que no matcheaba los filtros del calendario). Los enlaces de catálogo y video tienen que ser https.

**Resultados**
- Se pueden **editar y borrar** (`/dashboard/resultados/<id>`, `PATCH`/`DELETE /api/auction-results/<id>`): un promedio mal tipeado quedaba para siempre en "Tu precio contra el mercado" y en el reporte mensual.
- Al cargar uno, el formulario ofrece los remates de la firma de los últimos 90 días sin resultado: elegir uno completa fecha, título y lugar.

**Arreglos**
- Las escrituras del panel (`/api/consignatarias/<slug>/…` con sesión) heredaban el límite **anónimo de 1 pedido por minuto**: subir el flyer y guardar el remate ya daba 429.
- Ese 429 trae `error` como objeto y el panel lo ponía directo en pantalla: se caía entero ("Algo falló"). `lib/ui/mensaje-error.ts` (+ test) en el panel y el formulario de resultados.
- El ranking provincial tomaba la provincia del primer remate del archivo: Reggi (Corrientes) figuraba "#47 en BUENOS AIRES". Ahora es la provincia donde más remata ("#4 en Corrientes").
- Las rutas de remates comparan el mail del dueño sin distinguir mayúsculas.

**Propuesta PRO**
- Diapositiva nueva "Sus remates, cargados y corregidos por usted" (captura de ejemplo `capturas/remates.png`).
- Capturas **reales** del panel de una firma: `scripts/propuesta-capturas-firma.mjs <base> <slug> <email> <clave>` las guarda en `private/capturas-firmas/<slug>/` (fuera de git: llevan sus datos) y la propuesta las usa en vez de las de ejemplo, sin el rótulo "datos de ejemplo", más una diapositiva "Su panel, hoy". En producción no existen y sale la versión de ejemplo.

## [1.228.0] — 2026-10-17

### PRO Consignataria: cada promesa, verificada contra el código

Auditoría de lo que vende PRO (landing, /planes, /para-consignatarias, /activar, mails, MCP) contra lo que el código hace. Estado de la base al auditar: 0 suscripciones pagas, 4 firmas PRO por destaque manual (ninguna con la ficha reclamada) y 1 firma reclamada (FREE).

**El panel de la firma**
- El plan lo decide el server (`getConsignatariaPlanStatus`) y el cliente lo recibe: antes el panel armaba su propio "PRO" con la fila de suscripción y el canje de puntos. Una firma con destaque manual veía el panel FREE con muestras de ejemplo teniendo los datos reales, y un canje de puntos vencido decía PRO para siempre con los bloques vacíos.
- "Mi plan" distingue PRO sin cargo (destaque), cancelada en gracia ("PRO hasta el X") y cobro rechazado. Fuera el contador de "lugares fundador": contaba suscripciones de otro producto contra un cupo que no existe (`/api/stats/pro-spots` borrado).
- Bloque nuevo **Quién te mira** (`lib/reports/origen-visitas.ts` + test): vistas por día, desde dónde llegan (buscadores, IAs, redes, directo/QR, y qué sección del sitio) y las visitas que llegaron a la ficha desde ChatGPT/Copilot/Gemini (`ai_referrals`). Sólo PRO; FREE ve la forma con datos de ejemplo.
- `profile_views.referrer` ahora guarda el `document.referrer` real: hasta hoy guardaba el header del POST, que era la propia ficha (los 1.800 registros previos no tienen origen y se muestran como "sin dato").
- Remates, ranking provincial y reporte mensual cuentan por slug canónico (antes `includes` y comparación cruda: una firma con slug variante leía "ningún remate este mes").
- Textos corregidos: el aviso de clics de WhatsApp ya no dice "activá la captura de leads"; los seguidores ya no "reciben avisos cuando publicás" (el workflow de recordatorios está apagado); lista de beneficios única en `lib/pro-consignataria-beneficios.ts` para la bienvenida, "Mi plan" y `/api/planes`.

**Cobros**
- Cobrar ya no prende `consignatarias.featured` (webhook Rebill y x402): `featured` es el destaque manual y significa PRO permanente, así que un solo pago dejaba a la firma PRO para siempre. Cancelar tampoco lo apaga (borraba un destaque manual previo).
- Quien paga sin tener la ficha reclamada queda con un **reclamo pendiente** a su nombre (`lib/claims/reclamo-por-pago.ts`): antes pagaba y no podía abrir el panel. Pagar no da la ficha; se aprueba como cualquier reclamo.
- La conciliación contra Rebill (`rebill-reconciliar`) cubre también las suscripciones PRO: si el webhook falla, la firma igual pasa a PRO.

**Visibilidad que se vendía y no existía**
- Directorio por provincia: PRO primero y con sello. Muro de la portada: una firma PRO entra aunque no tenga logo curado.
- Fichas de remate: marca "Consignataria PRO". Calendario: resaltado PRO también en hoy, mañana, semana, fin de semana, mes, anteriores, en vivo y provincias (antes sólo `/remates`, y las provincias leían un flag viejo del JSON). `RematesClient` dejaba de mostrar un verificado inventado.
- Newsletter semanal: usa `getFeaturedSlugs` y el slug canónico (antes su propia regla y slugs crudos: los PRO casi nunca coincidían) y registra la campaña con el slug que lee el panel.
- MCP `find_livestock_broker`: PRO primero, marcadas `★ PRO`. `subscribe_broker_pro` describe sólo lo que existe.
- Una firma PRO no queda en noindex ni fuera del sitemap por tener pocos remates. El webhook revalida directorio y portada al activar, cancelar o fallar un cobro.
- `getFeaturedSlugs` se memoriza un minuto sólo durante el build (~1.000 páginas lo leen).
- `ai-citations` ya no cuenta `bing-organico` como IA.

**Pre-oferta operada por la firma, propuesta por firma, alta y "ver como"**
- Pre-oferta como función PRO real: la firma arma el remate, carga lotes con video (YouTube/Vimeo/Drive), publica y cierra desde la pestaña "Pre-ofertas" del panel; el interesado deja oferta y contacto en `/preofertas/f/[id]` y le llega a la firma por mail (y queda en el panel). Migración `20261017_preofertas_firma` (aplicada): `preofertas_firma`, `preofertas_firma_lotes`, columnas nuevas en `preoferta_bids`. El registro estático de El Tigre sigue igual.
- Propuesta formal por firma: `/admin/propuesta` arma el link firmado (`/propuesta/<firma>?t=…`, noindex, con "Para" y nota opcionales) y la página se imprime como PDF A4 con los datos reales de la firma y del sitio.
- `/admin/ver-como` (FIRMAS): abre el panel de cualquier firma como lo vería su dueño, con PRO, sin PRO o con su plan real (`/dashboard?como=…&vista=…`, sólo lectura), y da de alta una firma a un mail con método de verificación y mail de acceso (`/api/admin/firmas/alta`). El admin ya no se redirige desde el layout del panel sino desde la página.
- **Propuesta a pedido**: en `/consignatarias/<firma>/activar` la firma deja su mail y recibe la propuesta PRO con la marca, sus números y el link a la versión imprimible (`/api/propuesta/pedir`, `sendPropuestaPro`, copia oculta a LEAD_ALERT_TO). `PROPUESTA_SECRET` cargado en Vercel. El formulario de activación usa la lista verificada de beneficios.
- **La propuesta pasa a ser una presentación**: sección "Lo que va a ver y usar" con una función por hoja y su captura armada con los componentes reales (el calendario con los remates de la firma resaltados, el mail semanal tal como sale con su remate primero, el directorio y la respuesta del MCP, la pre-oferta, las consultas, "Quién te mira" con sus datos, Cañuelas si opera ahí, widget y QR, reporte mensual). Lo que lleva datos de terceros va con datos de ejemplo rotulados (`lib/propuesta/funciones.ts`, `propuesta/[slug]/Funciones.tsx`). El mail de la propuesta lleva a esa presentación.
- **La presentación PRO es un PDF de verdad** (`lib/pdf/propuesta`, `@react-pdf/renderer`): diapositivas A4 apaisadas con Inter embebida, generadas en el servidor (`/api/propuesta/<firma>/pdf`), iguales en cualquier máquina. Lo de la firma se dibuja con sus datos (calendario, mail semanal, directorio, QR con `qrcode`, cifras); lo del panel va como captura con datos de ejemplo (`/propuesta/capturas` + `scripts/propuesta-capturas.mjs`). Se adjunta al mail que pide la firma y lo bajan el botón de la página y `/admin/propuesta`. Reemplaza al "imprimir la página".
- **Lo que buscan en Google sobre su firma**: búsquedas de Search Console por ficha (28 y 90 días) en `gsc_fichas` (migración aplicada), cargadas por el cron semanal `gsc-fichas` (requiere `GSC_SERVICE_ACCOUNT_JSON`, ver `docs/GSC-SERVICE-ACCOUNT.md`) o por `scripts/gsc-fichas-local.mjs`. Bloque PRO en el panel, línea en el reporte mensual y diapositiva en el PDF con las búsquedas reales de la firma.
- **Tu precio contra el mercado** (casas del interior, sin dato del MAG): la firma carga los promedios de su remate por categoría del VR (con peso opcional) y el panel los compara con la banda P10/mediana/P90 de esa semana (`lib/reports/resultado-vs-mercado.ts`). También en el PDF y en la lista de beneficios.
- Fichas de firmas con canal de YouTube: el título dice "Remates en Vivo" (la gente busca "remate <marca> en vivo").
- La presentación sale también en **16:9** (`?formato=169`, para pantalla y WhatsApp); el mail de la propuesta adjunta las dos versiones.
- **Ingreso con usuario y contraseña** en `/login` (además de Google y el enlace por mail) para cuentas provisorias de firmas, y **cambiar contraseña** en "Mi plan". Primera cuenta provisoria: Reggi y Cía.
- Newsletter semanal de remates: los suscriptores de El Corredor también lo reciben (`TAMBIEN_SEMANAL`), y el envío sale en dos tandas (lunes y martes) para respetar los 100 mails/día de Resend, sin repetir destinatarios (`outreach_log` con la clave del lunes).
- Datos: la ficha de Colombo y Magliano, reclamada por Jose como prueba el 10-03, quedó liberada.
- Reporte mensual a la firma rehecho (vistas, visitas desde IA, consultas, envíos del newsletter, seguidores; `count` por firma en vez de leer sin paginar) y su workflow reactivado (1° de cada mes).
- Panel: los cuatro bloques del MAG comparten una lectura de lotes por request con páginas en paralelo, y los bloques independientes corren a la vez (de ~20 s a ~6 s medido en local).

**Copy**
- Landing (`BeneficiosPro`): ocho beneficios verdaderos; fuera la pre-oferta (piloto cerrado, operado a mano), "perfil verificado" como beneficio pago, los 6 canales de difusión (sólo el newsletter envía) y "las IAs nombran a las firmas con ficha completa". Cañuelas se ofrece "si operás ahí".
- /planes, /para-consignatarias, /para-empresas, /activar, `ActivarProForm`, JSON-LD de /planes, `/api/planes`, x402 PRO y mails (bienvenida PRO, outreach de visitas: "visitas", no "productores"): fuera "a toda la base", "No es una demo", "Pronto, tu CRM", "soporte prioritario", "hasta 50 remates/mes".
- Pre-ofertas sale del menú (la página dice que no hay ninguna abierta).

## [1.227.0] — 2026-10-17

### Seguridad de reclamos y datos, mails que no se pierden y un solo menú

Revisión del 17-10-2026 (código, prolijidad del repo y navegabilidad). El repo sigue
público por decisión de Jose; la guía paga no se toca.

**Reclamos de ficha** (admin de consignatarias, admin de frigoríficos y auto-aprobación,
todo en `src/lib/claims/aprobar.ts`):
- El rol de dueño **nunca baja a un admin**; la búsqueda del usuario existente pagina
  (antes, más allá de los primeros 50, no lo encontraba).
- Mails normalizados al guardar (validador) y comparados con `mismoEmail` en las 8 rutas
  del dueño: un reclamo con mayúsculas dejaba al dueño afuera de su ficha.
- Orden: primero la ficha (revisando el error), después el reclamo aprobado. Una ficha
  con otro titular no se pisa (409).
- Aprobar a mano **exige indicar cómo se verificó la identidad** (selector en /admin y la API).
- El sello público "VERIFICADO" de un frigorífico exige además **SENASA vigente**: Riestra
  ya no muestra el sello al lado de "habilitación no encontrada", sin tocar su acceso.

**Datos:**
- La edición de ficha devuelve solo los campos públicos (no `notas_internas`, `email_ruteo`).
- `mi_consignataria()` (RPC) para el panel en el navegador; `claimed_by_email` deja de ser
  legible con la clave pública (migraciones 20261017_*).
- Constancias de habilitación a un bucket **privado** con nombre no adivinable.
- Baja del newsletter firmada con HMAC (`lib/newsletter/baja.ts`); sin token se acepta y
  se marca `sin_token` hasta que los mails viejos dejen de circular.
- `docs/strategy/` sale del índice (el `.gitignore` ya lo pedía); se redacta el mail de un
  cliente de la API en docs.

**Mails:** todo `emails.send` pasa por `waitUntil` y registra el rechazo en `ops_events`
(de 62 envíos, 19 no esperaban respuesta y Vercel podía cortarlos).

**Navegación:** `src/lib/nav.ts` es el único menú — Precios · Vender y comprar · Remates ·
Directorio · Campos · Para empresas — para la portada, el terminal y el teléfono (antes eran
tres menús distintos). Nueva `/para-empresas` (firma · datos/API · institucional). Guías,
glosario y El Corredor en el footer. El desplegable abre con clic (el `onFocus` lo cerraba).

**Build:** sin avisos — estrella del OG en SVG (la fuente no tenía el glifo), config de
`twitter-image` escrita en el archivo, variables sin uso fuera. `/api/consignatarias/[slug]/videos`
pedía una columna que no existía.

**Limpieza (rama limpieza-y-producto):** fuera las carpetas `debug-*`, `geo-audit-*`,
`traffic-audit-*`, `skills/` y 15 componentes sin uso; 12 workflows pasan a pnpm; los e2e
vuelven a correr (`@playwright/test`); `/vender-ahora` redirige a `/mercado/vender-ahora`;
`/frigorificos` dice "866 de 1.119" y "Ciclo" en todos lados; `/lotes` sin contradicción.

## [1.226.0] — 2026-10-17

### Landing nueva: PRO Consignataria como producto principal, en un lienzo estilo Figma

Decisión de Jose: la home vende PRO Consignataria primero y reparte hacia todo el sitio.
Contexto: la home recibe ~4 % de las sesiones (297 entradas en 30 días, GA4); el tráfico
entra por arrendamiento, frigoríficos y guías. La home es vidriera para las firmas y mapa.

- **Lenguaje "lienzo"** (globals.css, sección LIENZO): grilla de puntos, frames con su
  nombre y manijas de selección al pasar el mouse, cursores multijugador en el hero.
  Todo con tokens, en los dos temas, con `prefers-reduced-motion`.
- **Hero PRO** (`landing/lienzo/HeroPro`): la promesa + cómo se ve la firma en Google, en
  el directorio y en la respuesta de una IA ("Tu Consignataria" es un marcador).
- **Alcance** (`AlcanceGoogle`): 1.078.731 impresiones en Google (6-mar → 14-oct-2026,
  Search Console) con la serie mensual; clics, visitas 30 días (GA4) y visitas desde IAs.
  El dato vive en `src/lib/data/alcance-google.ts` (se actualiza a mano con gsc-historico).
- **Beneficios PRO** (`BeneficiosPro`): siete frames — directorio, remates destacados,
  difusión auditada (canales de lib/promotion), IAs (firmas citadas reales, ai_referrals),
  pre-oferta, analytics, landing + QR — y debajo **el CTA de PRO grande y centrado**
  (precio, lo que incluye, Activar PRO / Reservar reunión), no un cuadrito al costado.
- Hero: el primer botón es **Acceder al Terminal** (/overview); "Ver los beneficios" segundo.
- **Todo el sitio** (`MapaDelSitio`): 31 secciones en 6 páginas tipo Figma, con su dato del
  día. Todas las rutas verificadas; los paneles ocultos quedan en el HTML (enlazado interno).
- Se conservan: cinta de mercado, valuador del productor (#valuar), buscador + mapa, guía
  paga, calendario sanitario, muro de logos, FAQ (+ pregunta PRO) y newsletter.
- Salen: hero del productor (LiveHero), "Cómo funciona", bloques MCP y El Corredor, "Qué hay
  adentro" y el CTA a /overview (todos quedan como frames del mapa del sitio).
- El `title`/`description` de la home no cambian (SEO de "precio de la hacienda").

## [1.225.0] — 2026-10-17

### Landing: la Res. 201/2026 en el calendario sanitario y el tema claro legible

**Sanidad en la home.** La banda `CalendarioSanitario` suma, arriba del calendario, el
cambio 2027: desde el 1/1/2027 el productor elige el veterinario que vacuna (Res. SENASA
201/2026), con el plazo de la Disp. DNSA 27/2026 (15/10–15/12/2026) y enlace a
`/sanidad#vacunador-2027`.

**Tema claro.** Barrido visual de la landing (captura de página completa en los dos temas):
- Muro de consignatarias: los logos se forzaban a blanco con `filter` sobre tiles que en
  claro son blancos — eran invisibles. En claro van en tinta (`brightness(0)`), los que
  traen fondo propio con `mix-blend-multiply`, tiles en panel blanco y grilla visible.
- Mapa de cobertura: las provincias sin remates eran negras macizas; ahora gris claro, y
  el contorno de la activa en el azul de acento (no el ámbar del oscuro).
- "¿Querés estar acá?", bloque MCP, El Corredor, botón del nav: celestes del oscuro
  (`sky-300/400`, texto blanco sobre celeste) pasan al acento azul con contraste.
- Semáforo de venta: el color de zona va inline; en claro baja a emerald/amber-700.
- Calendario mensual (también en `/sanidad`): verdes `-200/-300` ilegibles → `-700/-800`.
- Chips de ícono `bg-zinc-100` (hueso en oscuro, negro en claro) → panel con borde.
- `ProBadge`: celeste pálido → acento en claro.

Todo con la variante `claro:` — el tema oscuro queda igual, sin hex nuevos.

## [1.224.0] — 2026-10-17

### /sanidad: la Res. SENASA 201/2026 y su reglamentación (Disp. DNSA 27/2026)

La 201/2026 figuraba como "anunciada para 2027, verificar vigencia" con un link genérico al
digesto. Ahora está citada con su texto oficial (B.O. 13/03/2026, rige desde el 1/1/2027,
deroga la Res. 368/2011) y con la Disp. DNSA 27/2026 (B.O. 15/10/2026), que fija el plazo.

- Bloque nuevo `#vacunador-2027` (`VACUNADOR_2027` en `src/lib/data/senasa-sanidad.ts`):
  el plazo para elegir veterinario de la 1ra campaña 2027 (15/10–15/12/2026, ambos
  inclusive), qué pasa si no se elige (sigue el Ente Sanitario), cómo se elige
  (SIGTrámites, el VPA acepta), qué exige al veterinario (acreditación aftosa +
  brucelosis, cadena de frío, carga en SIGSA a 7 días), cómo se cambia, y los
  depósitos de frío (inscripción, reserva del 10 %, retiro 24 h antes).
- Fichas de aftosa y brucelosis actualizadas; fuente nueva `aftosa_2027_reglamento`.
- Dos preguntas frecuentes nuevas (van al FAQ visible y al JSON-LD).
- El MCP (`animal_health_plan`) toma el texto nuevo de la ficha sin cambios de tool.

## [Sin versión] — 2026-10-04 → 2026-10-16

### Lo que entró a main sin entrada propia (reconstruido del historial el 19-10-2026)

Entre la 1.223.0 y la 1.224.0 se mergearon ~50 commits directo a main sin subir la versión. Se documentan acá, agrupados, para que el CHANGELOG vuelva a ser el historial completo. El detalle de cada cambio está en el mensaje de su commit.

**Lotes de hacienda (`/lotes`)**
- Vidriera con los lotes que deCampoaCampo publica en sus dos páginas públicas (JSON-LD `Product`, catálogo acumulativo, sin recorrer el rango de sku) y una referencia propia por lote: la mediana del VR por categoría y peso (`A_CATEGORIA_VR`; vaca preñada → VACA, terneros sin referencia a propósito).
- Oferta por lote con + y − desde la referencia; las fotos reales se sirven desde el aviso (apagables con `MOSTRAR_FOTOS`), con el glifo de marca de respaldo.
- La vidriera arranca con la oferta propia: `producer_leads` de venta anonimizados (`scripts/lotes-propios.mjs`, sin nombre, contacto ni precio pedido), con un piso de 10 cabezas.

**Leads y frigoríficos**
- Calificación comercial (menos de 40 cabezas = chico, 40+ se trabaja, 300+ pro; sin cabezas = sin datos, se pregunta) y digest diario de lo que quedó sin responder.
- CUIT (con dígito verificador) y razón social obligatorios para ofrecer hacienda; la consulta a la planta queda separada de la operación (`contactar_frigorifico`).
- Contacto relevado de las plantas en `email_ruteo` / `telefono_ruteo` / `notas_internas`, nunca en los campos que se publican. Se suman los contactos declarados en SENASA APS2 (104 de 132 plantas).
- Estado de habilitación por rubro (APS2), con reintento por razón social cuando el número no identifica: 60 → 132 plantas verificadas y cero cruces errados. Las plantas que no operan o no faenan bovinos no muestran el formulario de venta ni reciben derivaciones (Vicentin Faenas, cerrada desde 2017).

**Pagos y mails**
- El webhook de Rebill rechazaba todas las firmas desde que existe: nadie que pagó recibió lo comprado. Ahora se prueban los esquemas de firma conocidos y corre una **reconciliación contra la API de Rebill cada 10 minutos**.
- `resend.emails.send()` no lanza cuando la API rechaza: 38 de 45 envíos ignoraban el `error`, incluidos los de entrega de compras. Corregido.
- Las respuestas a `hola@consignatarias.com` (sin buzón) ahora van a `agro@memola.com.ar` (`REPLY_TO`).

**El Corredor**
- Generador nuevo y reemplazo de la edición de septiembre: el indicador de hembras sumaba 2 de las 8 categorías del MAG (32 % contra 60,1 % real) y recomendaba "retener vientres" en plena liquidación. El pipeline mensual ya publica el generador nuevo y no sigue si el PDF falla.
- Página de lo que se pagó fuera de Cañuelas (SIO Carnes, agregado oficial, no microdato).
- **El Corredor Semanal** pasa a US$ 33/mes, anclado en dólares y cobrado en pesos al blue (ARS 51.000/mes; el anual de US$ 340 todavía no tiene camino de cobro propio).

**MCP (v1.6 → v1.7)**
- v1.6: `price_seasonality` (estacionalidad del INMAG en dólares) y `farmland_yield` (renta del campo, también agrícola). v1.7: `international_price_gap` (novillo contra EE. UU., Uruguay y Australia en US$/kg vivo).
- `consignatarias_band`: la Banda Consignatarias (P10–P90 de la semana) con nombre propio.
- Nombres de tools en inglés con descripciones bilingües, y los nombres viejos en castellano como alias.
- `serverInfo` con título y `websiteUrl`.
- Enumeración del directorio abierta: quien barría era MCP-Bench. La consulta por provincia sola ya es válida.
- `farmland_yield` usaba la producción y no el canon: el rendimiento salía unas 3 veces inflado.
- **Citabilidad**: cada respuesta cierra con la cita ya redactada, y el Dataset de `/mercado/inmag` lleva `citation`, `creditText` y `usageInfo`.

**Rendimiento y mantenimiento**
- `/remates` deja de mandar al navegador los remates pasados (First Load JS de 250 a 197 kB). Cuatro arreglos del informe de PageSpeed: badge PRO compuesto en GPU y `browserslist`, entre otros.
- Next 15.5.24 → 15.5.27; overrides de pnpm para dependencias transitivas vulnerables (quedan 5 sin parche disponible).
- Vercel construye menos: no construye por `reports/**` ni `.github/**`, el refresco se dispara una vez por día y no hay previews de dependabot.
- El link "Ver tu perfil" en la aprobación de reclamos de frigoríficos llevaba a un 404.

## [1.223.0] — 2026-10-03

### De-gateo: el MCP deja de cobrar la consulta y pasa a cobrar la descarga

Decisión de Jose con la medición de 89 días en la mano. El techo de profundidad, puesto el
31-ago, **tocó 22 llamadas de 11.231 (0,2 %), y las 22 fueron de 4 orígenes que son escáneres
de directorios**. La serie de dispersión, gateada a 30 días: **nadie pidió nunca más de la
ventana gratis, ni una vez**. El cupo de valuaciones rechazó 44 llamadas en 4 ventanas IP-día
y ninguna se convirtió en un pago x402 — de hecho **x402 no registra un solo intento de pago**
desde que existe, con la plomería encendida y cotizando bien en producción.

Lo que la misma medición mostró del otro lado: de las 11.231 llamadas a tools, el **98,2 % es
anónimo**, y los clientes identificables son `agentstatus-probe`, `honestas-mcp-scanner`,
`audit-probe`, `mcpbeat`, `glimind`. El uso de agentes reales es de un dígito en tres meses
(`claude-code` 7, `claude-ai` 2). **No hay demanda a la que cobrarle: hay un catálogo que
nos auditan.** Un techo que no defiende nada y sí nos saca de las citas, se saca.

**Qué queda abierto ahora:** las 24 tools, a cualquier profundidad y sin cupo. `get_inmag_historico`
devuelve el análisis de cualquier ventana desde 2015-01-05; `get_vr_historico`, la serie completa
de la banda; `valuar_tropa` y `valuar_arrendamiento_campo`, sin tope diario.

**Qué se sigue cobrando, y es lo único:** la **descarga masiva fila por fila** (`/api/x402/*` y
los exports Enterprise) y la **redistribución** (`/licencia-datos`). Es la frontera correcta y es
la que usa el sector: NYSE cobra US$1.000/mes por redistribuir contra US$50 el asiento individual.
Protege el activo que sí es nuestro —la serie empalmada Liniers→MAG desde 2015 y la banda VR—
sin cobrarle a quien solo quiere citarnos. `aplicarTecho()` queda en `src/lib/inmag-historico.ts`
porque el endpoint pago lo sigue usando.

**Los cupos de ESCRITURA no se tocaron**: `crear_alerta_precio` (3 activas por origen, 10 por día)
y `quiero_comprar` (5 por día) crean filas y mandan mail. De-gatear la lectura no es abrir el spam.

**Y de paso, el server dejó de mentir su versión.** `serverInfo` devolvía `1.0.0` mientras el
registry publicaba 1.4.0: para cualquiera que evaluara el server sin conectarse, **nada de lo
construido entre julio y hoy existía** — ni la banda de dispersión, ni el valor de la hectárea en
52 zonas, ni la sanidad con resolución citada. Ahora los cuatro números son el mismo (1.5.0) y
`server-card.json`, congelado en 18 tools, quedó con las 24 reales y con la nota de acceso al día.
Las cinco superficies van sincronizadas en el mismo commit (route, `/mcp`, llms.txt, llms-full.txt,
manifiestos) y `mcp-doctrina.test.ts` cambió de doctrina: seis tests fijan que no haya techo ni
cupo, que la key inválida siga siendo error y que la frontera del bulk no desaparezca de la copia.

Suite: 48 archivos, 513 tests en verde.

## [1.222.0] — 2026-10-03

### Arreglos de la auditoría SEO, revisión de GA4 y Search Console

Re-rastreo de las 3.013 URLs del sitemap, sobre un build local, antes y después:

| Métrica | Antes | Después |
|---|---|---|
| URLs que no devuelven 200 | 1 | 0 |
| Canonical ausente o equivocado | 73 | 0 |
| Titles duplicados | 93 (456 URLs) | 2 (4 URLs: remates duplicados por el scraper) |
| Páginas sin H1 o con más de uno | 5 | 0 |
| Metadata servida dentro del `<body>` | 1.120 | 0 |
| Enlaces internos rotos | 6 | 0 |
| Páginas huérfanas | 808 | 3 |
| Titles de más de 65 caracteres | 1.412 | 460 |
| Sin og:image | 505 | 28 |
| `lastmod` = día del build | 1.220 | 702 |
| HTML de `/remates/mes/*` · `/remates/en-vivo` | 1,2 MB · 1,5 MB | 384 KB · 490 KB |

- **Indexación:**
  - fuera el canonical heredado del layout raíz y el `loading.tsx` de la raíz (escondía
    el contenido detrás de "Cargando…");
  - `htmlLimitedBots`: la metadata vuelve al `<head>`;
  - robots deja rastrear `/_next/` y `/go/` y suma los bots de búsqueda de IA;
  - umbrales de noindex compartidos con el sitemap (`src/lib/seo/indexacion.ts`);
  - `lastmod` honesto;
  - title template `'%s | Consignatarias'`.
- **Datos estructurados** (`src/lib/seo/schemas.ts`):
  - FAQ siempre visibles (`FaqList`);
  - fuera Product/Offer y QAPage;
  - Dataset con la licencia propia;
  - un Event por ficha, en modo mixto cuando hay stream;
  - Organization con `@id`;
  - breadcrumbs sin duplicados.
- **Contenido:**
  - el ternero rotulado como estimación (también en `/precios.json`);
  - `/valuar-hacienda`;
  - `/quienes-somos` reescrita;
  - titles con el dato del día en home, `/vr`, INMAG y arrendamiento;
  - el logo lleva a `/`.
- **Enlazado:**
  - fichas de remate enlazadas desde todos los listados (`src/lib/remate-slug.ts`,
    `src/lib/remates-enlaces.ts`);
  - `ProvinceCluster` cruza precios × provincia y mercado en origen;
  - las plazas de provincia, sin tope;
  - páginas por calidad enlazadas desde `/precios/[categoria]`;
  - sin enlaces a provincias sin página;
  - Paywall directo a `/planes`.
- **Rendimiento:**
  - fichas de frigorífico estáticas (ISR diario);
  - datos de pulso y spread desde el server;
  - filas livianas (`RemateFila`) en los meses;
  - `/remates/en-vivo` muestra solo la semana que viene.
- **IndexNow:** clave en `public/` y aviso al final de `scrape-auctions.yml`
  (`scripts/indexnow-ping.mjs`), para Bing y otros buscadores.
- **GA4 y GSC:**
  - gtag en `afterInteractive`: con `lazyOnload`, GA4 contaba 42 % de celular contra
    58 % en GSC;
  - checkout PRO con su slug y precio;
  - `/api/track/event` devuelve 503 si no guarda;
  - `gsc-report` baja consulta × página (para detectar canibalización);
  - histórico de GSC semanal programado;
  - tracking-plan con los 20 eventos que faltaban.
- **Precio de PRO en los avisos:** `ProUpgradePrompt`, `Paywall`, `SeasonalityView` y
  `ProHighlights` decían "ARS $7.900" (el PRO Usuario retirado) y mandaban a `/planes`.
  Ahora toman el precio de `PRO_ABIERTO` y llevan a `/pro`, donde se activa. `/cuenta` sigue
  mostrando 7.900 a quien tiene el PRO Usuario viejo, que es lo que paga.
- Incluye los PR #52 (escape de `</script>` en JSON-LD) y #53 (README y auditoría).

## [1.221.1] — 2026-10-03

### README al día y auditoría SEO integral

- **README** actualizado:
  - la promesa (Valor de Referencia, `/vr`) y Mi Ganado valuado contra la banda;
  - `/remates` y `/consignatarias` como quedaron tras el rediseño;
  - el tema claro con botón al oscuro;
  - MCP con 24 tools (registry v1.4.0);
  - para developers: temas por variables CSS, guardarraíl de hex e imágenes `-claro`;
  - pie en v1.221.0.
- **Auditoría SEO** en [`docs/SEO-AUDITORIA-2026-10-03.md`](docs/SEO-AUDITORIA-2026-10-03.md).
  - Alcance: un build completo, rastreo de las 3.159 URLs del sitemap y revisión del
    código en tres frentes (indexación, datos estructurados, contenido y enlazado).
  - Los hallazgos van priorizados, con un plan de tres etapas.
  - El hallazgo de seguridad (JSON-LD sin escapar `</script>`) se arregló aparte, en
    el PR #52.

## [1.221.0] — 2026-10-03

### Imágenes de marca con variante para el tema claro

La identidad v2.0 se dibujó para el terminal oscuro: xilografías en blanco sobre negro,
renders nocturnos, íconos mono blancos y logos de IA blancos. Sobre la página blanca eso
quedaba como manchas negras, o directamente no se veía. Ahora **cada imagen de
`public/marca/` tiene su variante `-claro`** (125 archivos) y el sitio muestra la del
tema activo.

- **`scripts/marca-variantes-claro.sh`** (ImageMagick, idempotente, unos 10 s) las
  regenera todas. Hay un tratamiento por familia, elegido mirando hojas de contacto:
  - **tinta**: invierte solo la luminosidad (canal L de Lab). Blanco sobre negro pasa
    a tinta sobre papel y el acento cielo queda azul. Se aplica a xilografías
    (`ilus/`), patrones, infografías (`educativas/`), íconos y glifos mono, y logos
    de IA.
  - **niebla**: para los renders 3D nocturnos (`renders/`, `features/`, `hero-pampa`).
    Invertirlos los volvía un negativo de foto, así que se aclaran con más luz,
    menos saturación y un velo del color de la página.
  - **acento**: íconos y glifos COLOR. El negro ya sirve sobre blanco; el cielo
    `#38bdf8` (2:1 sobre blanco) pasa al azul del tema claro.
  - **`martillazo-claro.svg`**: se cambian los hex y el fondo queda transparente.
  - Las variantes usan la misma calidad JPEG que el original.
- **`<ImagenTema>`**, con `ImageTema` (next/image) y `PictureTema` (`<picture>`), en
  `src/components/ui/ImagenTema.tsx`.
  - Pone las dos imágenes en el HTML y CSS oculta la que no corresponde (`.solo-claro`
    / `.solo-oscuro`, por `<html data-theme>`), sin JS y sin parpadeo.
  - Van con `loading="lazy"`, y una imagen lazy oculta no se descarga: cada visitante
    baja solo las de su tema. Verificado con Playwright: en claro, 26 claras y 0
    oscuras; en oscuro, 26 oscuras y solo la cabecera clara, que es prioritaria.
  - Sin variante conocida (logos de consignatarias, flyers) es un `<img>` común.
- 66 imágenes migradas en 54 archivos: home, `/mcp`, `/quienes-somos`, `/login`,
  `/mercado/*`, `/informes/*`, `/para-consignatarias/*`, estados vacíos, onboarding y
  dashboard.
- `srcClaro()` (`src/lib/ui/marca-claro.ts`), con test. El test también **falla si una
  imagen de marca no tiene su `-claro`** en disco: si se agrega una, hay que correr el
  script.
- De paso, en claro: la franja "Funciona con tu asistente" de `/mcp` perdía su banda
  gris, y la tarjeta de `/login` era negra fija. Las dos pasan a `terminal-panel` con
  la variante `claro:`, así que el oscuro no cambia.
- **No se tocan**, porque no tienen `<html data-theme>` o no son nuestras: imágenes
  OG, favicons, isotipos de mail, tapas de El Corredor, logos de consignatarias y el
  flyer promocional.

## [1.220.0] — 2026-10-03

### Remates y directorio rediseñados para el productor

Partimos de una pregunta: ¿qué hace un productor de 40 años, poco amigo de la tecnología, cuando
entra desde el celular? Busca **qué remates hay, cuándo y dónde**, o **una firma**. Las dos páginas
anteponían otras cosas: el aviso de una guía para *abrir* una consignataria, un título largo de SEO
con dos párrafos de relleno, franjas de estadísticas y un listado con siglas ("ESPEC", "SRC WA",
"PROX", "REPROD"). El cambio de estructura aplica a los dos temas; los colores siguen por tokens.

**`/remates`**
- Arriba solo un título ("Remates de hacienda"), una línea que dice qué es y la cuenta regresiva
  del próximo remate.
- Pestañas grandes: "Hoy", "Próximos", "Anteriores", con el conteo al lado. Botón "Se transmiten en
  vivo". Buscador ancho y listas "Todas las provincias" / "Todos los tipos", con 44px de alto para
  el dedo. "Más filtros" y "Agregar a mi calendario" (PRO) quedan en segundo plano.
- La lista va **agrupada por día** ("Hoy · sábado 3 de octubre", "Mañana · …"), con el encabezado
  fijo al hacer scroll. Cada remate es una tarjeta:
  - la hora grande, el nombre de la firma, "Localidad, Provincia";
  - "Tipo · Categoría · ~N cabezas", escrito en palabras;
  - botones con nombre: "Ver transmisión", "Ver catálogo", "Compartir por WhatsApp".
    "Estuve" solo aparece el día del remate o después.
- Fuera: el encabezado "REMATES — Cronograma…", la franja de estadísticas, la leyenda de siglas,
  el sello de fuente (WEB/CACG), los códigos de categoría y las localidades de remitentes. También
  el estado "Programado"/"Finalizado" en cada fila, que ya lo dice el grupo del día.
- "+ AGREGAR" pasa al pie, como "¿Falta un remate o hay un dato mal? Avisanos".
- Los accesos por momento, provincia y tipo, y el newsletter, bajan al pie. Siguen enlazados para
  Google y se suman "Mañana" y "Fin de semana".

**`/consignatarias`**
- Sale el banner de la guía premium de arriba de todo. La oferta sigue al pie (`OfrecerGuia`).
- Título "Consignatarias de hacienda" y una línea. El texto SEO baja a "Sobre este directorio".
- Buscador grande, orden por lista desplegable (default: "Con remates próximos") y provincias como
  enlaces indexables. En el celular las provincias van en una fila que se desliza de costado.
- Tarjetas con:
  - el logo y el nombre completo (sin cortar);
  - "Provincia, Provincia y N más" y "N remates próximos" en verde;
  - "Remates de invernada, cría…".

**Texto para personas**
- `nombrePropio()` y `provinciaNombre()` en `src/lib/ui/tokens.ts`, con test. Pasan los datos que
  vienen en MAYÚSCULAS ("ILDARRAZ HNOS. S.A.", "CHAJARI", "ENTRE RIOS") a "Ildarraz Hnos. S.A.",
  "Chajari", "Entre Ríos". Respetan siglas societarias y lo que ya viene con minúsculas.
- El filtro de provincia ignora los 42 remates sin provincia cargada: generaban una opción vacía y
  el desplegable se veía en blanco.

## [1.219.0] — 2026-10-03

### Tema claro — lenguaje propio (sin tipografía de terminal) + fix del celular

El claro dejaba ver que era la terminal oscura con los colores invertidos: mono en
todo el texto, mayúsculas espaciadas, esquinas de 2px y paneles chatos sobre blanco.
Ahora cada tema tiene su lenguaje; **el oscuro no cambia** (verificado con capturas
lado a lado, escritorio y Pixel 7).

- **Tipografía por tema.** `font-terminal` y `font-mono` leen `--font-ui`: Inter en
  claro, el stack mono de siempre en oscuro. El código real (`pre`, `code`, `kbd`,
  `samp`) usa `--font-code`, que es mono en los dos.
- **Mayúsculas y tracking.** En claro, `.uppercase` no transforma el texto, y
  `tracking-wide/wider/widest` leen `--tracking-*`, más cerrados en una sans.
  - Excepción: los títulos de panel (`.terminal-panel-header`) pasan a **rótulo**
    (12px, peso 600, gris, versalitas). Su `h2`/`.section-heading`/`.text-label`
    heredan ese estilo, porque muchos están escritos en MAYÚSCULAS en el código y
    en negrita grande gritaban.
  - Tablas, tags, botones y nav sin versalitas.
- **Superficies.** En claro, fondo gris muy claro (`--t-bg` 245 246 248) con paneles
  blancos, `--radius-ui` de 10px y `--shadow-panel` sutil; los controles usan
  `--radius-ctl` de 6px. En oscuro: 2px y sin sombra, como siempre.
- **Header.** Etiquetas del nav en minúscula ("Valor", "Mercado"…; el oscuro las sigue
  mostrando en mayúsculas vía `uppercase`), 56px de alto, ítem activo con fondo de
  acento suave, sin separadores `|`/`/` ni reloj.
- **Variantes de Tailwind `claro:` y `oscuro:`** (plugin en `tailwind.config.js`). El
  tema vive en `<html data-theme>`, así que el `dark:` de Tailwind no aplica. Sirven
  para lo que difiere entre temas; los colores ya invierten solos vía tokens.
- **Celular (antes PR #48).** En Android con el teléfono en modo oscuro, Chrome y
  Samsung Internet oscurecían el claro: se agrega `color-scheme: only light` (CSS +
  meta) y `theme-color` sincronizado con el tema. También se corrigen el banner de
  cookies, que era negro fijo, y el isotipo de la home, que desaparecía.
- Incluye la Fase 3 parcial y la Fase 4 (antes PR #47, ver 1.218.0).

**Pendiente:** el rediseño por plantilla (home, listado de remates, directorio, fichas)
siguiendo la maqueta. Las tablas densas todavía usan siglas de terminal ("ESPEC",
"SRC WA"), que piden su propio componente.

## [1.218.0] — 2026-10-03

### Tema claro — Fase 3 (barrido visual) y Fase 4 (guardarraíl)

Continuación de v1.217.0 ([`docs/PLAN-TEMA-WHITE.md`](docs/PLAN-TEMA-WHITE.md)).

- **La isla oscura no era solo la home.** El fix de v1.217.0 (post-release, commit
  `9cef51f1`) corrigió `src/app/page.tsx`; el mismo patrón — un velo
  `bg-gradient-to-r from-[#09090b] via-[#09090b]/80 to-[#09090b]/25` sobre la foto de
  cabecera, con el texto ya temático (`text-zinc-100`/`text-zinc-400`) — se repetía
  **tal cual, copiado**, en otras 15 plantillas: `/consignatarias`, `/el-oraculo`,
  `/enterprise`, `/quienes-somos`, `/exportar`, `/mercado/pulso`, `/mercado/internacional`,
  `/mercado/arrendamiento`, `/mercado` (cliente), `/mercado/novillo-historico`,
  `/mercado/inmag`, `/login`, `/dte`, `/mcp`, `/remates/expo-rural-mercedes` y el pie
  móvil de `MuroEnVivo`. En claro, el velo se quedaba negro (hex fijo) mientras el texto
  sí invertía a casi-negro — título ilegible, texto-sobre-texto. Las 16 pasan a
  `zinc-950`, que es el mismo `#09090b` en oscuro (cero cambio ahí) e invierte
  correctamente en claro. Verificado con Playwright antes/después en `/consignatarias`.
- **Guardarraíl (Fase 4):** `scripts/check-no-hardcoded-hex.mjs`, nuevo, parte de
  `pnpm check`. Es un *ratchet* contra los 25 hex exactos de los tokens (zinc, terminal.*,
  semánticos oscuro y claro) — falla si aparece un archivo nuevo con alguno, o si sube
  el conteo en uno de los 65 ya heredados (`scripts/hardcoded-hex-baseline.json`); nunca
  si baja. Mails, imágenes OG/favicons y badges/widgets para terceros quedan exentos
  (no tienen `<html data-theme>`).
- **Barrido visual:** se recorrieron con Playwright (claro y oscuro) las 15 plantillas
  del plan — home, mercado, arrendamiento, precios por categoría, remates (listado y
  ficha), consignatarias (listado y ficha), frigoríficos (listado y vista provincial),
  campos, guías, informes, planes, cuenta y admin. El listado de remates, el directorio
  de frigoríficos y el de consignatarias (ya con el fix de arriba) quedan prolijos en
  los dos temas, sin un solo fondo oscuro hardcodeado visible.

**Lo que impidió terminar el barrido al 100%:** este entorno de verificación no tiene
credenciales reales de Supabase (`NEXT_PUBLIC_SUPABASE_URL`/`ANON_KEY`/service-role) —
`src/middleware.ts` crea un cliente de Supabase sin guard para TODO el tráfico que
matchea su `matcher` (incluye `/consignatarias/:slug`, `/remates/:slug`, todo `/api/*`),
y revienta con "Your project's URL and Key are required...". Es anterior a este PR, no
lo toca, y no es arreglable sin credenciales reales — confirmado con el stack trace
exacto apuntando a `middleware.ts:135`. Bloqueó la verificación visual en vivo de
`/mercado`, `/mercado/arrendamiento`, `/precios/[categoria]`, las fichas de remate y
consignataria, `/campos`, `/guías`, `/informes`, `/planes`, `/cuenta` y `/admin` en este
sandbox — sí se revisó su código fuente (sin el patrón `#09090b` ni `text-white` fuera
de lugar) y el `pnpm build` (SSG) los generó sin error. Pendiente: confirmarlos a ojo
en un entorno con credenciales (o en el preview de Vercel, que sí las tiene).

Fase 3 queda sin terminar: faltan las fichas de consignataria/remate/frigorífico y las
páginas de cuenta/admin a ojo (bloqueadas arriba), y los paneles con hex a propósito
(`SubscribeModal`, `/mcp` endpoint box, el nav/hero no migrado de la home) siguen sin
tocar — ver v1.217.0. Fase 4 completa pero como ratchet, no como estado final: los 65
archivos heredados siguen pendientes de migrar a tokens cuando se toquen por otro motivo.

## [1.217.0] — 2026-10-02

### Tema claro por defecto

Fases 1 y 2 de [`docs/PLAN-TEMA-WHITE.md`](docs/PLAN-TEMA-WHITE.md): el sitio abre en
claro, con un botón en el header para pasar al terminal oscuro de siempre. La elección
se recuerda en el navegador (`localStorage`, sin cookie) y un script inline en el
`<head>` la aplica antes de pintar — no hay flash para quien eligió oscuro.

- **La inversión, no la reescritura.** `zinc` deja de ser hex fijo y pasa a leer
  variables CSS (`src/app/globals.css`): `:root` (claro, default) trae la rampa
  **invertida** (50↔950, 100↔900, …, 500 self), `[data-theme="dark"]` trae los hex de
  siempre, sin tocar un componente. Mismo mecanismo para `terminal.bg/panel/border`
  (blanco puro `#ffffff` en claro) y para los semánticos.
- **Contraste del acento.** El cielo `sky-400` sobre blanco da ~1,9:1 — ilegible.
  En claro el acento baja a `blue-700` (`#1d4ed8`, ≥4,5:1), y `positive`/`negative`
  a su `-600`. Extendimos el mismo criterio a `warning`/`live`/`accent-bright`, que
  el plan no nombraba pero tenían el mismo problema de contraste.
- **`text-white` → `text-ink`.** El texto fuerte sobre superficies temáticas
  (terminal-panel/zinc) pasa a un token nuevo que sí invierte (casi negro en claro);
  se dejó literal donde el fondo NO es temático (WhatsApp, reproductores de video,
  scrims de modal, badges sólidos) — se audita uno por uno, no hay regla mecánica.
- **Charts y SVG.** `SEMANTIC_HEX` (`src/lib/ui/tokens.ts`) deja de ser hex y pasa a
  `rgb(var(--tono))`; como los SVG de `lib/charts/svg.ts` se inyectan inline, heredan
  la cascada de la página y se repintan solos según `data-theme`, sin JS, incluso en
  páginas SSG.
- **Botón de cambio** (`src/components/ThemeToggle.tsx`) en el header del terminal y
  en el nav de la home. Sin librerías de temas — tres líneas de `localStorage` +
  atributo `data-theme` en `<html>`.

**Lo que quedó afuera (Fase 3, barrido visual):** las imágenes (logos, isotipo,
hero-pampa, íconos con fondo oscuro) no se tocaron. Varias piezas con hex arbitrarios
en vez de tokens (el nav/hero de la home, el modal de `SubscribeModal`, paneles
`bg-[#0b0b0e]`) quedan visualmente oscuras en claro — funcionan, no quedaron prolijas.
Las sombras/glows decorativos (`glow-white`, `glow-bar`) no se revisaron.

## [1.216.0] — 2026-09-30

### Las fallas que salían en verde

Auditoría de CI/CD, crons y circuitos. Nada de esto se veía desde afuera.

- **El Valor de Referencia estaba congelado hacía 9 días y el workflow figuraba en
  verde.** El job `compute-vr-bandas` falló 4 de las últimas 5 corridas, tapado por un
  `continue-on-error: true` puesto para proteger la ingesta — pero es un job aparte que
  corre DESPUÉS, así que lo único que compraba era silencio. Causa: `npm i <paquete>
  --no-save` sobre un árbol pnpm (`Cannot read properties of null (reading 'edgesOut')`),
  el mismo bug ya diagnosticado y curado en `demanda-fichas.yml` el 18-sep. Rescata el
  trabajo de la rama `claude/fix-vr-bandas-cron`, que tenía el arreglo y nunca abrió PR.
- **La misma bomba estaba armada en otros dos workflows**: `gsc-indexacion.yml` (diario) y
  `gsc-historico.yml`. No habían explotado por suerte, no por diseño.
- **Cuatro workflows de `disabled/` conservaban su `schedule:` sin comentar.** Hoy son
  inertes porque GitHub no lee subcarpetas, pero la única barrera entre 106 correos a
  firmas y nada era la ubicación de un archivo: un `git mv` los reactivaba con su horario
  intacto. Quedan comentados, como los otros tres del directorio.
- **La página que le vende PRO a las consignatarias contaba de una tabla muerta.** La
  tabla `remates` quedó en 36 filas el 9-mar-2026; el sitio corre sobre `remates.json`
  (1.110). A la firma que estamos por cobrarle le mostrábamos una plataforma 30 veces más
  chica. El fallback era `?? 62`, un número que no salía de ningún lado.
- **`package.json` quedó cinco releases atrás** (decía 1.211.0 con el CHANGELOG en 1.216.0).
  `docs/VERSIONING.md` dice que la versión vive ahí: queda sincronizada y tagueada.
- **Los dos webhooks entrantes fallaban sin dejar rastro.** Rebill y Resend rechazan antes
  de escribir cualquier tabla: con 0 compras y `email_events` vacía, no había forma de
  distinguir "nadie compró nunca" de "viene reintentando hace meses y lo rechazamos por
  firma". Ahora cada rechazo —y cada firma válida— escribe en `ops_events`.

## [1.215.0] — 2026-09-30

### Los números de la home no eran los del sitio

Auditoría de producción (294 URLs del sitemap, todas 200; cero errores de JS y cero
llamadas a `/api/*` con 4xx/5xx). Nada estaba caído: lo que estaba mal eran las cifras.

- **"116 en vivo" con un punto rojo, y el clic caía en "Nadie está transmitiendo ahora".**
  La home contaba TODO lo transmisible de hoy a fin de año. Ahora cuenta sólo los remates
  del día que todavía no terminaron — el mismo criterio que el muro de `/remates/en-vivo`.
- **"364 plantas SENASA" durante siete meses.** `frigorificos-summary.json` se escribió a
  mano en feb-2026 y nadie lo volvió a derivar, mientras el directorio llegaba a 1.115. La
  home publicaba 364 y `/frigorificos` 1.115, en el mismo sitio. Nuevo
  `scripts/build-frigorificos-summary.mjs` (con `--check`), enganchado al cron mensual de
  SENASA, y la home dice **862 habilitados**, que es el número honesto.
- **Las páginas provinciales llamaban "habilitados" al total indexado** (Buenos Aires: 398
  cuando son 343). Ahora separan las dos cosas, en el `<h1>`, en las FAQ y en el schema.
- **La home se comía los remates de HOY.** El scraper los marca `live` y el filtro tomaba
  sólo `scheduled`: publicaba 181 en vez de 195. El criterio pasa a `lib/remates-conteo.ts`,
  con test, para que haya uno solo.
- **El gráfico de largo plazo tenía "Dic 24" escrito a mano** al lado de paneles en vivo.
  El rótulo ahora sale del dato: si la serie no se actualiza, el atraso queda a la vista.
- Tests nuevos: el resumen de frigoríficos tiene que ser un derivado al día de su fuente,
  y los remates del día no pueden quedar fuera de la cuenta de próximos.

## [1.214.0] — 2026-09-30

### El panel decía 705 errores y ninguno era un error

- **CI en rojo desde el 27-sep, por un archivo mal nombrado.** `scripts/ofarrell-parse.test.mjs`
  es una herramienta de consola que se corre a mano con un HTML como argumento, pero el patrón
  `scripts/**/*.test.mjs` de vitest la levantaba como test y moría en `readFileSync(undefined)`.
  Los 461 tests reales pasaban. Renombrada a `ofarrell-parse.check.mjs`.
- **`status: 'probe'` en `ops_events`.** De los 714 "errores" de los últimos 9 días, **705 eran
  crawlers**: `server/discover` (486), que no existe en la spec MCP y lo piden los directorios,
  sondas de liveness y tools llamadas con `slug: "test"`. Los 9 restantes eran 401 en
  `/api/precios` y `/api/lots`: requests sin clave. Nada de eso es una falla, y contarlo como
  tal es lo que hace que una falla real no se vea. Ahora van como `probe` y quedan fuera de
  "errores recientes" en `/admin/ops`.
- **El escalón que faltaba en el embudo del informe.** 25 vistas del sales page, 24 clics desde
  fichas y **0 checkouts** en 30 días. Se verificó a mano que el checkout funciona (POST 200 →
  link de Rebill con el monto y la zona correctos), así que la caída está entre ver la página y
  escribir el mail. Nuevo evento `informe_variante_select`: si sube y `informe_checkout_start`
  sigue en cero, la barrera es el formulario; si no sube, la barrera son las 49 zonas.
- **Un test que dependía del precio del día.** `vr.test.ts` exigía que la brecha entre la
  mediana de lote y el precio MAG de la vaquillona fuera >5%: el 21-sep lo era, el 30-sep fue
  1,5% y CI se puso en rojo sin que nada se hubiera roto. Ahora verifica la coherencia (la
  brecha declarada es la que separa a los dos precios publicados), no un umbral fijo.
- **Test que impide perder una métrica en silencio** (`src/lib/value-events.test.ts`): recorre
  el código y exige que todo `emitValueBeacon('x')` esté declarado en `VALUE_EVENTS`. Un nombre
  no declarado hoy lo rechaza `/api/track/event` sin avisar.

## [1.213.0] — 2026-09-21

### El muro en vivo: nunca vacío, nunca te saca el remate, y se mide lo que dura

Línea de base medida antes de tocar nada (`time_on_page`, 30 días): en `/remates/en-vivo` la
mediana de permanencia era **20 s** y sólo el **7,6 %** pasaba los dos minutos — por debajo del
promedio del sitio (24 s / 10,1 %), en la página que debería ser la más pegajosa. El 70 % de las
visitas llegaba en horario de remates: no entraban cuando no había nada, entraban y no encontraban
motivo para quedarse.

- **Se arregla un 429 en producción.** `/api/remates/en-vivo/estado` caía bajo el prefijo
  `/api/remates`, con límite anónimo de 1 req/min por IP; el muro consulta cada 30 s. La segunda
  consulta seguida ya rebotaba (verificado contra producción), y en celulares con IP compartida
  (CGNAT) el muro quedaba congelado. Se excluye del rate-limit, como `/api/calendario`.
- **Nunca una pantalla vacía.** Cuando nadie transmite, el muro pone solo el último remate grabado
  (REPETICIÓN, con fecha) y avisa cuándo arranca el próximo; cuando arranca, la repetición le cede el
  lugar. Hay 37 remates con video en la base: `repeticionesRecientes()`.
- **Nunca te saca el player.** El hecho le gana al horario: si YouTube o nuestro capturador dicen que
  está al aire, está al aire (antes, a las 3 h justas de la agenda, el muro le quitaba el player a
  quien lo miraba). Si se corta, el recuadro queda como TERMINÓ con el teléfono de la firma.
- **Una transmisión, un recuadro** (`unoPorVideo`): tres remates del mismo canal ya no se ven tres veces.
- **Peso**: 1 player a la vez en el teléfono, 2 en tablet, 4 en escritorio; el resto como miniatura
  con el cuadro EN VIVO del momento. En la primera pintada, uno solo.
- **Escritorio con un player**: columna lateral con lo que viene hoy, *Qué se pagó* (Valor de
  Referencia, lotes del MAG) y los remates grabados. **Teléfono**: encabezado corto (el player sube de
  383 a 307 px) y barra fija de *Llamar* / WhatsApp.
- **La pestaña trabaja**: `(N) 🔴 En vivo` en el título, y "Arrancó X" si empieza uno con la pestaña
  en segundo plano (el refresco sigue, cada 2 min, en vez de apagarse).
- Nombre de la firma desde la ficha (`nombreDeFirma`), no el del scraper ("…Bullrich 2020").
- Fuera la barra de "confirmadas / probables": eran categorías nuestras, no del usuario.
- **Medición nueva: `live_watch`**, un latido cada 5 min con la pestaña visible y un player en
  pantalla. `time_on_page` descarta todo lo que pasa de una hora y dispara una sola vez: las mejores
  sesiones de una página de remates de tres horas eran justo las que no se registraban.

Probado en Chromium real (escritorio 1440 y teléfono 390): 21 verificaciones, incluidas la
simulación de un remate que arranca y otro que se corta, y que el refresco respete la repetición
que eligió el usuario.

## [1.212.0] — 2026-09-21

### La home, al servicio de la promesa

Revisión de la landing en producción (capturas de escritorio y móvil) después de v1.211.0.

- **Hero con una sola acción.** De cinco botones a dos: *Valuar mi rodeo gratis* y *Ver el Valor de
  Referencia*. Directorio y remates de la semana pasan a una fila de enlaces (*¿Querés vender?*); el
  "en vivo" queda en la línea de mercado. El párrafo de bajada se acorta a la promesa.
- **La calculadora sube a la primera pantalla siguiente.** El buscador de firmas y el mapa de
  cobertura salían dentro del hero y empujaban la calculadora a ~1.600 px. Ahora viven en una sección
  nueva, **¿Y dónde la vendo?** (`#donde-vender`), justo antes de la grilla de consignatarias.
- **Semáforo de venta:** el texto quedaba aplastado a una palabra por línea en escritorio (el badge
  `shrink-0` se comía el ancho). Badge arriba a todo el ancho; texto y botón abajo. El botón pasa a
  secundario para no competir con *Guardá tu rodeo*.
- **Logos que eran manchas blancas.** El filtro `brightness(0) invert(1)` convertía en silueta los PNG
  con relleno o fondo opaco (10 firmas). Nuevo flag `solidLogo` en `logo-map.ts` (gris invertido, que
  conserva el dibujo) para 9; Raúl Mendizábal va con `keepColor`.
- Calendario sanitario baja después de la guía; menos aire muerto en *Cómo funciona*.

## [1.211.0] — 2026-09-21

### Cuánto vale tu hacienda hoy, medido en lo que realmente se vendió

El sitio deja de presentarse como directorio y dice qué resuelve: el **Valor de Referencia** de la
hacienda (la banda de precio observada en los lotes del Mercado Agroganadero) y **Mi Ganado**, el rodeo
del productor valuado contra esa banda. Decisión, evidencia y comparación con deCampoPagos en
`docs/strategy/DECISION-PRODUCTO-2026-09-21.md` (interno, gitignorado como todo `docs/strategy/`).
Incorpora entero el PR #38 (PRD Valor de Referencia, sprints 1-4: `lib/vr.ts`, `/metodologia/vr`,
`/vr/[categoria]`, `?vr=1` y `?vr=historico` en `/api/precios`, serie `vr_bandas_history` — tabla ya
presente en producción con 234 filas).

**El hallazgo que ordena todo.** `market-prices.json → categories`, que alimentaba la cinta de la home,
la calculadora de la portada y Mi Ganado, alternaba entre dos fuentes: los días de rueda, el promedio
observado del MAG; los demás, un **ratio fijo sobre el INMAG** (novillito ×0,95, vaca ×0,72…). El
novillito pasó de 4.331 $/kg (19-sep, observado) a 3.780 (20-sep, ratio). El ternero es SIEMPRE INMAG ×
1,10: el MAG no opera terneros. La calculadora de la portada arrancaba en terneros.

- **Banda por rango de peso.** `compute-vr-bandas.mjs` agrega `por_peso` (rangos de 50 kg, publicados con
  30+ lotes). Medido: vaca 250-299 kg mediana 2.400 $/kg contra 3.200 a 500-549 kg; el peso mueve el
  precio más que el origen. `getReferenciaPorPeso()` usa el rango si tiene base, si no la categoría, y
  dice cuál. `VR_SIN_SERIE=1` corre el script sin escribir en producción.
- **Mi Ganado valuado contra el VR** (`lib/rodeo-vr.ts`): tres puntas por lote y total, "qué lo
  sostiene" lote por lote, terneros **sin valuar y declarado**. El historial se ancla al VR del rodeo y
  se mueve con el INMAG; una categoría sin referencia ya no vale "el índice".
- **Fuera la serie de snapshots.** Se quitó la rama de respaldo que redibujaba `realSeries` (el falso
  "−93,1 %"), y `snapshotValue()` dejó de escribir `ganado_value_snapshots` (tabla y filas intactas). Se
  quitó también el "Δ desde tu última visita", que era otra foto.
- **El aviso de los lunes existe.** El opt-in se guardaba desde mayo y ningún cron lo leía (3 anotados).
  `/api/cron/mi-ganado-semanal` + `mi-ganado-semanal.yml` (lunes 11:00 ART), `?dry=1` sin envío. Un
  rodeo sin ningún lote con precio observado no recibe mail.
- **Home:** H1 "Cuánto vale tu hacienda hoy, medido en lo que realmente se vendió.", bandas con su n en
  el hero, CTA "Valuar mi rodeo gratis", cinta con medianas del VR, calculadora con peso y sin terneros,
  bloque de consignatarias y guía paga movidos después del directorio, bloque de IA reescrito como la
  oferta para empresas (sin el ejemplo inventado "$4.154/kg"). Título SEO sin cambios.
- **Navegación:** grupo **VALOR** primero (Valor de Referencia, Mi Ganado, Metodología); en mobile,
  VALOR REF. y MI GANADO al frente. **`/vr`** nuevo: el hub del producto.
- **`/planes`:** "El Valor de Referencia es gratis para el productor. Se paga por usarlo dentro de un
  negocio." Las compras sueltas (informes, PRO abierto, guía) en una línea, sin contradecir a `/pro`.
- **Scraper:** los días sin rueda conserva el último precio observado de cada categoría, con
  `observedDate`, en vez de pisarlo con el ratio.
- **Correcciones al PR #38:** `getReferencia('mej')` daba sin base; "Mínimo (P10)"/"Máximo (P90)" →
  P10/P90; "MEJ (mejorado)" → Macho Entero Joven.
- Tests: `rodeo-vr.test.ts` (15, con bandas fijas por `vi.mock`), `mi-ganado-semanal.test.ts` (6),
  `ganado-historial.test.ts` actualizado. 442 tests en verde.

## [1.210.0] — 2026-09-20

### SEO de posición: dejamos de competir contra nosotros mismos en arrendamiento

Search Console, cruce query × página (21-08 → 17-09): en **69 búsquedas de arrendamiento compiten dos o
tres URLs nuestras**. En las genéricas ("índice novillo arrendamiento" 3.016 impr, "índice de arrendamiento"
1.708) `/liniers` recibe tantas impresiones como la página madre y las dos quedan en 7-8. Cada subpágina
rinde mejor justo en su intención propia (Cañuelas 4,7 · Liniers 5,3). Los que rankean arriba tienen menos
contenido que nosotros (400-700 palabras, sin tablas): no falta contenido, falta foco.

- **Una URL por intención.** `/liniers` y `/canuelas` pierden las preguntas genéricas que duplicaban a la
  madre (una en Liniers, tres en Cañuelas) y ganan, arriba, enlaces con anchor exacto a
  "índice novillo arrendamiento hoy" y "índice novillo arrendamiento mensual".
- **H1 de la madre**: "Índice Novillo<span>Arrendamiento" salía sin espacio en el texto
  ("NovilloArrendamiento"). Ahora lleva el espacio.
- **Tabla "últimas ruedas"** en la madre: 12 ruedas con fecha, valor, variación y cabezas. La página que
  compite por "…hoy" no tenía una sola fecha en el cuerpo.
- **Footer**: "Arrendamiento" → "Índice novillo arrendamiento" (anchor exacto en ~2.700 páginas; de los
  30 enlaces internos a la madre, 23 no tenían texto y sólo 1 era exacto).
- Línea base para medir: `C:/Users/Usuario/proyectos/memola-tools/gsc-radar/auditorias/2026-09-16/CANIBALIZACION-ARRENDAMIENTO-2026-09-20.md`.
  Éxito = las genéricas se concentran en la madre (hoy 50-60 % de sus impresiones) y su posición baja de 7.

## [1.209.0] — 2026-09-18

### La guía paga, ofrecida donde la gente la busca

Search Console (28 días al 16-sep): "consignatario de hacienda" 216 impresiones en posición 2,4;
"consignataria de hacienda" 123 en 2,5; "qué es una consignataria" y variantes ~60 más. Esa
demanda cae en `/que-es-una-consignataria` (883 impr.), `/como-funciona-un-remate-ganadero`
(1.151), `/consignatarias` (544) y `/como-vender-hacienda`. En producción, sólo el directorio
ofrecía la guía "Cómo abrir tu consignataria de hacienda", y como banner de una línea antes del
contenido. `guia_purchases` = 0 en toda la historia con 34 `guia_view` en 18 días.

- **`OfrecerGuia`** (`src/components/guias/OfrecerGuia.tsx`) — el puente entre una página de
  tema y la guía paga, con la misma regla que `OfrecerInforme`: va después de que la página
  entregó su valor, presenta la guía como lo que la pantalla no puede dar y cierra diciendo qué
  sigue siendo gratis. Server component; la atribución viaja en `?ref=oferta-<desde>` y la lee
  `GuiaViewTracker` en el sales page.
- **`/que-es-una-consignataria`** — nueva sección "Cómo se abre una consignataria" con los cinco
  pasos reales (matrícula, sociedad y ARCA, SIOCAL, SENASA, capital y consignantes), tomados del
  esqueleto del sales page; termina en la oferta.
- **`/consignatarias`**, **`/como-vender-hacienda`**, **`/como-funciona-un-remate-ganadero`** —
  oferta al pie, después del directorio / de las FAQ, cada una con un `desde` propio para poder
  leer en GA4 qué página trabaja para la guía.

## [1.208.0] — 2026-09-18

### Informes: el checkout estaba roto y el comprador del canon nunca elegía su zona

Hecho medido (31-ago → 17-sep): 15 sesiones en `/informes/canon-de-arrendamiento`, 3 bajaron la
muestra, 0 `informe_checkout_start`, 0 compras. Se hizo el recorrido del comprador de verdad,
con un POST al checkout de producción, y el embudo no tenía fuga: tenía dos paredes.

**Bugs de producción**
- **Rebill rechazaba todos los links de informes.** `createInformePurchaseLink` y
  `createProductoSubscriptionLink` mandaban `redirectUrls.cancelled`, y Rebill v3 sólo acepta
  `approved`, `rejected` y `pending` (verificado contra la API): 400 "property cancelled should
  not exist" → nuestra API respondía 500 en cada intento, para informes Y suscripciones de datos.
  Reemplazado por `pending`, que cae en `/informes/pago-no-completado?motivo=pendiente` con su
  propio texto. Probado: el checkout local devuelve `https://pay.rebill.com/memola/pl_…`.
- **El canon se vendía sin zona.** La landing montaba `ComprarInforme` sin `variante`, pero el
  entitlement y el PDF se arman por zona (`armarInformeCanon(slugDeZona)`): una compra
  hubiera quedado con variante vacía y la descarga sin nada que generar. Ahora la landing usa
  `SelectorVariante` con `variantesDisponibles()` de `src/lib/informes/canon.ts` (una opción por
  zona con canon relevado, listadas enteras porque son decenas y no 455).
- **El checkout roto era invisible.** `informe_checkout_start` se emitía recién después de que
  Rebill respondiera bien, así que una API caída se veía igual que una página que nadie compra.
  Ahora se emite al apretar el botón, y si el checkout no abre se registra
  `informe_checkout_error` (nuevo en `value-events`, peso 1: es alarma, no valor).

**Fricción**
- Precio y CTA en la primera pantalla de la landing ("Comprar el informe de tu zona · ARS
  19.900", ancla a `#comprar`). Antes el precio aparecía por primera vez debajo de la tabla, la
  lista de contenidos, la advertencia y la muestra gratis: ~4 pantallas de celular.
- La muestra gratis pasa DEBAJO del bloque de compra: responde "quiero ver qué compro", no
  compite con el botón.
- El botón dice qué se compra y cuánto cuesta ("Comprar el informe · ARS 19.900";
  "Suscribirme · ARS X/mes"), en vez de "Comprar con tarjeta".
- `SelectorVariante` acepta `placeholder`, `textoCalculando`, `sinResultados` y `mostrarTodas`
  para no hablar de "productividad" y "departamentos" cuando vende zonas de canon.

Sin cambios de precio, producto ni meta. Lo que no tenía cuenta de login antes sigue sin
tenerla: la compra es email-first, como las guías.

## [1.207.0] — 2026-09-17

### Fichas de frigoríficos: responder a quien pegó un CUIT

Search Console, 28 días al 13-09-2026: las 1.095 fichas `/frigorificos/[cuit]` reciben 70.008 impresiones y
1.424 clics (CTR 2,0 %, posición media 6,7). Las búsquedas que las traen son de CUIT ("30500120882" 687 impr,
"cuit 30517307099", "granja tres arroyos cuit"): gente verificando una empresa, no buscando dónde faenar. Un
buscador de CUIT (cuitonline) responde razón social, domicilio, estado y actividad en la primera línea; nosotros
teníamos la localidad escondida en el registro SENASA al pie y 4 de las 5 fichas con más impresiones decían
"BUENOS AIRES" en título y description cuando el padrón ya tenía "Colon" o "Gonzalez Catan".

- **`src/lib/frigorificos/ficha.ts`** (nuevo): una sola estructura por CUIT que fusiona `frigorificos.json`
  + `frigorificos-enriched.json` (363) + `senasa-habilitados.json` (869): razón social, titular SENASA si
  difiere, CUIT en los dos formatos, localidad/partido (perfil reclamado > enriquecido > padrón), estado en
  el padrón **con fecha** (vigente al DD/MM/AAAA · no figura, figuró hasta DD/MM/AAAA), matrícula, nº
  oficial, categoría y ciclos SENASA, actividades autorizadas, capacidad de faena. Si un campo no está en
  ninguna fuente, no se muestra.
- **Parte alta de la ficha** rediseñada: bloque **FICHA DE LA EMPRESA** (`<dl>` con esos campos) y **QUÉ
  SABEMOS DE SU ACTIVIDAD** (ciclos, capacidad de faena, perfil comercial, actividades autorizadas) antes
  de los formularios. El panel HABILITACIÓN SENASA conserva el veredicto con fecha y deja de duplicar los
  campos del registro.
- **Meta description** con la forma de respuesta de un buscador de CUIT: `CUIT 30-51730709-9 · <razón
  social> · Colon, Buenos Aires · habilitación SENASA vigente al 14/09/2026 · Elaborador, Mat. 1036`. El
  título mantiene el CUIT adelante (con la razón social primero el CTR era ~0) y ahora lleva la localidad
  real cuando existe.
- **JSON-LD `LocalBusiness`** enriquecido: `identifier` con el CUIT en ambos formatos, `taxID`/`vatID`,
  `legalName` (titular SENASA), `address` con localidad real, `memberOf` (grupo), `knowsAbout`
  (actividades) y `additionalProperty` (matrícula, nº oficial, categoría, ciclos, estado en el padrón con
  fecha, capacidad de faena). Se quitó `priceRange: "$$"`, que no venía de ninguna fuente. El `QAPage` "¿A
  qué empresa corresponde el CUIT N?" responde con titular, lugar y estado con fecha.
- **Enlazado interno**: "otros frigoríficos de la provincia" recorre el directorio completo (antes sólo los
  363 enriquecidos) y prioriza el mismo partido SENASA; el enlace a la página de provincia sale de
  `frigorificoProvinceSlugFor()` y sólo se emite si la página existe. **Nuevas páginas de provincia**
  `/frigorificos/ciudad-autonoma-de-buenos-aires` (85 fichas) y `/frigorificos/la-rioja` (4): hasta hoy
  89 fichas enlazaban a URLs que en producción respondían "Frigorifico no encontrado". Ambas entran al
  sitemap.
- Lo que NO se agregó por falta de dato en el repo: faena por planta, remates o consignatarias vinculadas
  a un frigorífico (`remates.json` no menciona frigoríficos), actividad AFIP, domicilio fiscal, condición
  IVA y fecha de inscripción (lo que sí muestra un buscador de CUIT).
- Línea base para medir: CTR por ficha y por query del 17-08 al 13-09 en
  `C:/Users/Usuario/proyectos/memola-tools/gsc-radar/auditorias/2026-09-16/gsc-audit-raw.json`. Releer a
  los 28 días con el modelo Zibecchi antes de afirmar nada.

## [1.206.0] — 2026-09-17

### El tráfico SEO, medido y conectado a lo que se vende

Dieciocho días después del arreglo #1 (v1.202.0), el embudo del informe de canon dice esto
(`value_events`, `informe_purchases`, `newsletter_subscribers`, 31-ago → 17-sep): 478 sesiones
con evento en `/mercado/arrendamiento` → **4 clics al informe** (3 sesiones) → **15 sesiones**
en la landing (había sido 1 en dos meses) → 3 descargas del informe de muestra → **0 inicios
de pago → 0 compras**. Altas nuevas al aviso de cierre mensual: **0** (dos intentos, los dos
de emails ya anotados). No pasó plata: `informe_purchases`, `guia_purchases`,
`processed_webhook_events` y las suscripciones con Rebill siguen en cero. El puente trabaja
como puente; el paso siguiente todavía no.

Y la página nueva del índice mensual (v1.204.0, 16-sep) había salido **sin ninguna oferta ni
captura**: el error del 31-ago repetido en la página recién nacida para ~4.000 impresiones
mensuales de "índice novillo arrendamiento mensual".

- **`/mercado/arrendamiento/mensual`**: `ArrendamientoLiquidacionSignup` (el canon en vivo se
  calcula con el ÚLTIMO CIERRE MENSUAL, que es lo que la página promete) + `OfrecerInforme`
  del canon, después de las tres tarjetas y antes de la tabla. `page` y `desde` propios para
  saber cuál de las dos páginas trabaja para el producto. Medido en píxeles: 0,9 y 1,1 pantallas.
- **`/precios/[categoria]`** (26.590 impresiones como PRODUCT_SNIPPETS en GSC, dos `PriceCTA` y
  ninguna captura): `SellZoneBadge` + `SellZoneAlertSignup` debajo de la cotización —el motor
  existe, `sell-zone-alerts`— y `OfrecerInforme` del parte semanal después de la descripción.
  0,9 y 1,4 pantallas.
- **`/mercado/[categoria]`**: `OfrecerInforme` del parte semanal después de los rangos
  observados; tenía alerta y captura de venta pero ningún puente al producto de mercado. 1,4.
- **Fichas de frigorífico** (70.008 impresiones, 1.424 clics, todas búsquedas de CUIT; 1.388
  sesiones y **0 reclamos** en 18 días): `ReclamarFichaStrip` debajo de la identidad en las
  fichas no verificadas, que emite `claim_cta_click` con el CUIT como entidad y lleva al
  circuito de reclamo que ya existía (`frigorifico_claims`). El bloque viejo seguía al pie, a
  **3,3 pantallas**, como Link de servidor sin medición. 0,5 pantallas.
- **No** se agregó "verificar este proveedor": `producer_leads` sólo admite intenciones de
  productor y **reenvía a la planta** todo lead con `source` `frigorifico:<cuit>`. Un pedido
  de verificación de contraparte llegaría al verificado. Es un producto nuevo, no un bloque.

Plan completo —tráfico por intención, producto, precio, conversión supuesta (0,5–2 % visita →
lead, 5–15 % lead → pago, declarados como benchmark y no como medida) e ingreso a 30 y 90
días en rango (**ARS 0–195.000 / ARS 85.000–1.050.000**)— en
`docs/strategy/MONETIZAR-TRAFICO-SEO-2026-09.md` (carpeta local, fuera del repo público como
todos los docs de estrategia). La conclusión incómoda: ni en el techo el
tráfico paga solo; la meta del informe de canon (ARS 400.000 al 24-oct) llega a su fecha de
corte antes que a su meta, y la mitad del rango alto es venta directa (PRO Consignataria a
las 49 firmas con clics, Frigorífico Destacado) que el tráfico señala pero no cierra.

## [1.205.0] — 2026-09-17

### Los 604 términos "rozando la primera página", agrupados por intención — y las tres que caían en la página equivocada

Radar GSC del 17-09 (`C:/Users/Usuario/proyectos/memola-tools/gsc-radar/reportes/consignatarias-com-ar/ultimo.md`,
28 días al 15-09): 604 términos en posición 4-20 con ≥30 impresiones. Agrupados por intención sobre el crudo
de la auditoría del 16-09 (555 términos con el corte de la auditoría, 79.168 impresiones, 786 clics): arrendamiento
45.960 impr (58 %), CUIT 7.553, precio por categoría 6.828, consignatarias por nombre 6.382, glosario 3.221,
frigoríficos 2.050, Cañuelas-precios 1.909, hectárea 74. El crudo no trae el cruce query×página (sólo totales por
cada dimensión), así que la página que recibe cada intención se infirió por contenido; el cruce real con la API
quedó bloqueado por permisos de credenciales en esta sesión.

Tres intenciones tenían página, pero no la página que la búsqueda pide. Se mejoró la existente en cada caso —
ninguna página nueva, para no canibalizar:

- **`/mercado/canuelas`, rehecha como tablero de precios.** "mercado de cañuelas precios (hoy)", "precio hacienda
  cañuelas", "precio mercado de cañuelas", "mercado de hacienda de cañuelas precios hoy": 23 términos, 1.909
  impresiones/mes, posición 9-10, 25 clics. La página era la explicación de qué es Cañuelas con un solo número
  (el INMAG). Ahora es la rueda completa: las 18 categorías del MAG (haciinfo000502) con mínimo, máximo, promedio y
  cabezas desde `detailedCategories` del scraper, variación contra la rueda anterior desde `mag_prices_detailed`
  (Supabase, `adminClientOpcional` → sin base la columna no aparece, nunca se inventa), promedio general y
  cabezas de la rueda, procedencia por provincia (`provinceEntry`), seis tarjetas enlazadas a `/precios/[categoria]`,
  FAQ con los números y los días de rueda, Dataset + FAQPage + Speakable. Título pasa a
  "Precios Mercado de Cañuelas Hoy: novillo $X/kg · vaca $Y/kg".
- **`/mercado/arrendamiento`, encabezado para "índice de arrendamiento" a secas.** "indice de arrendamiento"
  (1.675 impr, pos 7,9, 3 clics), "indice arrendamiento" (1.049, pos 6,4, 7), "indice de arrendamiento rural"
  (367), "indice arrendamiento novillo" (474): ~3.500 impresiones que llegaban a una página cuyo H1, título y
  primer párrafo dicen "índice NOVILLO arrendamiento" — la frase escrita no aparecía en ningún encabezado y el
  CTR quedaba en 0,2-0,7 %. Se agrega un H2 answer-first con el número del día y el del período, una FAQ
  (visible y en el FAQPage) y las keywords. Sin tocar el título.
- **`/campos/valuar`, respuesta nacional para "cuánto vale una hectárea en Argentina".** 74 impresiones en
  posición 7 sin clics (más ~250 en variantes: "cuanto vale una hectarea", "…de campo", "precio de una hectarea
  en argentina"). La página tenía la tabla de las 15 provincias pero el H1 y el título eran los del tasador
  ("¿Cuánto vale mi campo?", búsqueda con cero impresiones en GSC). Ahora el H1 es la pregunta, el primer párrafo
  responde con el rango real calculado de `tierra-por-kilo.json` (provincia más barata y más cara, zona más cara
  y más barata; cambia solo cuando cambie el relevamiento), el título lleva el rango, y van Dataset + Speakable.
  No se creó `/campos/valor-hectarea` como hub: habría duplicado esta tabla.

Lo que se vio y no se tocó: los 25 términos con CTR bajo en top 3 ("cuanto vale una vaca viva en pesos
argentinos", 504 impr, pos 2,9, CTR 0,6 %) son respuestas directas de Google o citas de IA — no es el título;
los 90 términos de CUIT (7.553 impr) caen en fichas de frigoríficos y son búsquedas de verificación de
contraparte (producto, no SEO); "feedlot"/"renspa" (3.221 impr, pos 8-10) ya tienen su página y lo que falta es
autoridad, no contenido. Medición: releer el radar a los 28 días, por query, y pasar por Zibecchi antes de
afirmar nada.

## [1.204.0] — 2026-09-16

### SEO desde Search Console: la página del índice MENSUAL y el título de precios por animal

Auditoría de las 20 propiedades de GSC (`C:/Users/Usuario/proyectos/memola-tools/gsc-radar/auditorias/2026-09-16/`):
consignatarias es el 87 % de las impresiones de la cuenta (254k/28d) con CTR 1,7 % en posición 6,4, estable
día a día. Los títulos ya llevan el valor y la fecha, así que el margen no está en el snippet: está en
cubrir intenciones que hoy caen en la página equivocada.

- **`/mercado/arrendamiento/mensual`** (nueva): la intención "índice/precio novillo arrendamiento *mensual*"
  sumaba ~4.000 impresiones/mes (pos 5,8–7,8) y aterrizaba en la página del valor DIARIO. Los sitios que
  ganan esa búsqueda tienen archivo mes a mes; ahora nosotros también: todos los cierres oficiales de
  `inmag_monthly_close` con variación mensual e interanual, promedio y extremos de 12 meses, liquidación de
  ejemplo, FAQ, Dataset + FAQPage + Speakable. Enlazada desde la tabla mensual de `/mercado/arrendamiento`
  y en el sitemap (prioridad 0,85).
- **Título de `/precios/[categoria]`** pasa de "Precio Kilo Vivo Ternero Hoy: $X" a
  "Precio Ternero Hoy: $X/kg vivo · 180 kg ≈ $Y": "precio ternero 180 kg hoy" (515 impr, CTR 0,2 %) busca
  el animal, no el kilo. Mismo patrón para las 6 categorías.
- Línea base para medir el efecto (no con intención): CTR por página y por query del 17-08 al 13-09 en
  `gsc-audit-raw.json` de la auditoría. Releer a los 28 días con el modelo Zibecchi antes de afirmar nada.

## [1.203.0] — 2026-09-04

### La serie que se cobra tenía once agujeros, y el tablero daba verde

`mag_inmag_history` es la fuente de `/api/precios` (el producto Enterprise pago), de
`get_inmag_historico` en el MCP, del export, del novillo en dólares y del historial de
mi-ganado. Al 4-sep tenía **2.278 ruedas contra las 2.289 que publica el MAG**: faltaban
once, y diez eran de 2026 — siete de junio (2, 3, 10, 12, 16, 17 y 18), el 1-sep y el
4-sep. El sitio mostraba el INMAG del día correcto todo ese tiempo, porque la home lo lee
de `market-prices.json`, que lo scrapea por otra vía. **La serie gratis estaba entera; la
que se factura, no.**

La causa es de diseño, no de código roto: el cron pedía al MAG **una sola fecha, la de
hoy**. Si GitHub Actions retrasaba el run pasada la medianoche ART, o si el MAG publicaba
la rueda después de las 19:37, esa rueda no se volvía a pedir nunca. El fix del 2-sep
(v1.199.0, UTC → ART) corrió el umbral pero no lo sacó: los runs de esta semana entraron
21:21 ART, a dos horas y media de volver a romperse.

Ahora el scrape pide una **ventana de 10 días** en vez de un día. El DLL acepta rango,
`parseInmag` ya leía la fecha de cada fila y el upsert es `onConflict: 'date'` — así que
cada corrida vuelve a barrer los últimos diez días y rellena sola cualquier rueda perdida
por un retraso, una publicación tardía o una caída. El mismo cambio va para
`mag_novillito_history`, que tenía el defecto idéntico.

Y el cron **falla cuando falla**. Devolvía HTTP 200 con `ok:false` en el cuerpo; el
workflow sólo mira el código HTTP, así que ocho días sin INMAG habían pasado en verde.
Ahora un error devuelve 500. La validación también cambió de sentido: antes preguntaba si
la respuesta venía vacía, que con ventana ya no significa nada; ahora pregunta si falta
**la rueda del propio día** en un día de rueda.

Las once ruedas faltantes se recuperaron desde el MAG y se verificaron contra la fuente:
la tabla cierra en 2.289 filas, sin huecos, hasta el 4-sep. RC=0 no era valor.

## [1.202.0] — 2026-08-31

### Los productos, enlazados desde donde está la gente

Dos meses de analítica dieron el diagnóstico de por qué el sitio no factura, y no era el
que esperábamos.

| Tema | Sesiones | Landing que lo vende | Sesiones |
|---|---|---|---|
| **Arrendamiento** | **1.839** | `/informes/canon-de-arrendamiento` | **1** |
| Consignatarias | 1.191 | `/informes/prospeccion-provincial` | 0 |
| Mercado | 1.177 | `/informes/parte-semanal` | 0 |
| Valor de la tierra | 96 | `/informes/valuacion-de-campo` | 0 |

10.211 sesiones, 145 vieron `/planes`, 34 se registraron, **1 inició un pago, 0
compraron**. `informe_purchases`, `guia_purchases`, `producto_subscriptions` y
`processed_webhook_events` en cero las cuatro; las 53 filas de `user_subscriptions` sin un
solo `rebill_subscription_id` — las dos pagas otorgadas a mano. No pasó plata nunca.

**No fallaba nada.** Los siete productos existían con landing, FAQ, imágenes, JSON-LD y
circuito de pago —probado en vivo el 31-ago: Rebill devuelve un link real y el webhook
rechaza con 401 los POST sin firma—. `/mercado/arrendamiento`, la página más visitada del
sitio con 1.497 sesiones y 71 segundos de lectura, tiene 903 líneas y **no mencionaba el
informe ni una sola vez**. Eso no rompe ningún build: se ve sólo mirando analítica dos
meses después.

**Y no era un problema de mensaje.** Con n=1, una explicación perfecta y una pésima son
indistinguibles. Reescribir las landings habría sido optimizar algo que nadie lee.

`OfrecerInforme` es el puente. Va **después** de que la página entregó su valor, nunca
antes; presenta el informe como lo que la pantalla no puede dar —la dispersión con su
muestra, las zonas de al lado, los dos plazos de repago, la fuente de cada cifra— y cierra
diciendo **qué sigue siendo gratis**, sin lo cual se lee como "ahora esto se paga" y se va
también el que ya usaba la herramienta. Respeta la modalidad (pago único / suscripción) y
no se dibuja si el producto no está publicado: no se ofrece lo que no se puede entregar.

Colocado en las tres páginas cuya audiencia coincide con un producto. **No en
`/consignatarias`**, a pesar de sus 1.191 sesiones: ahí el visitante es un productor
buscando con quién vender, y el informe de prospección es para las casas del interior —
sería un desajuste de audiencia, no una oportunidad.

`productos-enlazados.test.ts` fija la regla: todo producto publicado tiene que estar
ofrecido desde alguna página fuera de su propia landing, o declarado B2B con el motivo
escrito. **Un producto que se puede comprar y del que nadie se entera es igual a un
producto que no existe.**

Cada bloque emite `informe_cta_click` y deja la atribución en `sessionStorage`. La
conversión tema→producto era 1 sobre 4.303 (0,02 %); ahora se puede medir si se mueve.

Aparecieron además dos ventas que no necesitan código: **26 firmas** recibieron 47 clics
de contacto sobre 2.516 vistas de perfil —eso *es* PRO Consignataria, ARS 45.000/mes— y la
key `changa` lleva 2.464 llamadas en 77 días sin facturar. Y un dato incómodo: 124 gestos
de contacto (58 por WhatsApp) contra 1 intento de compra. Análisis completo en
`docs/strategy/POR-QUE-NO-MONETIZAMOS.md`.

## [1.201.0] — 2026-08-31

### Lo primero que el MCP cobra: la profundidad, no el acceso

La serie INMAG empalmada Liniers→MAG —2.237 ruedas diarias desde 2015— es el activo del
sitio: es el gráfico que una consultora agropecuaria compra o dibuja a mano. Pasa a ser
**lo único que el server MCP cobra en la superficie de lectura**. Todo lo demás sigue
abierto: el número del día, los precios por firma, los remates, el directorio, la sanidad
y el valor de la tierra son gratis y sin cupo.

**El corte va en la ventana pedida, no en la antigüedad del dato.** Medido sobre las 350
llamadas reales de julio-agosto, un techo de 365 días toca **6 de 350 (1,7 %)**: las que
piden `dias: 5000`. Los rangos cortos no cambian, y la consulta de fecha puntual vieja
—`desde=hasta=2020-03-20`, 13 llamadas— sigue pasando gratis, que es lo correcto: un punto
suelto es una cita, la serie larga es el producto.

**Y no niega: recorta.** Pedir 5.000 días devuelve los últimos 365 con su análisis
completo —inicio, fin, variación, mínimo, máximo, muestra— y recién entonces avisa que
quedaron **1.592 ruedas** atrás (contadas contra la tabla, no estimadas), hasta el
2015-01-05. Marca `recortado: true` en el JSON para que un agente no tenga que parsear
castellano ni presente el tramo abierto como la serie entera, ofrece las dos salidas
—API key Enterprise o US$0,25 en USDC vía x402— y cierra diciendo qué sigue gratis. Sin
esa última línea el recorte se lee como "ahora todo es pago" y se va también el que venía
usando la tool. Es la misma doctrina que el muro de pago del sitio: un muro que no deja
ver nada no vende, espanta.

Una **key inválida es un error, no un free tier**: si degradáramos en silencio, quien cree
estar autenticado se llevaría una serie recortada creyéndola completa y la citaría como
tal.

La lógica vive en `lib/inmag-historico.ts` y la comparten la tool gratuita y el endpoint
pago `/api/x402/inmag-historico`, para que **la versión paga no pueda despegarse de la
gratis sin que nadie lo note**. El endpoint valida el rango antes del 402 — nadie paga por
args inválidos— y devuelve la serie entera, no la muestra de ocho puntos: es lo que se
pagó.

**24 tests** cubren el techo, incluidas su idempotencia y que no prometa datos anteriores
al inicio de la serie; **cuatro más** en `mcp-doctrina.test.ts` fijan que recorte en vez de
negar, que el recorte viaje en el JSON, y que `aplicarTecho` se use **una sola vez** en
todo el server: la profundidad es la excepción, no el comienzo de una tendencia.

De paso, `scripts/check-db-refs.mjs` tenía un shebang que node acepta y vite no: sus **9
tests no corrían desde que existen**. Siempre se invoca con `node`, nunca como ejecutable.
Suite completa en verde por primera vez: 28 archivos, 329 tests.

## [1.200.0] — 2026-08-31

### El MCP deja de ser ciego

Primera medición seria del server MCP, y desmiente el número que veníamos repitiendo.
De **100.526** llamadas en 56 días, **97.290 (96,8 %) son handshake de protocolo** —
`initialize`, `tools/list`, `notifications/initialized`— todas con latencia 0 ms y
repartidas planas por las 24 horas. No son tráfico: son **~20 crawlers de registries**
con nombre propio (`glimind-probe` 13.057, `Siglume MCP Router` 6.729, `mcpbeat` 2.470,
`glama` 1.383, `MCPScoringEngine`…), **todos con cero llamadas a tools**.

El uso real son **3.240 llamadas a herramientas**, y ésas sí crecen: de **9 a 909 por
semana en ocho semanas**, 24 tools distintas, actividad los 55 días, con ráfagas de hasta
42 llamadas por minuto. La comparación honesta no es 97.000 contra 2.470: es **3.240 MCP
contra 2.464 de la API, que son de una sola persona** (la key `changa`, 77 días activos,
un endpoint, sin facturar).

Tres agujeros impedían monetizar ese crecimiento, y los tres están tapados:

**Las llamadas útiles eran anónimas.** El server es stateless: `initialize` trae
`clientInfo`, los `tools/call` no. Las 3.240 llamadas reales no tenían `user_id`,
`api_key_id` ni cliente — mientras los handshakes de los bots sí tenían nombre. Se agrega
`origen`, hash con sal de (ip + user-agent) truncado a 16, que permite unir las dos puntas
en SQL. Agrupa sesiones; no identifica personas ni es reversible a la IP.

**La única puerta de captura estaba cerrada para su público.** `crear_alerta_precio` —la
única tool de escritura— exigía `webhook_url`. Un productor hablando con un asistente no
tiene un endpoint https, así que la única forma de dejar un dato de contacto era
inaccesible para quien debía usarla. Se veía en el uso: **3 llamadas en dos meses** contra
429 de la tool de consulta más pedida. Ahora acepta `email` —la tabla y el cron ya lo
soportaban— y nace con `source: 'mcp'` para poder medir si el canal convierte
(`20260831_price_alerts_source_mcp.sql`).

**Las respuestas no llevaban al sitio.** Cero UTMs en todo el server, y la tool más usada
devolvía el número y nada más: el agente se quedaba con el dato y nosotros
desaparecíamos. Cada tool de lectura cierra ahora con la página de la que salió el dato,
con UTM, resuelto en el dispatcher (un lugar, 20 tools). Es una **línea de fuente, no un
anuncio**: le da al asistente la cita que igual quiere mostrar. Ensuciar la respuesta con
oferta sería contraproducente — un agente que recibe ruido comercial deja de citarnos.

La cuenta que ordenó la prioridad: cobrar la llamada son centavos (3.240 × US$0,05 =
**US$162** en dos meses); convertirla en visita la pone frente a informes de ARS 19.900.
**El puente vale más que el peaje**, así que no se cerró nada de lo que estaba abierto.

`mcp-doctrina.test.ts` sostiene las reglas —la alerta no vuelve a exigir webhook, las
respuestas no pierden la fuente, ninguna tool de lectura queda sin destino—: se rompen
solas con un cambio bienintencionado y no se nota, porque el server sigue respondiendo
200. Las cuatro superficies MCP quedan sincronizadas.

## [1.199.0] — 2026-08-30

### El sitio empieza a cobrar por el dato

Hasta acá el ingreso recurrente era **cero**: la única PRO activa estaba otorgada a mano,
las cuatro API keys vivas no facturaban, y `guia_purchases` tenía cero filas. Esta versión
arma el circuito de cobro completo y le pone encima seis productos, cada uno con meta en
pesos y fecha de muerte escrita antes de lanzarlo.

**El panel productivo departamental** (`scripts/build-panel-productivo.mjs` →
`lib/productividad/panel.ts`). La serie oficial de MAGyP/SIGSA persistida: 502
departamentos, 24 jurisdicciones, 2012-2025. De ahí sale el **índice terneros/vaca por
departamento**, que no está publicado como serie en ninguna fuente.

El origen está sucio y el script lo declara en vez de disimularlo:
- La columna "sin tilde" **lleva tildes** (`ENTRE RÍOS` sólo en 2025) y tiene errores de
  tipeo vigentes: `BIEDMA` por Viedma, `MBUCURUYA`, `USUHAIA`, `RIO SENGUERR`.
- **25 departamentos renombrados a mitad de serie** — `9 de Julio` → `Nueve de Julio`,
  `Coronel de Marina Leonardo Rosales` → `Coronel Rosales`. Sin mapearlos, Nueve de Julio
  de Santa Fe (2.158 establecimientos) quedaba partido en dos mitades.
- **Capitán Sarmiento 2012-2018** trae dos filas por año: la chica es General Sarmiento
  mal etiquetada. Se suman y el ruido queda declarado, no escondido.

Un guard falla el build si aparece un renombre nuevo sin mapear.

**El límite biológico del indicador.** En 33 de los 455 partidos publicables el cociente
supera lo que un rodeo puede parir: ahí los terneros se compran. La Cocha daría *417 % de
destete*. Esos partidos se marcan como invernada, no calculan destete y **quedan fuera del
ranking de eficiencia** — antes salían primeros en un indicador que no les corresponde.

**478 fichas públicas** (`/productividad/…`) con `Dataset` en el schema. Es el activo de
búsqueda, no el producto: publica gratis lo que nadie publica y deriva al informe.

### Seis productos, con kill switch en el código

`lib/productos-datos.ts` — cada uno nace con su meta en pesos, su fecha de corte y **qué se
hace si no llega, escrito de antemano**. Panel en `/admin/productos`. Existe porque en este
repo ya había dos features con cero uso en 48 usuarios que nunca se apagaron: nunca hubo un
criterio escrito para apagarlas.

| Producto | Precio | Corte |
|---|---|---|
| Canon de arrendamiento · 49 zonas | 19.900 | 24-oct |
| Productivo departamental · 455 partidos | 19.900 | 21-nov |
| Valuación de campo · 67 zonas | 24.900 | 30-nov |
| Prospección provincial · 22 provincias | 65.000 | 21-nov |
| Parte semanal del mercado | 9.900/mes | 28-nov |
| PRO abierto | 9.900/mes | 31-dic |

Un test impide publicar un producto sin generador de PDF: **no se cobra lo que no se puede
entregar**. Otro impide que el sitemap declare una landing sin página.

### El cobro, de punta a punta

- **Compra única** (`informe_purchases`) — entitlement por email, PDF estampado, no vence.
- **Suscripción** (`producto_subscriptions`) — con la regla del repo: cancelar **no corta
  el acceso**, se honra hasta `current_period_end`. La decisión vive en un solo lugar
  (`lib/informes/acceso.ts`) porque hay dos vías para tener un entregable y mezclarlas en
  cada ruta es como se cuelan los agujeros.
- **La baja en Rebill, resuelta.** El endpoint es `PATCH /v3/subscriptions/{id}` — se
  encontró sondeando la API: es el único verbo que responde *"Subscription not found"* en
  vez de *"Cannot PATCH"*. Como el body no se puede inferir sin documentación, la
  implementación **prueba y verifica**: intenta los shapes probables y **confirma por GET
  que la suscripción dejó de estar activa**. Un 200 no alcanza — si la API acepta el PATCH
  e ignora un campo que no conoce, seguiría cobrando. Si no se puede confirmar, sale un
  mail a operaciones con el id.
- `redirectUrls` completos (rechazo y cancelación), que antes sólo tenían `approved`: una
  tarjeta rechazada dejaba a la persona varada sin señal de vuelta.

### PRO abierto, y qué NO se gatea

`lib/plan-pro.ts` — un plan personal que puede contratar cualquiera, sobre tres funciones:
histórico profundo, exportación y alertas más allá de la primera.

**Nada de lo que estaba abierto se cerró.** Queda gratis y con un test que lo sostiene: el
número del día, los precios por firma con su `DatasetSchema`, los feeds `webcal`, las 56
guías, el comparador y `/mercado/spread`. Esa superficie es el motor de descubrimiento —799
sesiones de Copilot y ChatGPT en diez semanas— y `/mercado/spread` es la página más leída
del sitio, con 5,7 % de conversión.

Hay **dos gates distintos y no se mezclan**: `ProReveal`/`useSessionTier` es el de login y
sigue forzando `pro` para todos; `PremiumGate`/`usePremium` es el de pago. El CSV mantuvo
su desbloqueo por coins de karma y PRO se sumó como segunda llave, no como reemplazo.

### La alerta que casi nunca suena

Suena cuando el promedio de 20 ruedas del novillo en dólares se aparta más de ±12 % del de
las 20 anteriores; después calla 30 días. **Backtest corriendo la regla día por día sobre
1.729 ruedas: 46 disparos en 11,6 años = 4,0 por año.**

Ataca el precedente: la feature de alertas configurables tiene **0 usos en 48 usuarios**. La
diferencia es que acá el umbral no lo pone el usuario — lo fijamos, lo publicamos y decimos
cuántas veces al año va a sonar antes de que se anote.

### PDF imprimibles

`lib/pdf/estilo-impreso.ts`: ningún bloque relleno de más de 15 mm. La tapa de la guía de
apertura era **una hoja A4 entera de negro**; la cabecera del informe de canon, una barra de
42 mm. `aWinAnsi` salió a módulo propio y se amplió a `≥ ≤ × ÷ ≈`: un símbolo sin sanear se
imprime como `!` en un PDF que alguien pagó.

### PRO Territorio y el padrón de partidos

`lib/territorio/partidos.ts` — `mag_consignataria_sales_lots.localidad` **no son
localidades: son partidos**, con las abreviaturas del mercado. 38 de 117 no matcheaban;
ahora resuelven 115 (98,3 %) y los 2 restantes no son bonaerenses y se descartan declarados.

Verificado sobre las casas más grandes: *"Trenque Lauquen: 79 productores mandan al MAG
desde ahí y ninguno es tuyo"*. Y Colombo y Magliano tiene **1 de 68 remitentes en Adolfo
Alsina** — 1 % de cuota en un partido donde ya opera.

También se reparó la **Ñ que el origen sirve rota**: 195 filas donde `CAÑUELAS` entraba como
una localidad distinta de sí misma. No era nuestro decoder — son los bytes de U+FFFD que
publica el MAG.

### Guía de proveedores

`/proveedores` — empresas que le venden a la cadena. **El contacto del proveedor no se
publica ni vive en el código**: el repo es público y quedaría indexado en GitHub. Va en
`proveedor_contactos` (service-role) y se lee sólo al derivar un lead.

### Cuatro artículos que explican los productos

`/como-se-tasa-un-campo`, `/senal-o-ruido-precio-hacienda`,
`/terneros-por-vaca-de-tu-zona`, `/relacion-maiz-novillo`. Enseñan algo verificable y dicen
también lo que **no** se puede afirmar con ese dato. De 52 guías a 56.

### Privacidad

- `mag-remitentes-history.json` **borrado** — 496 remitentes con nombre, ningún módulo lo
  importaba.
- `senasa-habilitados.json` — **domicilio podado** del snapshot, del tipo y del scraper.
  Eran 870 domicilios con su titular al lado, que ninguna vista usaba. El resto es el
  registro público de SENASA y la ficha lo muestra a propósito.
- El panel departamental publica sólo partidos con **≥ 10 unidades productivas**: San
  Isidro tiene 1 UP y 2 cabezas, y ahí el agregado describe un establecimiento concreto.

De 3.700 a **4.193 páginas**. 287 tests.

## [1.198.0] — 2026-08-24

### El panel de la consignataria deja de estar vacío

Hasta acá, una casa que entraba veía ceros: el sitio le contaba lo que pasaba *en el
sitio*, no en su negocio. Esta versión le muestra lo que su propio sistema no puede
darle — el cruce contra el resto del mercado.

**Para las 22 casas del Mercado Agroganadero** (`lib/reports/`):
- **Tu cartera** — qué remitentes dejaron de consignar comparado contra *su propio*
  ritmo, y cuáles están operando en otra casa. La regla ingenua ("45 días sin operar")
  daba 147 alertas para una firma; contra la cadencia de cada cliente da 8.
- **Cómo vendiste contra el mercado** — precio por categoría contra el promedio de las
  22 casas. Nunca promedios generales: una casa que vende más terneros tiene un $/kg
  más alto sin vender mejor.
- **Tu lugar en el Mercado** — cuota sobre cabezas operadas y puesto entre las 22.

**Para las 109 del interior**, que no rematan en Cañuelas y no tenían nada:
- **Tu agenda en la zona** — con qué casas compartís fecha, qué días están libres en tu
  provincia y quién más remata cerca. Gratis: es lo que le demuestra a una casa del
  interior que el panel la mira a ella.

**Bandeja de entrada** — todas las señales en una lista ordenada por lo que está en
juego, no por fecha. Iconografía de marca.

### Cuatro bugs que devolvían números equivocados sin fallar

`.limit(50000)` **no anula el tope de 1.000 filas de PostgREST**: no da error, devuelve
menos y no avisa. Estaba en cuatro lugares y en todos producía un número plausible y
falso:
- **Intel de mercado** — el total de una firma cambiaba según a quién más siguieras
  (Blanes daba 1.499 sola y 1.377 con Colombo).
- **MCP `actividad_consignatarias`** — el ranking salía del 26% del mercado, en una
  herramienta que se cobra.
- **Benchmark de precios** — promedios calculados sobre el 12% de los lotes.
- **Lista de firmas del MAG** — devolvía 2 de 22.

### Otros arreglos

- **Los links de WhatsApp no abrían**: faltaba el 9 de celular argentino. Afectaba a
  todo el outreach del Ovejero desde el 1-ago.
- **El registro estaba partido**: 26 perfiles públicos sin fila en la base — entre
  ellos Arzuaga, que no podía recibir un lead. Ahora son 0.
- **El clic de WhatsApp no dejaba lead**: 2.245 vistas de perfil y una sola fila
  registrada. La sesión existía y no se guardaba.
- **"+500 productores"** era falso por 5,5× (la lista tiene 90). Reemplazado en los
  seis lugares donde estaba por lo que el código hace de verdad.
- **La Ñ perdida en el scrape**: `CABAï¿½A` → `CABAÑA` (208 lotes).
- **Ids de remate colisionaban** entre los cargados por la firma y los scrapeados.

### Autoservicio

- Una firma cuyo email coincide con el del registro **abre su panel sola**, sin
  aprobación manual. Cubre al 78%; el resto sigue pasando por revisión.
- El Ovejero vigila los claims pendientes y los pone primeros en el digest.
- `lead_activity` — bitácora append-only por lead, con export CSV.
- `promotion_campaigns` — distribución auditable: a cuántos les llegó cada remate.

### Gate

El contacto de un lead y los bloques del Mercado son PRO. Una firma FREE ve la **forma**
de cada bloque con datos de ejemplo, no los suyos difuminados: el blur deja el dato real
en el HTML, y acá son nombres de terceros.

## [1.197.0] — 2026-08-19

### La guía que se vende

Primera línea de ingreso **no recurrente** del sitio: *Cómo abrir tu consignataria
de hacienda*, un PDF de 53 páginas a **ARS 100.000**, comprable por Rebill sin
necesidad de tener cuenta.

Hay 107 consignatarias con actividad relevada en el país y ninguna publicó nunca
cómo se abre una. La guía cubre los seis frentes —matrícula de martillero,
sociedad y ARCA, **SIOCAL** (el registro que reemplazó al RUCA en abril de 2025 y
que casi ningún material del rubro refleja todavía), Registro Fiscal RG 3873,
habilitación SENASA del predio bajo Res. 924/2020, y la plata— más el circuito
del remate, la liquidación renglón por renglón, el descalce financiero, el plan
de marketing digital, y un módulo de posicionamiento (auditoría Ries & Trout +
concepto único) para las firmas que ya operan.

**Cómo funciona la plata.** El sales page `/como-abrir-una-consignataria` publica
gratis el mapa completo —los seis frentes, con la normativa citada por artículo—
y cobra el paso a paso. El checkout es email-first: `POST /api/guias-premium/checkout`
crea un payment-link `isSingleUse` con `metadata.kind='guia_purchase'`, y la
Branch 3 del webhook de Rebill deja la fila en `guia_purchases`, que **es** el
entitlement. La descarga va por `/api/guias-premium/[slug]/download`: exige sesión
con el mismo email que compró, lee el maestro de `private/guias/` —nunca de
`/public`— y estampa *"Licencia personal de \<email\>"* al pie de cada página con
pdf-lib. Las compras aparecen en `/cuenta/guias`.

**Edición 2026 y factura A.** La guía se vende por estar al día: la tapa lleva el
sello *Edición 2026 · actualizada al 19 de agosto*, el sales page abre con el
bloque "por qué dice 2026", y el catálogo guarda `edicion` y `actualizacion` como
campos del producto. Cuando salga una edición nueva, el comprador la baja desde el
mismo link sin volver a pagar: el acceso está atado a su email, no al archivo.
En el checkout se pueden cargar **razón social y CUIT** para **factura A emitida por
Memola Medios SAS** — viajan en la metadata de Rebill y quedan en `guia_purchases.meta`,
así la emisión no depende de rastrear un mail. La guía se ofrece destacada arriba
del hub `/guias`, entre las 52 gratis.

El maestro se regenera con `pnpm guia:apertura` (Chrome del sistema vía Playwright;
tapa a sangre y cuerpo numerado pegados con pdf-lib). El contenido vive en
`scripts/guia-apertura/`, y `docs/guia-apertura/README.md` documenta el circuito
completo y cómo publicar una versión nueva.

## [1.196.0] — 2026-08-19

### La cuenta, en el medio del camino

Las acciones clave dejan de ser anónimas. El modelo es **preview + detalle bajo
login**: la página sigue siendo indexable con lo básico —fecha, lugar, tipo,
cabezas, identidad de la firma, número del día— y el detalle pide cuenta. Google
ve exactamente lo mismo que un visitante anónimo, así que no hay contenido
servido distinto al bot.

Piden cuenta desde ahora: el catálogo, el calendario y la fuente de cada remate,
más su referencia INMAG y el precio por categoría; los **datos de contacto** de
consignatarias y frigoríficos y los medios de pago; la serie histórica del
novillo, el histórico por categoría y la década completa del INMAG; el resultado
de las herramientas del productor (neto en mano, ¿vendo ahora?, spread,
estacionalidad); el desglose de la valuación de campos; y la consulta por un
campo publicado.

La primitiva es `LoginGate` (`src/components/LoginGate.tsx`) — cliente a
propósito, porque leer la cookie en el server volvería dinámicas las landings
SSG. Su prop `preview` conserva la forma de la página para el anónimo, y un
placeholder de altura fija evita el salto de layout mientras resuelve la sesión.
`ProReveal` deja de ser el passthrough en que había quedado al retirarse PRO
Usuario y vuelve a ser gate: ahora de cuenta, no de plan. Las herramientas del
productor siguen siendo gratis — gratis no es lo mismo que anónimo.

Dos cosas quedaron **fuera** del gate a propósito. Los precios observados de cada
firma, porque van con `DatasetSchema` y son una de las piezas citables del plan
GEO: taparlos mientras el schema los declara es inconsistente y regala la cita.
Y los bloques de relacionados de la ficha de remate, que son los caminos de
rastreo entre las ~2.700 URLs: cerrarlos rompe el enlazado interno, no la
conversión.

Las descargas se cierran del lado del servidor, no de la interfaz:
`src/lib/gate.ts` gatea el CSV de remates y el PDF de reporte —navegación del
browser a `/login?next=…`, fetch a 401 `needsAuth`— y deja pasar los requests con
API key, que ya tienen su propia autenticación y cuota. `/exportar` y
`/calendario-exportar` pasan de pedir un email a pedir la cuenta. Los feeds
`webcal://` siguen abiertos: los descargan los servidores de Google Calendar y
Apple, sin cookies, y gatearlos rompería todas las suscripciones vivas.

Límite conocido: en las landings estáticas el gate es de interfaz. El contenido
tapado viaja igual en el payload de la página, porque no hay sesión en build
time. Alcanza para el objetivo —que el productor cree cuenta— pero para el dato
de contacto, donde el lead es nuestro, falta sacarlo del payload estático y
servirlo desde un endpoint con sesión.

Segundo cambio de fondo: **el marcador vuelve a contar**. La integración con
howmuchusers.wtf de v1.195.2 perdía todos los `user.created`. El POST salía como promise
descartado con `void` justo antes del redirect de `/auth/callback`, y Vercel mata
el fetch en vuelo cuando la función devuelve su respuesta —el mismo motivo por el
que `ops.logEvent` usa `waitUntil()` desde v1.14.0—. El tablero mostraba 33
usuarios (la base importada) contra 34 en `auth.users`. Ahora el envío va dentro
de `waitUntil()` y loguea el rechazo en vez de fallar en silencio.

## [1.195.2] — 2026-08-17

### El marcador público

La plataforma reporta sus usuarios reales a **howmuchusers.wtf**, el marcador
donde una startup publica crecimiento verificado en lugar de números declarados.
`src/lib/hmu.ts` (secret key, server) manda `user.created` en cada alta y
`session.started` en cada login desde `/auth/callback`, con clave de
idempotencia por usuario; `src/lib/hmu-client.ts` (public key, browser) manda
`page.viewed`. `scripts/hmu-import-users.mjs` sembró la base histórica de
`auth.users` — **solo UUID y fecha de alta; ningún dato personal sale del
proyecto**. Tres variables nuevas en Vercel: `HMU_SECRET_KEY`, `HMU_PUBLIC_KEY`
y `NEXT_PUBLIC_HMU_PUBLIC_KEY`.

*(El envío de eventos server-side nació roto y se corrigió en v1.196.0.)*

## [1.195.1] — 2026-08-10

### Que no haya cuadro negro

Tres correcciones sobre el remate en vivo, todas del mismo linaje: fallar en
silencio se ve como un sitio roto.

**El reproductor mostraba una caja negra.** `/remates/en-vivo` auto-abría la
primera transmisión del día sin mirar si estaba al aire — a las 3 de la mañana,
con el remate anunciado para las 13:30, el embed de canal devuelve negro con
HTTP 200 y sin error de consola. Ahora la pared auto-abre solo lo que está al
aire (`enVivoAhora`, calculado con `getEffectiveStatus` en hora argentina, la
misma función que decide el badge del resto del sitio) y, si no hay nada, lo
dice y avisa a qué hora arranca la primera.

**Y aun estando al aire, el canal podía no estar transmitiendo.** Los streams
"probables" eran una suposición nuestra: que un remate figure a las 13:30 no
significa que la firma esté transmitiendo — puede arrancar tarde, ir por otro
lado o no transmitir esa feria. Para los remates de hoy —un puñado, no
doscientos— ahora se le pregunta a YouTube si el canal tiene transmisión en
curso y se embebe **ese** videoId; si no lo hay, la tarjeta cae al link del
canal, que es la respuesta honesta.

**El capturador nunca escribía el transcript, y se colgaba sin decirlo.** El
Sink tenía `heartbeat()` y `emit_lots()` y nada más: la migración y el lado que
lo muestra estaban hechos, el que lo guarda no —por eso `live_remate_transcript`
estaba en cero—. Se sumó `emit_transcript()`, el latido salió del bucle de
chunks (una captura sin audio dejaba `last_seen` congelado y la sesión "live"
para siempre) y una captura muerta ahora se detecta, informa los códigos de
salida de yt-dlp y ffmpeg, marca la sesión en `error` y sale con código 1.

De paso, `database.types.ts` se regeneró desde prod (86 tablas): el DRIFT de
`live_remate_transcript` era falso —la tabla existe, el archivo de tipos estaba
viejo— y `/remates/en-vivo` pasó a resolver el video en vivo desde nuestra
propia señal (`live_remate_session` con `last_seen` fresco de 20 min) antes de
sondear el canal de YouTube.

## [1.195.0] — 2026-08-10

### La puja como ticker de mercado

El precio del remate ahora se ve como una cotización en vivo: `<PujaLive>`
reproduce la escalera de pujas del cantaleo (cada precio cantado, extraído
por bloque con bandas de plausibilidad kg/cabeza) a ~1 por segundo — número
grande de terminal que parpadea **verde cuando sube**. Que es casi siempre,
porque en un remate la puja solo sube; el rojo existe solo para el reset del
lote siguiente. Montado en el ticker de `/remates/en-vivo` y en el strip de
la ficha, rotulado "canto reproducido · ~1 min detrás del vivo".

Columna nueva `pujas jsonb` en `live_remate_transcript` (aplicada en prod).

## [1.194.0] — 2026-08-10

### El cantaleo, subtitulado

La transcripción cruda del martillero llega a la pantalla: nueva tabla
`live_remate_transcript` (bloques de Whisper, escritura service_role, lectura
pública), el payload de `/api/live-remate` gana `transcript[]`, y tanto el
ticker de `/remates/en-vivo` como el strip de la ficha muestran el cantaleo
como subtítulo en vivo con cursor palpitante — rotulado "transcripción
automática", junto a los precios preliminares.

## [1.193.0] — 2026-08-10

### El remate en vivo llega a la ficha de la firma

El ticker de remate en vivo deja de vivir solo en `/remates/en-vivo`: ahora la
**ficha de la consignataria** muestra su propio remate mientras ocurre —
transmisión de YouTube embebida y promedios corrientes por categoría en la misma
pantalla, actualizados cada 8 segundos (`LiveRemateFichaStrip`, montado en el
perfil; solo renderiza si la sesión activa pertenece a esa firma vía la nueva
columna `consignataria_slug`).

Segundo cambio de fondo: **precios por cabeza**. Los remates de cabaña
(reproductores) cantan en millones por animal, no en $/kg — la tabla
`live_remate_lot` gana la columna `unidad` (`kg`/`cabeza`), las medianas se
agrupan por categoría+unidad para no promediar peras con manzanas, y el ticker
y el strip rotulan `/cab` o `/kg` según corresponda.

El worker que alimenta esto (pipeline remate-feed: Whisper local + gpt-oss-20b
con consenso de banda) corre off-Vercel; las migraciones
`20260810_live_remate_consignataria_slug` y `20260810_live_remate_lot_unidad`
ya están aplicadas en prod. El precio sigue rotulado siempre como
"lectura automática · preliminar".

## [1.192.0] — 2026-08-10

### La tierra medida por zona, el cluster de campos y el lead que es nuestro

El día más largo de la inmobiliaria rural. Tres relevamientos cruzados, 73 páginas
nuevas y una corrección de rumbo en cómo se captan los leads.

**La base de tierra: de 11 filas a 67** (15 provinciales + 52 zonas). Cruce de
tasadores con serie publicada (Compañía Argentina de Tierras, CAIR), catastro con
modelo espacial (IDECOR Córdoba, 26 departamentos) y 506 avisos de venta relevados
—que son precio *pedido* y se ajustan ~15% antes de compararlos con valores de
operación—.

- **Nuevo campo `aptitud`.** La tierra agrícola NO se valúa con canon ganadero: la
  zona núcleo vale US$18.500/ha porque produce soja, no porque críe novillos, y
  tasarla en kilos de hacienda daba un número muy por debajo del mercado — *plausible*,
  que es el peor tipo de error. Si la zona es agrícola, la vía de renta no se calcula
  y la UI lo dice.
- **El promedio provincial engaña.** Dentro de Buenos Aires hay **5,8×** entre la zona
  núcleo y la cuenca del Salado; dentro de Córdoba, **42×** entre Marcos Juárez y Minas.
  Dos filas viejas estaban mal etiquetadas: "Buenos Aires 3.300" era el valor de cría
  del Salado y "Córdoba 800" el del norte árido.
- **El canon relevado manda sobre el supuesto del 30%.** Con 30 observaciones reales
  (avisos vigentes + estudio de la UNNE sobre Corrientes), los años de arrendamiento
  salen de dividir el valor de la hectárea por lo que se paga de verdad. Corrientes
  pasó de 35 años (supuesto) a **18,1** (dato) — prácticamente lo mismo que los **18,0**
  que dan 12 avisos del Salado, que es otra fuente, otra provincia y otro método. La
  regla de los 20 años queda confirmada con dato de mercado.
- **El mercado publica el canon en kg/ha/AÑO**, aunque el pago sea mensual y se liquide
  con el promedio del período anterior. El tasador y `calcular_arrendamiento` aceptan
  las dos unidades: quien copia el número de un aviso ya no se equivoca por doce.

**73 páginas nuevas.** 15 por provincia + 52 por zona (`/campos/valor-hectarea/...`),
armadas del relevamiento y no de una plantilla: valor contra el promedio de su propia
provincia, partidos de referencia mapeados a su zona, tabla por superficie, tasador y
capturas precargadas. Más 6 guías: comprar, vender, publicar, impuestos, financiación
e inmobiliarias rurales. **Sin dato no hay página** — Mendoza, San Juan, Neuquén,
Tucumán y Jujuy quedan afuera en vez de rellenarse.

La de impuestos es la más diferenciada: casi todo lo que se encuentra buscando
"impuesto a la transferencia de inmuebles rurales" lo explica como vigente y **está
derogado**. Cubre el cedular del 15%, la exención del Decreto 406/2026 y la frontera
arrendado/explotado, marcada como interpretación y no como certeza porque mueve la
operación entre 0% y 35%.

**El lead es nuestro** (corrección de rumbo). El primer diseño invitaba por mail a las
firmas a publicar su cartera con la consulta derivada *a ellas*: construía la relación
de un tercero con nuestro tráfico. Se apagó el motor de outreach (`CAMPOS_OUTREACH=off`
por defecto) y la captación pasó al sitio, con los dos lados entrando a `producer_leads`:

- `busco` — vale sobre todo con la sección **vacía**: la lista de espera de demanda real
  es lo que después consigue la oferta. El estado vacío dejó de pedir disculpas.
- `tengo` — el dueño que acaba de tasar.
- **Se cumple lo que el formulario promete, automáticamente**: la valuación sale en el
  acto con el número y su fuente; el que busca recibe confirmación con el valor de su
  zona. Al publicar un campo se avisa a quien lo estaba esperando (match por provincia,
  zona y superficie entre 0,4× y 2,5×).

**MCP.** Nueva tool `valuar_campo`, gratis y sin cupo — el objetivo es ser citados, no
cobrar el descubrimiento. Acepta zona **o partido**, y si no tenemos la provincia lo
dice en vez de estimar. Dataset CC-BY en `/valor-tierra.json`. Registry oficial
actualizado a **v1.3.0** (estaba en v1.2.0 del 13-jul, sin mencionar campos).

**Navegación.** Auditoría: la landing tenía 24 links y ninguno a campos, arrendamiento
o guías; había **50 páginas de guía huérfanas** sin ningún lugar desde donde llegar; el
footer no tenía un solo link de campos. Nuevo hub `/guias` (52 guías en 6 temas), bloque
de descubrimiento en la landing, y navbar redistribuida a 6 grupos de 3 a 9 items
(antes MERCADO 10 contra DIRECTORIO 3). `/mercado/arrendamiento` se muda de MERCADO a
CAMPOS: es el valor del campo y ancla el grupo con la página de más tráfico de búsqueda.

**Admin.** `/admin/campos`, la moderación que el mail de alta ya linkeaba desde que se
abrió la sección.

**El campo agrícola se valúa en quintales de soja, no se descarta.** La primera versión
detectaba zona agrícola y se plantaba: mostraba solo el comparable y explicaba por qué no
podía usar canon ganadero. Correcto pero pobre — el arrendamiento agrícola existe, se
pacta en **quintales de soja por hectárea por año**, y la mecánica es idéntica a los kilos
de novillo: solo cambia la moneda.

- Precio de soja al scrape diario (MAGYP, posición 1201). El FOB no sirve directo: el
  arrendamiento se liquida con el **disponible**, así que la conversión queda explícita en
  `FOB_A_DISPONIBLE = 0,70`, con nombre, para poder corregirla cuando cambien las retenciones.
- Cada zona agrícola tiene rinde de soja y canon en qq/ha/año, derivado del **35% del
  rinde** —la relación con la que se pacta, espejo del 30% del lado ganadero— salvo donde
  hay canon publicado: zona núcleo 21 qq y Marcos Juárez 19,5 qq mandan sobre el derivado.
- El slider del tasador cambia de moneda según la zona; el MCP, las páginas de zona y
  `/valor-tierra.json` dan el número agrícola.
- **El precio de soja viaja con su fecha y se marca si envejece.** Toda la valuación
  agrícola cuelga de ese número y, si el scrape se cae, el resultado sigue saliendo igual
  de convincente. Pasadas tres semanas sin dato nuevo, las tres superficies lo avisan.

Los rendimientos que salen son coherentes con el mercado: zona núcleo 3,7% de renta y 27
años de arrendamiento, Córdoba agrícola 4-5%, valles de San Luis 8-11%. **La tierra
agrícola cotiza a menor renta que la ganadera** — se paga más caro por hectárea y rinde
menos, porque es más líquida y más disputada.

## [1.191.0] — 2026-08-09

### El canon en kilos por MES, y el tasador de campos

Tres correcciones de fondo a la inmobiliaria rural, dictadas por cómo funciona el
negocio de verdad.

- **El canon se pacta por MES, no por año**, y se liquida con el **promedio del mes
  anterior** del novillo — no con el índice del día. Corregido en la base
  (`precio_kg_ha_mes`), en el alta, en el listado y en la ficha.
- **`/campos/valuar` — tasador de campos.** Cruza dos vías: lo que el campo
  **renta** (el canon anualizado por los años de repago de su región) y lo que se
  **paga** en la zona (relevamiento propio de 11 provincias con mediana y rango
  p25-p75). Muestra dónde cae el campo dentro del rango real de su provincia, con
  el canon en un slider que mueve la valuación en vivo. Las dos vías convergen
  dentro del 1-5% en las 11 provincias — Buenos Aires da 21 años de canon, que es
  la regla de los veinte años que se usa en el campo.
- **"Por hectárea" ahora es el valor de venta**, no el canon. En la ficha, si el
  precio pedido se aparta de la estimación, se dice cuánto y para qué lado.
- Nueva base `tierra-por-kilo.json`: US$/ha, rango, productividad en kg/ha/año y
  dólares por kilo de producción anual, por provincia y región.

## [1.190.0] — 2026-08-08

### Inmobiliaria rural: campos en arrendamiento y venta

/mercado/arrendamiento era la página con más tráfico del sitio (22% de los clicks
de búsqueda) y generaba leads de gente **buscando** campo, sin un solo campo para
ofrecer. El Ovejero no tenía qué cruzar. Ahora hay oferta.

- **`/campos`** — listado público, arrendamiento y venta separados.
- **`/campos/[slug]`** — ficha con el cálculo que ningún portal inmobiliario hace:
  el canon se publica en **kg de novillo por ha por año** (como se pacta) y el
  sitio lo convierte a pesos y dólares **con el índice del día**, mostrando mensual,
  anual y por hectárea. El monto se mueve con el mercado y se explica por qué.
- **`/campos/publicar`** — alta gratis en dos minutos, con preview en vivo: al
  cargar los kilos, el formulario muestra al instante cuánto es por mes.
- **Contacto del oferente nunca público**: las consultas entran como
  `producer_leads` (source `campo:<id>`) y las conecta José — misma regla que El
  Ovejero, la relación no se regala.
- **Moderación**: todo entra `pendiente` y sale publicado tras revisión.
- **El Ovejero ahora cruza los leads contra los campos publicados**, no solo
  contra otros leads.

## [1.189.2] — 2026-08-01

### Fix crítico: el blast de El Corredor mandaba la edición del mes anterior

El 1-ago salió el mail rotulado y linkeado como **Junio** aunque Julio ya estaba
publicado: la edición de Julio nunca se anunció a los 62 suscriptores.

**Causa raíz — dos fallas encadenadas:**
- `blast/route.ts` importaba el manifest de forma **estática**
  (`import manifest from '…/manifest.json'`), así que quedaba congelado en el bundle
  del build. La ruta era `force-dynamic`, el JSON no.
- El paso "Wait for Vercel deploy" hacía `sleep 90` y **solo imprimía** el ym: no
  verificaba nada. Un build de ~3.400 rutas tarda 2-4 min → el blast pegaba contra
  el deployment anterior, cuyo bundle tenía el manifest del mes pasado.

**Fix en tres capas:**
- El manifest se lee **en tiempo de request** por fetch `no-store`: hasta un bundle
  viejo ve la edición correcta.
- El blast acepta `expected_ym` y responde **409 sin enviar** si el manifest live no
  coincide. Silencio recuperable > link equivocado a 62 personas.
- El gate del workflow ahora **poletea hasta 10 min** hasta que el manifest live sea
  la edición publicada, y **falla el job** si no llega (antes seguía de largo).

## [1.189.1] — 2026-08-01

### Fix: El Corredor publicaba texto editorial de ediciones viejas

La edición de Julio (publicada el 1-ago) salió con dos frases hardcodeadas de
ediciones anteriores. Los datos numéricos eran correctos —INMAG, volúmenes,
buckets y gráficos de julio— pero el texto envejecía sin que nadie lo notara.

- `render.py`: "flexibilidad para esperar **junio** mejora net-back" era un literal
  dentro de un f-string, escrito para la edición de mayo. Ahora usa el mes
  siguiente calculado (`MONTHS_ES[next_m]`) → "esperar agosto" en la de julio.
- `template.html`: el bloque "Próxima edición" prometía desde mayo que "en 90 días
  podremos reportar top remitentes" — y en agosto seguía diciéndolo, con la serie
  ya completa. Reemplazado por `$proxima_edicion`, calculado en
  `proxima_edicion_html()` a partir de la edición y de `SERIE_REMITENCIA_INICIO`:
  cuenta los meses reales de serie y cambia el mensaje al llegar a 3.
- PDF de Julio regenerado y republicado en la misma URL. El mail a suscriptores
  enlaza el PDF (no lo adjunta), así que la corrección alcanza a quien lo abra.

## [1.189.0] — 2026-07-29

### /licencia-datos: la prohibición se convierte en vidriera

Los términos ya protegían la compilación pero no ofrecían camino: prohibir sin
precio es fricción, con precio es producto. Nueva página pública con la política
de licenciamiento y los precios a la vista, sin pasar por un vendedor.

- **Qué NO licenciamos, dicho de frente**: el INMAG es índice y marca del Mercado
  Agroganadero — lo republicamos con cita, sin arrogarnos titularidad (coherente
  con /metodologia y con la sección 9 de /terminos). Tampoco los registros
  públicos subyacentes.
- **Qué SÍ**: calendario de remates compilado, directorio de consignatarias, base
  de frigoríficos, índices propios derivados (Índice de Liquidación, rankings de
  actividad), serie histórica archivada y normalizada en USD, y el servicio.
- **Tres niveles con precio publicado**: Atribución (gratis, con el formato de
  cita exacto) · Publicación ARS 150.000/mes · Producto desde ARS 400.000/mes ·
  más uso como referencia contractual, a medida (metodología versionada, aviso de
  cambios, derecho de auditoría).
- **Cláusula anti-minería en /terminos §9**: prohíbe minar para desarrollar
  productos de datos competidores y entrenar modelos con nuestras compilaciones
  sin acuerdo; deja explícitamente permitido que un asistente responda citándonos.
- **llms.txt** publica el formato de cita y la frontera de licencia — es lo que
  leen los motores que ya nos referencian (855 referidos de IA en 60 días:
  Copilot 651, ChatGPT 190).
- CTA sin fricción para quien ya publica nuestros datos: no es un problema, es una
  conversación.

## [1.188.1] — 2026-07-29

### Fix: spam de avisos de demanda + notificación de pagos x402

- **Bug de los 20+ mails por una demanda**: la idempotencia usaba el `id` numérico
  de remates.json, que se REASIGNA en cada scrape → remates ya avisados parecían
  nuevos. Ahora la clave es el slug estable del remate (migración
  `demanda_notificaciones_stable_key`). Además: UN email resumen por corrida (no
  un mail por remate), y la creación siembra TODOS los matches vigentes.
  Se registra antes de enviar: ante fallo, se pierde un aviso, no se duplica.
- **Aviso por email de cada pago x402 liquidado** (`sendX402PaymentAlert` →
  `LEAD_ALERT_TO`): monto, endpoint, payer y link a Basescan. Los intentos
  fallidos no mandan mail (ruido de probes) — quedan en `/admin/ops`.

## [1.188.0] — 2026-07-28

### El MCP se vuelve motor de revenue: alertas free, valuaciones, pagos x402 en USDC y captura de demanda

Auditoría funcional completa del 28-07 convertida en producto: el MCP deja de ser
solo lectura y pasa a capturar leads, cobrar en cripto y cerrar el loop
comprador→remate. 22 tools (antes 19).

- **Fix de datos INMAG_DATE** (`src/lib/inmag.ts`): 38 archivos fechaban el índice
  con `marketPrices.lastUpdate` (fecha del *scrape*) — el sitio decía "INMAG del
  27-07" con la rueda real del 24-07. Ahora toda etiqueta INMAG usa la última
  entrada de `inmag.series`; los "Actualizado:", maíz MAGYP, dólar y valores
  compuestos (spread, novillo en USD) conservan la fecha de scrape a propósito.
- **Lead magnet en `/que-es-una-consignataria`**: guía visual de 5 láminas
  (serie educativa on-brand, `marca/build_educativas.py`) como PDF
  (`public/descargas/`, excepción nueva en `.gitignore` — `*.pdf` global la
  silenciaba, mismo gotcha que El Corredor) gateado por email
  (`GuiaConsignatariaDownload`, source `guia-consignataria`).
- **`crear_alerta_precio` LIBERADA**: free tier sin API key — 3 alertas activas
  por origen (columna `origin_ip`, migración `20260728_price_alerts_free_tier`) +
  freno de 10 creaciones/día; key inválida sigue fallando (typo ≠ free); con key
  Enterprise sin límite. Los scorers de directorios MCP dejan de ver una tool que
  falla.
- **Valuaciones para agentes** (`src/lib/valuaciones.ts`): `valuar_tropa`
  ("¿cuánto valen 350 novillos en Formosa?") y `valuar_arrendamiento_campo`
  ("¿cuánto arrendar 3.500 has en Corrientes?") — ARS + USD blue/oficial,
  escenarios 40-100 kg/ha/año al índice haciinfo000013, cero datos inventados.
  Gratis 5/día por IP.
- **x402 (HTTP 402 + USDC en Base), implementado contra el spec v1 de Coinbase**
  (`src/lib/x402.ts` + `x402-handler.ts`): al agotar el cupo gratis, la misma
  consulta cuesta centavos — `/api/x402/valuar-tropa` US$0,05,
  `/api/x402/valuar-arrendamiento` US$0,10. verify + settle en el facilitator
  ANTES de responder; logging `x402_payment` en ops_events; env-gated
  (`X402_PAYTO_ADDRESS`, apagado = 503). Wallet receptora dedicada de Memola.
- **PRO Consignataria pagable en USDC** (`/api/x402/pro` + tool
  `contratar_pro_consignataria`): ARS 45.000/mes cotizado al blue del día,
  slug validado ANTES de cobrar, activación inmediata que replica el grant del
  webhook Rebill (extiende vigencia, preserva ids Rebill). Una consignataria —
  o su agente — activa PRO sin tocar un formulario.
- **Growth engine — demanda de compra**: "quiero comprar 300 terneros en
  Corrientes" → matching inmediato contra los remates programados + búsqueda
  viva. Tool MCP `quiero_comprar`, página `/quiero-comprar` (form público, en
  sitemap), tablas `demanda_compra`/`demanda_notificaciones`, cron
  `demanda-matching` (workflow 40 min post-scrape, idempotente) que avisa al
  comprador por email/webhook de cada remate nuevo que matchee, y lead interno a
  `LEAD_ALERT_TO` — complementa el motor de producer-leads de 1.187 del lado
  comprador de hacienda.

### Motor de lead-gen a performance + toda alerta al correo del founder

Primera pieza de captura de demanda del lado producto, **a comisión (1% sobre la
operación cerrada)** en vez de suscripción — pensada para firmas que no usan la web
(el ruteo fino lo opera el founder por WhatsApp desde el backoffice).

- **Tabla `producer_leads`**: lead ruteable con intención, zona, cabezas, valor
  estimado (cabezas × peso ref × INMAG), fee 1% y ciclo de vida
  (`new → routed → contacted → won/lost`). RLS service-only.
- **Captura acotada a arrendamiento** (`<LeadCapture>` en `/mercado/arrendamiento`):
  es el único contexto donde el visitante busca una contraparte — dos direcciones,
  *ofrezco mi campo* / *busco campo para arrendar*. Los calculadores y el detalle de
  remate NO piden contacto comercial → sin captura ahí.
- **Ruteo por zona** (`src/lib/leads/routing.ts`): matchea consignatarias por
  provincia, prioriza las `featured` (PRO); estima valor de operación y fee.
- **Board `/admin/leads`**: pipeline, fee potencial/ganado, rutear + cerrar leads.
- **Toda alerta de lead nuevo al correo del founder** (`LEAD_ALERT_TO`, configurable
  por env `LEAD_ALERT_EMAILS`): producer-leads, pre-ofertas y consultas de perfil
  (`/api/leads` — la firma en `to` y el founder en `bcc` si el perfil está reclamado,
  o directo al founder si no). Antes varias iban solo a `agro@memola`.
- Limpieza: se quitan los 10 badges "NUEVO" (`tag:"new"`) del nav de herramientas.

## [1.186.1] — 2026-07-19

### Fix: mails de fallo espurios de crons + CI que rompía el deploy de Vercel

Diagnosticado con logs reales + verificación adversarial (swarm de agentes):

- **Data Freshness Alert**: el cron `'0 1 * * *'` (22:00 ART) es best-effort y GitHub
  lo atrasa hasta cruzar la medianoche ART → "hoy" rota y compara contra el scrape de
  ayer (legítimo) → `exit 1` espurio casi a diario. 0 días sin scrape en el período
  auditado → 100% falsos positivos. Fix: tolerar hoy **o** ayer; si falta ≥1 día
  calendario entero la alerta vuelve a disparar (no se silencia).
- **Scrape Auctions**: el scraper corría OK y el job moría en `git push` por carrera
  non-fast-forward cuando otro commit aterrizaba en `main` entre el checkout y el push.
  Fix: push con rebase + reintento (5×).
- **CI check / deploy Vercel**: errores de ESLint (`react/no-unescaped-entities`,
  `prefer-const`) rompían **a la vez** el CI y el `next build` de Vercel (que falla
  ante lint) → doble mail de fallo por commit. Fix + regla: correr `next lint`
  (no solo `tsc`) antes de cada push.

## [1.185.0] — 2026-07-18

### MCP: histórico INMAG con fechas exactas + serie en USD

- **`desde`/`hasta` (YYYY-MM-DD)** en `get_inmag_historico`: rango exacto, incluida la consulta puntual (`desde=hasta` → "¿cuánto valía el novillo el 20-mar-2020?"). `dias` sigue como default.
- **`moneda: 'usd'`**: la serie convertida por dólar blue venta con último valor conocido a cada fecha (forward-fill) — la misma regla que `novillo_usd_series()` y las alertas. Blue leído paginado igual que el índice. Unidad explícita en header y JSON; nota de conversión en la respuesta.
- Dato citable que habilita: en pesos el índice hizo +25.608% desde 2015; **en dólares blue, +135%** (US$ 1,20 → US$ 2,82/kg vivo).
- Regenerados `database.types.ts` desde prod (DRIFT y ALLOWLIST del pre-commit a cero — eran falsos positivos por snapshot viejo + parser sin soporte one-liner del generador nuevo).

## [1.184.1] — 2026-07-18

### Fix: identidad v2 en todos los previews sociales (OG/Twitter)

Dos fugas de la marca vieja en las tarjetas de socials, detectadas al compartir `/mercado/spread`:

- **`src/app/twitter-image.png` (identidad v1, may-2026) cascadeaba como `twitter:image` a TODO el sitio** — X y las plataformas que caen a twitter:image mostraban el logo viejo aun donde el og:image ya era v2. Eliminado: el fallback pasa a `og-image.png` (v2).
- **48 páginas definían `openGraph` sin `images`**, pisando la herencia del root (quedaban sin og:image y las plataformas caían al twitter viejo). Se inyecta el asset v2 por sección: `og-mercado` (mercado/precios), `og-remates`, `og-frigorificos`, `og-image` (resto). Los 4 segmentos con OG dinámico propio (consignatarias/[slug], remates/[slug], inmag, /go) ya eran v2 y quedaron intactos.
- Se elimina `public/og-image-new.png` (identidad vieja, sin referencias).

## [1.184.0] — 2026-07-18

### MCP: histórico INMAG serie completa (2015→) + nota de era Liniers/MAG

- **`get_inmag_historico` cap 730 → 5.000 días** (≈ serie completa desde 2015-01-05, 1.713 ruedas). El cap era un guardrail arbitrario que escondía 9 de los 11 años del diferencial del producto. La respuesta sigue liviana: muestrea ~8 puntos sea cual sea la ventana.
- **Nota metodológica automática**: cuando el rango cruza el 2022-05-17 (primera rueda del MAG en Cañuelas; antes, Mercado de Liniers) la respuesta lo aclara y el JSON agrega `era_liniers_hasta` — un agente no debe citar "INMAG 2020" sin contexto.
- **Fix de truncado silencioso**: PostgREST capea cada request a 1.000 filas; al abrir la ventana, la serie volvía cortada en 2019 *presentándose como completa*. La lectura ahora pagina con `.range()` hasta agotar.

## [1.183.1] — 2026-07-18

### Fix MCP: negociación de protocolo hacia abajo (reconexión de Claude Code)

El `initialize` devolvía siempre la última versión soportada (2026-07-28) ante una versión desconocida. Un cliente que pide una intermedia (p.ej. 2026-03-26) no implementa la última y corta con "Server's protocol version is not supported" — le pasaba a Claude Code. Ahora `negotiateProtocolVersion()` baja a la más nueva soportada que no sea posterior a la pedida (fechas ISO comparan lexicográficamente); el header `MCP-Protocol-Version` usa la misma regla. Verificado en prod contra los 7 casos de negociación.

## [1.183.0] — 2026-07-18

### Auditoría técnica de SEO (ultracode) — 17 fixes de indexabilidad

Workflow multi-agente que reprodujo los checks de GSC crawleando el sitio + código (el token del API de GSC estaba caído): 30 hallazgos → 23 confirmados adversarialmente → 17 corregidos.

- **Sitemap:** excluye perfiles thin (noindex) — señal contradictoria — y deduplica por URL.
- **og:image:** `/og.png` (404) → `/og-image.png` en 19 páginas + JsonLd.
- **Structured data:** Event a `OfflineEventAttendanceMode` (Mixed exigía VirtualLocation), `startDate` con `-03:00`, url única por Event; Product con `image` y precio estable, plan a-medida con `priceSpecification.minPrice`; dedup Organization/WebSite (home↔layout); Dataset movido a sus páginas; perfil de consignataria unificado en un solo nodo LocalBusiness (con CUIT/image/areaServed).
- **Canonical:** `/remates/tipo/*` a www (antes non-www que redirige).
- **Metadata:** `/preofertas` sin marca duplicada; slug de consignataria inexistente con noindex explícito.

Quedan pendientes (LOW / decisiones): soft-404 en entidades inexistentes (quirk de prerender de Next), largo de titles/descriptions, canonical self en utilitarias.

## [1.182.2] — 2026-07-18

### SEO: menos crawl desperdiciado en superficies noindex

GSC reportaba 1.320 páginas "Excluida por noindex" — el grueso, superficies utilitarias que ya iban noindex pero Google igual crawleaba (`/go/*` redirects, `/login`, `/upgrade`, `/cuenta/`, `*/verificar` incl. `/frigorificos/verificar?cuit=`). Se agregan al `Disallow` del `robots.txt` (todos los agentes) → Google deja de visitarlas, se limpia el reporte y se recupera crawl budget para el contenido real. Los remates pasados ya resuelven con 301 (middleware). Los perfiles de consignataria con <2 remates siguen noindex por diseño (thin-content, decisión mantenida).

## [1.182.1] — 2026-07-18

### Fix: imágenes OpenGraph a prueba de 5xx (558 páginas en GSC)

GSC reportaba 558 páginas con error de servidor 5xx, todas imágenes OpenGraph de remates (`/remates/{slug}/opengraph-image`). `next/og` es pesado y el font-load (`readFile` de los `.ttf`) podía fallar en runtime bajo carga de crawl → 5xx que bloquea la indexación.

- **`loadOgFonts` (compartido):** ahora devuelve `undefined` en vez de tirar si no puede leer los fonts → `ImageResponse` cae a su tipografía por defecto. Protege TODAS las rutas OG (remates, consignatarias, mercado, go).
- **`remates/[slug]/opengraph-image`:** handler envuelto en try/catch → imagen mínima 200 ante cualquier fallo (datos, render, memoria). `runtime = 'nodejs'` explícito.
- Resultado: la ruta OG nunca responde 5xx. Re-validar en GSC ("Validar corrección").

## [1.182.0] — 2026-07-17

### Relación maíz/novillo: serie histórica completa (2015→) en /mercado/spread

Hasta ahora el spread maíz/novillo mostraba solo el valor del día. Se construye la **serie histórica mensual completa** con datos 100% reales:

- **Maíz FOB histórico** (`corn-fob-historico.json`): 139 meses (2015-01→2026-07) backfilleados del web service de MAGyP (posición HS 1005), vía `scripts/backfill-corn-fob.mjs`.
- **Ratio maíz/novillo** (`maiz-novillo-historico.json`): novillo INMAG en USD (dólar blue) ÷ maíz FOB en USD, mensual — mismo método que la lectura en vivo. Mín 2,39:1 (oct-2020, margen ahogado), máx 13,94:1 (feb-2026), último 12,31:1.
- **Chart histórico** server-rendered en `/mercado/spread` con línea de umbral 12:1 y stats mín/máx/último. La `/indices` refleja "histórico mensual + diario".
- El **% retención de vientres** (índice de liquidación, `/mercado/liquidacion`) ya tenía su histórico completo 1998-2025 (MAGyP + IPCVA) + Cañuelas 2026; queda a la par.

## [1.181.0] — 2026-07-17

### Publicidad de El Tigre retirada + datos estructurados Q&A (GSC) corregidos

- **El Tigre:** terminada la pre-oferta, se retira su entrada de `remates-especiales.json` (saca tarjeta expositor + módulo del perfil de Reggi). `getRematesEspecialesForSlug` ahora auto-oculta especiales con fecha pasada. La ficha `/preoferta/el-tigre` y su data quedan intactas.
- **Q&A structured data (GSC):** los 3 QAPage inline (frigorífico/CUIT, INMAG, arrendamiento) tenían campos faltantes — el de frigorífico sin `answerCount` daba **error** (89 elementos inválidos), y todos sin `author`/`datePublished`/`upvoteCount`/`url`/`text` (warnings, ~91). Nuevo builder `QAPageSchema` en `JsonLd.tsx` con todos los campos requeridos y recomendados por Google (fecha con zona ART, `datePublished` en vez del `dateCreated` problemático). Los 3 pasan por el builder.

## [1.180.0] — 2026-07-17

### Ficha de pre-oferta rediseñada (mobile-first) + pre-oferta como módulo PRO

**Rediseño de la ficha** (`PreofertaClient`, reusable para futuras pre-ofertas):
- **Mobile:** navegador de lotes como **strip horizontal sticky arriba** (antes estaba sepultado en un scroll anidado al fondo — inusable). Tap → sube al detalle.
- **Jerarquía clara:** header limpio (pills de estado + countdown), video, datos, y el bloque de **valor + pre-oferta arriba** (accionable primero), con el argumento genético y las condiciones como respaldo debajo.
- **Widget de oferta con divulgación progresiva:** "Valor actual del lote" prominente + un solo botón "Pre-ofertar"; el formulario (monto, identidad, localidad, consentimiento) se despliega al tocarlo — se acabó el muro de inputs. CTA en **cielo** (acento de marca) en vez de rojo. Inputs apilados en mobile. Estado cerrado explícito.
- Desktop: sidebar de catálogo sticky y prolija, con viewship por lote.

**Pre-oferta como beneficio PRO Consignataria:** "Módulo de pre-oferta (lotes con video + captura de leads)" listado en `/planes` y en el pitch de upgrade del perfil.

## [1.179.2] — 2026-07-16

### Viewship en el catálogo + "Cartelera" pasa a "Catálogo"

- El conteo de vistas únicas (👁 N) ahora también aparece en cada card del catálogo de lotes, junto al interés. Sin actividad, la card muestra el corral.
- La columna lateral de lotes se llama **Catálogo** (antes "Cartelera").

## [1.179.1] — 2026-07-16

### "N vieron este lote" — viewship como prueba social pública

La ficha muestra, junto al interés, los **visitantes únicos** que abrieron ese lote ("N vieron este lote", con ícono de ojo). Sólo aparece cuando hay al menos una vista. El server cuenta únicos por lote desde `preoferta_views`; el interés y el viewship conviven en la misma línea de observabilidad.

## [1.179.0] — 2026-07-16

### Viewship: observabilidad de vistas por lote + 15 bases corregidas

- **Chequeo integral de los 86 lotes:** todos con video reproducible (`playableInEmbed`, sin restricción) y datos completos. Se detectaron **15 lotes generales sin base** (corral 11A + 41–51) que caían al fallback de 7,5M (precio de pedigree) — corregidos a **6,5M**, el precio del tramo general al que pertenecen (inferido del propio catálogo; no estaban en el libro de elrural).
- **Observabilidad de viewship:** nueva tabla `preoferta_views` + endpoint `POST /api/preoferta/view`. La ficha registra vista de página y vista por lote (deduplicadas por visitante vía `localStorage`, fire-and-forget).
- **Panel en el admin** (`/admin/preoferta/[slug]`): visitantes únicos, vistas totales, y **funnel por lote** (vistas → únicos → interesados), ordenado por vistas. El remate, medido de punta a punta.

## [1.178.3] — 2026-07-16

### Fix: el video del lote ya no manda a un "video no disponible" de YouTube

Al reproducir un lote, YouTube mostraba tarjetas de "Más videos" con sugerencias de otros canales; al clickearlas el usuario caía en un video con embed deshabilitado (Error 153 · "Ver en YouTube"), que se leía como un 404. El embed de la ficha pasa a `youtube-nocookie` con `rel=0&modestbranding=1&playsinline=1&iv_load_policy=3`: las sugerencias quedan limitadas al **mismo canal de El Tigre** (otros lotes, todos reproducibles), sin anotaciones ni saltos a videos ajenos.

## [1.178.2] — 2026-07-15

### Preoferta a su proporción: fuera la promo site-wide

La preoferta de El Tigre es un one-off (un cliente, un remate que cierra 16-jul 20:00); su promo se había extendido a todo el sitio y diluía el posicionamiento de capa de datos. Se recorta la huella a lo proporcional.

- **Quitado:** banner en `(terminal)/layout` (todas las páginas, incl. top-10 de GSC) + banner y `PreofertasActivas` en la landing.
- **Intacto:** la página propia `/preoferta/el-tigre`, el módulo en el perfil de Reggi, la captura de lead + ruteo por zona, y el **MOAT de financiación por canal**.
- Componentes `PromoEltigreBanner` / `PreofertasActivas` / `CorrientesSilueta` quedan dormidos (reusables para el próximo remate del sistema), sin renderizarse.

## [1.178.1] — 2026-07-15

### Sello "Toros Correntinos" con la silueta real de Corrientes

En la cabecera del cuadrito promocional del 34° Remate El Tigre, a la derecha, un sello con el **trazado real de la provincia de Corrientes** (Natural Earth 10m simplificado a 68 puntos, `CorrientesSilueta`) + "Toros Correntinos". Anclaje geográfico del ICP.

## [1.178.0] — 2026-07-15

### Tasas de financiación por canal bancario — el gap descubrible (MOAT)

Las condiciones financieras reales del remate (tasas por banco, plazo y moneda) existían sólo en un flyer de WhatsApp que la consignataria manda el día previo: no indexadas, no comparables, se pierden tras el remate. **Ahora se capturan, estructuran y publican atadas a la pre-oferta/remate** — capa de inteligencia también del *cómo se paga*, no sólo del *cuánto vale*.

- **Tabla comparable en `/preoferta/<slug>#financiacion`** (`CondicionesRemate`): tasas en **pesos** (7 canales × 180/270/360 días) y en **dólares** (5 canales · TNA), verbatim del flyer oficial R&C. Deadline de prefactura (24/07/2026), aclaración MiPyME/interés vencido y teléfonos de asesoramiento.
- **Gancho en el perfil de la consignataria** (`RemateEspecialDestaque`): "N canales de financiación bancaria · tasas publicadas →" con deep-link al dossier.
- **Modelo de datos:** `condiciones.financiacion.tasas` en la pre-oferta (`pesos.canales[]`, `dolares.canales[]`, `aclaracion`, `prefactura_hasta`, `asesoramiento`). Replicable para cualquier remate.
- **Research doc + evidencia:** `07-gaps-de-informacion/financiacion-remates-por-canal.md` + flyers originales.

## [1.177.0] — 2026-07-15

### Ruteo de leads por zona + campo localidad (Corrientes)

La pre-oferta captura la **localidad del comprador** y rutea el lead al **representante de Reggi de esa zona**.

- **Campo localidad** en el formulario: select con las **87 localidades de Corrientes** (fuente oficial georef del gobierno, con su departamento). Obligatorio.
- **Registry de reps de Reggi por zona** (`reggi-reps.ts`, del catálogo): Mercedes, Goya, Paso de los Libres, Santo Tomé, Norte de Corrientes, Esquina — con teléfonos, mapeados a los 25 departamentos. Helper localidad → depto → zona → rep.
- **Consola admin**: cada lead muestra su localidad + el **rep sugerido** (nombre + teléfono).
- **Email a agro@memola.com.ar**: incluye localidad + rep sugerido. Teléfonos NO públicos (solo backoffice).

## [1.176.3] — 2026-07-15

### RIMI expandido + martillero (del flyer oficial R&C)

Financiación: chips Apto RIMI · Cuotas · Descuento por pago de contado · Flete gratis, con la sigla expandida ("Régimen de Incentivo para Medianas Inversiones, vigente para remates de reproductores"). Martillero Casimiro Reggi (h) M.P. 192 en la ficha.

## [1.176.2] — 2026-07-15

### Financiación real de la pre-oferta

Financiación estructurada (chips) con los términos reales pasados por José.

## [1.176.1] — 2026-07-15

### Vidriera con video local limpio

Los 4 videos de los lotes destacados bajados de sus URLs de YouTube (del PDF) a mp4 web (~250KB c/u), autoplay muteado/loop sin íconos ni chrome de YouTube. Reemplaza el iframe que forzaba título/logo.

## [1.176.0] — 2026-07-15

### Promo → vidriera informativa de lotes (menos vendedor)

Reemplaza el banner de video único por una **vidriera**: flyer oficial del 34° remate + los **lotes de mejor valor** (los de pedigree con EPD) con su **mini-video de YouTube** (embed limpio, sin controles ni íconos, autoplay muteado/loop), los **datos del toro** (nombre, RP, peso, P.D./C.E.) y su **valor**, con botón **Pre-ofertar** que **deep-linkea a ese lote** (?lote=RP → la ficha abre en ese toro). Tono informativo. Auto-oculta al cerrar la pre-oferta.

## [1.175.0] — 2026-07-15

### Banner promo del Remate El Tigre (temporal, video autoreproducible)

Promo del 34° Remate Cabaña El Tigre con **video autoreproducible** (muteado, loop, 252KB web-optimizado del reel de campaña), estilo premium El Tigre (bordó + atardecer, NO terminal), mobile-first. Copy "Comprá tu toro por internet · 70 toros". Ubicado en **posición 3 del landing** + **arriba del contenido en todas las páginas del terminal** (cubre las top-10 de GSC: arrendamiento, precios, inmag, frigoríficos, consignatarias…). **Se auto-oculta** cuando cierra la pre-oferta (jue 16-jul 20:00) — sin necesidad de otro deploy.

## [1.174.0] — 2026-07-15

### Panel genético — EPDs decodificados + EPD estrella + pedigree

Los EPDs de los 7 toros de pedigree (corrales 1-4) extraídos del PDF y decodificados a beneficio del comprador: cada EPD (P.D. peso destete, C.E. fertilidad, P.F. peso final, A.M. leche, L&C, P.N. facilidad de parto) con su valor, precisión (● dots), barra relativa al remate y traducción en una línea. **EPD estrella** auto-seleccionado (donde el toro rankea mejor). Pedigree (nombre registrado + padre/madre). Es "la genética a través de la pantalla" — aparece solo en los toros con datos EPD.

## [1.173.0] — 2026-07-15

### Ficha de pre-oferta = dossier de activo genético (no e-commerce)

Rediseño con criterio (agente revisó el catálogo). "Estás comprando un toro por internet", no un kilo de carne:

- **Fuera $/kilo** (se sentía caro) → **VALOR DE COMPRA** total del reproductor "+ IVA".
- **La oferta modifica el valor**: valor mostrado = máx(libro elrural, nuestra mejor oferta); ofertar sube el número.
- **Dossier de condiciones** (`CondicionesRemate`, fiel al catálogo): franja de confianza (sellos), **sanidad** (6 controles + veterinario M.V. Raúl Roldán), **garantía** de cabaña 90 días (qué cubre / qué no + exclusión textual de los 10 días), **financiación** (flete gratis firme; condiciones a confirmar — no se inventó nada).
- **Gravedad + consentimiento**: banner "Estás por pre-ofertar por un toro" + **checkbox obligatorio** de verificación de CUIT ("acepto que me contacten para verificar mi relación con el CUIT ingresado…"), CTA "CONFIRMAR PRE-OFERTA · LOTE X", post-envío "un asesor te contacta para validar tu CUIT".
- Argumento genético reforzado (reproductor seleccionado; C.E. → fertilidad). Condiciones cargadas al registry (por remate).

## [1.172.0] — 2026-07-15

### Pre-oferta = SISTEMA (multi-remate) + observabilidad y notificación

El Tigre fue el primero (cabaña cliente Memola + Reggi consignataria PRO); ahora es una capa reusable para cualquier remate/consignataria/cabaña.

- **Generalización**: registry `preofertas.ts` (agregar un remate = un JSON + una línea). Ruta dinámica `/preoferta/[slug]`, API por `remate` slug, admin `/admin/preoferta/[slug]`, copy y fechas derivados de los datos (nada hardcodeado a una marca).
- **Descubrimiento**: componente `PreofertasActivas` (pre-ofertas abiertas, clickeables) en **overview**, **landing** y nueva página **/preofertas**; entrada **"Pre-ofertas"** en el nav de Herramientas.
- **Observabilidad admin**: **Admin → PRE-OFERTAS** (índice con conteo de ofertas por remate → consola por remate con ofertante/CUIT/monto + deep-link a elrural).
- **Notificación**: cada pre-oferta dispara un email a **agro@memola.com.ar** (`sendPreofertaAlert`) con lote, monto, ofertante, CUIT, teléfono + links a la consola y al lote en elrural.
- Scraper del espejo generalizado (itera todas las pre-ofertas abiertas del registry).

## [1.171.0] — 2026-07-15

### Espejo del libro de elrural en vivo — observabilidad total

Consignatarias se vuelve la **ventana de observabilidad del libro de elrural** (no un libro paralelo): mostramos el valor actual REAL de cada lote, subiendo, en $/kilo, con la genética al lado.

- **Endpoint descubierto**: `GET preofertas.elrural.com/lote/<id>/ofertas` (público, JSON) → historial de ofertas por lote; el valor actual es la mayor.
- **`scripts/scrape-preoferta-mirror.mjs`** + cron **`preoferta-mirror.yml`** (cada 10 min): espeja el valor actual de los 86 lotes → tabla `preoferta_mirror` (jsonb). Auto-noop pasado el cierre.
- La página usa el **espejo de elrural** como "valor actual" (etiqueta "libro elrural"); nuestras ofertas son la señal de **interés/leads**, no el libro. Sembrado inicial (todo en base, 0 ofertas aún).

## [1.170.0] — 2026-07-15

### Precios base REALES por lote (scrape de elrural) — Pulga no nos da datos

La base no es uniforme: **6,5M (67 lotes) / 7M (5) / 7,5M (14)**. El hardcode de 7,5M estaba mal. Fuente de verdad = la pre-oferta de elrural (pública, server-rendered); la cabaña/consignataria no aporta precios.

- **`scripts/scrape-preoferta-elrural.mjs`**: scrapea el remate 603 → base + `elrural_id` por lote (match por RP). Aplicado a 71/86 lotes.
- Base **por lote** en toda la lógica (página, API de oferta, $/kilo) en vez de la global.
- **Deep-link a elrural por lote** en la consola admin (`/lote/<id>`) para cargar la oferta relayada en el lote exacto.
- Base para el próximo paso: espejar el valor actual en vivo (cada `/lote/<id>` tiene su "Valor Actual") vía cron → Consignatarias como ventana de observabilidad del libro.

## [1.169.0] — 2026-07-15

### Preoferta 2.0 — al lenguaje del ICP ($/kilo) + genética + observabilidad al centro

El descubrimiento guiado era sobre-ingeniería. El ICP (según GSC, mundo "novillo arrendamiento") piensa en **$/kilo**, pero un toro no se compra por kilo sino por **genética**. El sistema ahora traduce entre ambos y pone la **demanda medida** al centro:

- **$/kilo por lote** (peso extraído para 71/86 lotes del PDF): "queda a $X/kg sobre N kg" — el lenguaje que el productor entiende.
- **Argumento genético**: "no comprás kilos, comprás la genética que se los pone a tu rodeo"; C.E. ≥ 34 cm decodificado como fertilidad.
- **Observabilidad como centro**: interesados por lote (cartelera + detalle + "el remate, medido" en el header) — la demanda medida es el activo, on-brand con la tesis de Consignatarias.

## [1.168.0] — 2026-07-15

### Preoferta como PUENTE — módulo en el perfil de Reggi + reencuadro directo-a-consignataria

Giro de doctrina (José): la preoferta no es "elegí precio, ofertá" (eso es la 1.0); es el **puente productor↔remate: dar a conocer los lotes**. Y el lead va **directo a la consignataria (Reggi)**, no "representamos".

- **Mini-módulo de preoferta en el perfil de Reggi** (`/consignatarias/reggi`) vía el mecanismo genérico `RemateEspecial`: doble **cuenta regresiva** (al remate vie 17-jul y al cierre de preoferta jue 16-jul 20:00), tira de lotes con video, y CTA a `/preoferta/el-tigre`. Config-driven (nuevos campos opcionales `preofertaSlug/cierrePreoferta/remateAt/preofertaThumbs/preofertaLotes`), reutilizable.
- **Copy reencuadrado** en `/preoferta/el-tigre`: fuera "representar en la preoferta" → "que me contacte Reggi por este lote"; precio orientativo, la operación se cierra con la consignataria.

## [1.167.0] — 2026-07-15

### Pre-oferta El Tigre → modelo LEAD vetado (no libro paralelo)

Reencuadre de doctrina (José): no competir con el libro de ofertas de elrural (evita el conflicto de exclusividad/fragmentación). En vez de eso, **capturamos la oferta + identidad del comprador**, la validamos, y José la carga en elrural con su user (equipara el libro). El comprador-real queda nuestro, ya vetado. Objetivo: validación para reemplazar el sistema oxidado, no escala.

- **Captura de identidad**: el formulario de oferta ahora pide nombre/razón social, **CUIT** (para el informe crediticio InfoExperto) y teléfono. API valida (CUIT 11 díg). Copy honesto: "registramos tu oferta y te representamos en la preoferta".
- **Consola admin** `/admin/preoferta` (admin-gated): ofertas recibidas con lote, monto (TOP marcado), ofertante, CUIT, contacto y fecha → flujo InfoExperto → cargar en elrural (link al remate 603).
- Columnas nuevas en `preoferta_bids`: bidder_name/cuit/phone, relayed_at, infoexperto.

## [1.166.0] — 2026-07-15

### Pre-oferta integrada (PRUEBA) — 34° Remate Cabaña El Tigre

Sistema de pre-oferta propio, integrado en Consignatarias, para probar en vivo mientras la preoferta de El Tigre está abierta (cierra jue 16-jul 20:00). Ruta **no indexada** `/preoferta/el-tigre`.

- **Dataset** `preoferta-el-tigre.json`: 86 lotes con su video de YouTube, extraídos y mapeados del catálogo PDF (cada botón de video del PDF ↔ su RP por posición). 7 corrales iniciales con descripción completa (padre/madre/CE/peso); resto con RP+corral+video.
- **Página**: grilla de lotes con thumbnails de YouTube + detalle con **video embebido** + widget **VALOR ACTUAL** gigante + **OFERTAR AHORA**, replicando el formato de elrural pero con nuestros datos y videos. Countdown al cierre.
- **Backend real**: tabla `preoferta_bids` (RLS, solo service-role), API `/api/preoferta/bid` con login (magic-link), validación de monto (≥ actual + $100.000) y de cierre. Ofertas marcadas `is_test=true` — **NO vinculantes**. Refresco de valores cada 15s.

## [1.165.0] — 2026-07-15

### Backfill de localidades + alineamiento de la tabla `consignatarias` con el registry

La columna `location` la consume el MCP `buscar_consignataria` ("Firma · Localidad"). Estaba vacía en la mayoría.

**Backfill de localidad** (DB `location`, 19 → 60 filas): derivada del **pueblo de la feria propia** de cada firma en los remates publicados, filtrando predios de expo/mercado compartidos (Liniers/Cañuelas, San Nicolás/Expoagro, Palermo). Solo el pueblo, no el sufijo de provincia del scrape (venía sucio). Guarda de no-pisar dato curado.

**Alineamiento DB↔registry:**
- **−11 no-consignatarias borradas** de la DB (las 5 sociedades rurales, Agroactiva, IderCor, Min. Producción Chaco, Expo Palermo, Expoagro, Las Nacionales) → el MCP ya no las devuelve.
- **−3 filas duplicadas** fusionadas (aguerre/aguerre-srl, mondino/alfredo-smondino, cooperativa-guillermo-lehmann/cooperativa-lehmann); al mergear se recuperó teléfono de las variantes y se corrigieron 2 localidades mal backfilleadas (Mondino: Olavarría→**Villa María**, su domicilio real en Córdoba; Lehmann: Emilia→**Lehmann**).
- **+12 firmas nuevas insertadas** (Bucket B) con display_name/categoría/provincia/localidad → ahora aparecen en el MCP.
- Todas las filas categorizadas como `Consignataria`. DB 113 → 111 filas.
- 3 slugs-variante de la DB (madelan-s-a, consignataria-melicura-s-a, lartirigoyen-oromi-s-a) sumados al `allSlugs` del registry para que su link del MCP redirija a la ficha real.

Pendiente (pase aparte, delicado): ~20 filas DB de consignatarias reales que no están en el registry público (firmas históricas sin remates scrapeados) y la limpieza de la columna `province` (varias mal resueltas por el scrape).

## [1.164.1] — 2026-07-15

### Los últimos 5 remates huérfanos resueltos → orphans 0

- `alfredo-cavanagh` → fusionado en **Sáenz Valiente Bullrich** (Cavanagh es su representante/martillero en Corrientes, no firma propia).
- `cyg-n-hacienda` → fusionado en **Campos y Ganados SA** ("CyG"; el "N Hacienda" era artefacto de scrape).
- 3 fichas nuevas para firmas con remate real pero sin web (nombre tal cual del listado publicado): **A. Saenz y Cía. SA** (Liniers), **Santillán** (Lobos, BA), **Campos Bajos SRL**.
- Resultado: **0 remates huérfanos** (arrancamos la revisión con 32). Directorio 104 → 107 fichas.

## [1.164.0] — 2026-07-15

### Bucket B: 9 consignatarias nuevas al directorio (fichas 95 → 104)

Firmas que ya remataban (aparecían en `remates.json`) pero no tenían ficha. Verificadas por web-research (nombre legal, provincia, que sean consignatarias reales) antes de curar:

- **9 fichas nuevas**: Hugo R. Aristegui y Cía. SRL (Cacharí, BA) · ATREU-CO Coop. Agropecuaria Ltda. (Macachín, LP) · Bermejo y Cía. SRL (Salliqueló, BA) · Casa Lago SA (Gral. La Madrid, BA) · Fraccarolli y Ronconi SRL (Urdinarrain, ER) · La Alianza Coop. Agrícola Ganadera Ltda. (Pigüé, BA) · Pedro y Raúl Alonso Ganados SA (Tandil, BA) · Remates Agropecuarios CIASA SA (San Carlos de Bolívar, BA) · Soc. Coop. Agrícola Ganadera Ltda. (Gral. San Martín, LP).
- **Duplicado detectado y fusionado**: "Talano Hnos." era la misma firma que la ficha existente `talano-hermanos` → mergeado en allSlugs, no duplicado (lo cazó el chequeo de colisiones).
- Orphans de remates: 15 → **5**. Restan 5 casos que requieren tu criterio: `alfredo-cavanagh` (representante de Sáenz Valiente Bullrich, no firma propia), `campos-bajos-srl` y `cyg-n-hacienda` (sin evidencia sólida / artefacto), `santillan` y `a-saenz-cia-s-a` (ambiguos).

## [1.163.1] — 2026-07-14

### Bucket C: nombres con dígito-artefacto normalizados

Tres firmas aparecían con un dígito pegado al nombre ("Bermejo Y Cia**3**", "...Hacienda**2**", "...Ltda**2**") — sufijo de versionado de filenames de logo que se filtraba al nombre y al slug. Normalización en el scraper (solo dígito pegado directo a letra; no toca "25 de Mayo") + `remates.json` limpiado. Bonus: un "Coop. La Ganadera" con doble espacio ahora resuelve a su ficha `la-ganadera`.

## [1.163.0] — 2026-07-14

### Sociedades Rurales / expos / organismos NO son consignatarias — sacadas del directorio

Doctrina (José): la Sociedad Rural es el **predio/institución** donde se rematiza, no la firma que rematiza — y casi cada localidad ganadera tiene la suya, así que catalogarlas es infinito e incorrecto. Idem expos (Agroactiva) y organismos (IderCor, Min. Producción Chaco).

- **8 entidades sacadas del registry** (fichas 103 → 95): 5 sociedades rurales (Chaco, Corrientes, Gualeguaychú, Misiones, Rafaela), Agroactiva, IderCor, Min. Producción del Chaco.
- **Denylist por PATRÓN de nombre** (`NON_CONSIGNATARIA_RE` + `isNonConsignataria()`), no lista fija, para que generalice a futuras Soc. Rurales. Cableado en 3 lugares:
  - **scraper** (`scrape-auctions.mjs`): filtra estos organizadores antes de escribir → los scrapes futuros salen limpios.
  - **página de ficha**: no sintetiza ficha para un organizador no-consignataria → `notFound`.
  - **registry**: helper exportado para consumo del front.
- **`remates.json` limpiado** (788 → 770): -18 entradas de no-consignatarias (incluye de yapa `Sociedad Rural de Jesús María`, `Canal Rural` y el artefacto `Ghc Logo`).
- Removido el logo de rural-rafaela (ya no es ficha). Fix de paso: `oregui` no tenía su propio slug en `allSlugs`.
- Orphans de remates: 32 (inicio de sesión) → 15. Restan ~9 firmas nuevas sin ficha (Bucket B), 3 artefactos numéricos del scraper (Bucket C) y 2 ambiguos (`santillan`, `a-saenz-cia-s-a`).

## [1.162.0] — 2026-07-14

### Revisión integral de fichas — Bucket A: 14 remates huérfanos reconectados

Auditoría integral del registry de consignatarias detectó **32 slugs de remates que no resolvían a ninguna ficha** (`getCanonicalSlug` → null), generando páginas sintetizadas sueltas en vez de sumarse a la firma real (duplicación + dilución SEO + remates que no aparecían en su ficha).

- **14 variantes mapeadas a su ficha canónica** vía `allSlugs` (activa el 308 redirect y engancha los remates a la ficha real vía `getAuctionsForProfile`): o-farrell→ofarrell, hourcade-albelo-y-cia→hourcade-albelo, jauregui-lorda-haciendas→jauregui-lorda, alfredo-s-mondino→mondino, coop-guillermo-lehmann→cooperativa-guillermo-lehmann, esteban-i-abelenda-s-a→esteban-abelenda, f-rauch→ferias-rauch, adolfo-s-koerner-y-cia-s-a→koerner, ledesma→s-l-ledesma, ganaderos-de-formosa-s-r-l→ganaderos-de-formosa, ganados-remates-s-a→ganados-remates, etchevehere-rural-com-ar→etchevehere-rural, hre→rodriguez-egana, ricardo-mendizabal-consignaciones-s-r-l→a-mendizabal.
- De paso, `s-l-ledesma` y `ariel-saenz` no tenían su propio slug canónico en `allSlugs` — corregido en s-l-ledesma.
- Orphans 32 → 18 (restan firmas nuevas sin ficha + artefactos del scraper + 2 casos ambiguos: `santillan`, `a-saenz-cia-s-a`).
- Drift de docs: registry "104"→103 (real `getAllProfiles()`), CLAUDE.md DB "86"→113.

## [1.161.0] — 2026-07-14

### Lote de logos de consignatarias (+20 fichas)

Swarm de investigación (5 agentes) sobre las 60 fichas sin logo → se rastreó el sitio oficial de cada firma y se extrajo el mejor asset (favicon/apple-touch/header). Bajados, autocropeados, con color de marca muestreado del propio logo, y agregados al `logo-map.ts`:

- **20 firmas nuevas con logo** (cobertura 43 → 63/103): Aguerre, Aguirre Vazquez, A.J. Mendizabal, Arzuaga, Consignataria Vittori, Cooperativa Porteña, Ferialvarez, Ferias Lito Araneta, Ganaderos de Ceres, Goenaga, Gregorio Aberasturi, Herrero Hnos, Hourcade Albelo, Javier Bardin, Lartirigoyen (brazo Oromí), Martín y Alonso, Melicurá (+ Melicur Ganados = misma firma), Oregui, Raúl Mendizabal, Sociedad Rural de Rafaela.
- 4 son marcas claras/blancas (`whiteLogo`) → renderizan sobre su color de marca: A.J. Mendizabal, Arzuaga, Javier Bardin, Lartirigoyen.
- Sin logo utilizable (firmas chicas sin web, dominios caídos o solo Facebook): ~30 firmas. 3 fichas quedaron marcadas como probable mal-catalogación (Agroactiva = la expo, no consignataria; IderCor = organismo público de Corrientes; "Ganados Remates" = sin firma independiente verificable) — revisar aparte.

## [1.160.1] — 2026-07-14

### Logo Pastore

- Ficha `Edgar E. Pastore y Cia.` (`/consignatarias/pastore`) ahora muestra su logo. Tomado del brazo de marca (pastore.com.ar), recortada la bajada "INMOBILIARIA" → monograma EP + wordmark PASTORE en blanco sobre el azul marino de marca `#0e2f60` (`whiteLogo`, `wordmark`).

## [1.160.0] — 2026-07-13

### Fixes del review integral (webhook de pagos + "prueba gratis" + chart)

Una revisión adversarial de la sesión (agente integral) encontró que **el fix del webhook de v1.155.0 no cubría el modo de falla real**. Corregido de verdad, más 2 cabos sueltos:

- **🔴 Webhook Rebill — el bug real, ahora sí cerrado.** El rollback del dedup solo corría ante una excepción, pero los 3 upserts de entitlement (`user_subscriptions` Enterprise y PRO, `subscriptions` entity) **no chequeaban `.error`** — supabase-js devuelve `{error}` en vez de tirar. Si un grant fallaba: no había excepción → no corría el rollback → HTTP 200 → el retry de Rebill lo veía como duplicado → **el cliente que pagó quedaba sin acceso**. Ahora cada grant chequea `.error` y hace `throw` → corre el rollback del dedup → Rebill reintenta y re-procesa.
- **🟠 "Prueba gratis" (falsa) — 2 superficies que faltaban.** El botón "Probar gratis →" en `ConsignatariaShowcase` (live en /para-consignatarias) → "Activar PRO →"; y el `metadata.description` de `/consignatarias/activar` terminaba en "Prueba gratis." (indexable) → copy honesto. Ahora NO queda ninguna en superficies PRO.
- **🟡 Chart del Índice de Liquidación — eje X por fecha real.** Estaba por índice de punto, comprimiendo 2019-2025 (21 trimestres) en ~8% del ancho; ahora escala por fecha, respetando la proporción temporal del arco 1998-2025.
- Menor: description de la tool `get_indice_liquidacion` actualizada a "1998-2025"; `package.json` version sincronizada.

## [1.159.0] — 2026-07-13

### Índice de Liquidación — backfill 2019-2025 (serie nacional continua 1998-2025)

Se cerró el hueco 2019→hoy de la serie nacional parseando los **informes trimestrales de faena del IPCVA**. Ahora la serie nacional de % hembras es **continua 1998-2025** (281 puntos): mensual de MAGyP/DNCCA (1998-2019, 260 meses) + trimestral del IPCVA (2019-2025, 21 trimestres) — la misma métrica, unida sin gap.

- **Backfill** `scripts/backfill-ipcva-hembras.mjs` (corrida única): descarga 23 PDFs trimestrales del listado IPCVA (`vertodas.php?se=83`), extrae con `pdftotext` el % hembras de la prosa ("La faena de hembras se ubicó… en el X%"). 23/23 parseados. Cross-valida con el histórico (2019-Q3 IPCVA 47,5% ≈ MAGyP ago-2019 47%). Output `faena-hembras-nacional-trimestral.json`.
- Faltan sólo 1T/2T-2020 (IPCVA los publicó en .docx) y 2025 Q1/Q2/Q4 (no publicados).
- El chart de `/mercado/liquidacion` y la tool MCP `get_indice_liquidacion` ahora muestran el arco completo 1998-2025 (mín 35,97% oct-2011 · máx 52,3% abr-2019). El índice queda con las 3 capas completas y profundidad de 27 años.

## [1.158.0] — 2026-07-13

### Índice de Liquidación — ancla nacional actual (scraper del PDF mensual de MAGyP)

Rellena el hueco 2019→hoy de la serie nacional. Como no existe CSV/API limpio post-2019 (IPCVA tiene su tabla caída), se scrapea el **informe mensual de faena de MAGyP/DNCCA** (PDF de URL fija, se actualiza ~día 10):

- **Scraper** `scripts/scrape-faena-hembras-magyp.mjs`: descarga el PDF, extrae con `pdftotext` el **% de hembras acumulado del año** (YTD), el año previo y la faena total. Verificado: mayo-2026 = **47,5%** (vs 47,0% en 2025), 4.943.845 cabezas. Output `faena-hembras-nacional-actual.json`.
- **Workflow** `scrape-faena-hembras.yml` (semanal, lunes; instala poppler-utils; commitea si cambia) + registrado en `EXPECTED_CRONS`.
- **Surface**: "Ancla nacional actual" en `/mercado/liquidacion` (puentea el hueco del histórico 2019) y en la tool MCP `get_indice_liquidacion`.

Con esto el índice tiene las 3 capas: Cañuelas fresco (adelantado, propio) + ancla nacional actual (YTD, oficial) + arco histórico 1998-2019.

## [1.157.1] — 2026-07-13

### Fix — Índice de Liquidación devolvía sólo parte de mayo (cap de PostgREST)

El helper leía los ~8.500 lotes crudos vía PostgREST, que se capea en **1.000 filas** (`db-max-rows`) pese al `.limit(100000)` → devolvía sólo parte del primer mes (mostraba mayo como "actual" en vez de julio, con valores parciales). Fix: **RPC `get_canuelas_hembras_mensual`** (migración) que agrega en la base y devuelve ~3 filas, sin límite. Ahora la lectura es correcta (may 68,8 · jun 62,1 · jul 63,9%). Afecta la página `/mercado/liquidacion` y la tool MCP `get_indice_liquidacion`.

## [1.157.0] — 2026-07-13

### MCP — tool get_indice_liquidacion (18 tools)

El Índice de Liquidación ahora también es consumible por agentes de IA, no solo web. Nueva tool `get_indice_liquidacion` (sin args): devuelve la lectura fresca de Cañuelas (% hembras del mes, con interpretación liquidación/retención) + la serie mensual reciente + el contexto histórico de la faena de hembras nacional (1998-2019: mín/máx/último) + el caveat de que Cañuelas no se compara 1:1 con la faena nacional, con la fuente citada. Actualizados `initialize.instructions`, server-card y llms.txt. El MCP pasa de 17 a 18 tools.

## [1.156.0] — 2026-07-13

### Índice de Liquidación — el nuevo índice de la familia (Motor 2)

Nuevo índice citable (`/mercado/liquidacion`): la **participación de hembras** (vacas + vaquillonas) en la hacienda — el indicador adelantado de **liquidación** (descarga de vientres) vs. **retención** (armado de rodeo) del ciclo ganadero. Es dato de estructura que nadie más publica como índice.

- **Dos capas, honestas y distintas:** (1) **lectura fresca de Cañuelas** (serie propia, may-2026→, calculada de `mag_consignataria_sales_lots`: hembras/total operado — hoy ~64%, señal de liquidación intensa); (2) **contexto histórico nacional** (faena de hembras, 1998-2019, 260 meses, ingerido de MAGyP/DNCCA como `faena-hembras-nacional-historico.json`).
- **Rigor:** el operado en Cañuelas corre estructuralmente por encima de la faena nacional (Cañuelas concentra venta de vientres) → **no se comparan 1:1**; se muestran separados (lectura fresca + arco histórico), con el caveat explícito. Nada de línea continua falsa.
- Página SSG/ISR con chart histórico SVG propio, metodología, FAQ + DatasetSchema/Speakable/FAQPage (GEO). Sumado a la **familia de índices** (`/indices`), al nav (Mercado) y al sitemap.
- Fast-follow: tool MCP `get_indice_liquidacion` + scraper del PDF mensual de MAGyP para el ancla nacional actual (IPCVA no es scrapeable hoy — su tabla está caída).

## [1.155.1] — 2026-07-13

### Auditoría — Tanda 2: quick-wins (nav, SEO, perf, correctness)

Ocho correcciones seguras del backlog del swarm:

- **Nav landing**: link "Directorio" (→ /consignatarias, la superficie con más equity) agregado; el "En Vivo" pasa a rojo/pulso **solo cuando hay transmisión** (antes: falsa urgencia hacia una sección vacía).
- **SEO**: `/el-novillo-en-dolares` y `/mercado/pulso` sumadas al sitemap; canonical agregado a `/mercado/pulso`; `/mi-cuenta/` al disallow de robots (páginas de usuario sin valor de índice).
- **Perf**: TerminalClock de 1s → 30s (mostraba solo HH:MM pero re-renderizaba el layout de todo el terminal cada segundo).
- **Correctness**: `/api/market/history?days=abc` ahora cae al default 30 (antes NaN → devolvía la serie completa de 365); eliminada la llamada muerta `auth.admin.generateLink` en `/api/claims` (una round-trip de red menos por reclamo).

## [1.155.0] — 2026-07-13

### Auditoría — Tanda 1: los 2 riesgos reales (webhook de pagos + "prueba gratis" falsa)

- **Webhook Rebill — bug de entitlement corregido.** El dedup marcaba el evento como procesado *antes* de otorgar el acceso; si un `await` posterior fallaba, el reintento lo veía como duplicado y **el cliente que pagó quedaba sin acceso**. Fix: si el otorgamiento falla, se **revierte la fila de dedup** antes del 500, así el retry de Rebill re-procesa. Idempotencia preservada.
- **"Prueba gratis" (falsa) removida** de las 4 superficies (PlanesToggle copy + botón, /consignatarias/activar, /terminos). El checkout cobra ARS 45.000 al instante sin trial → riesgo de Defensa del Consumidor. Copy honesto: "ARS 45.000/mes · cancelás cuando quieras" (se mantiene "sin permanencia", que sí es cierto). "Crear cuenta gratis" queda (crear cuenta ES gratis).

## [1.154.0] — 2026-07-13

### Auditoría de sitio (swarm) — primeros quick-wins de credibilidad/GEO

Un swarm de 7 agentes auditó el sitio en 7 dimensiones (54 findings → backlog priorizado). Primera tanda de correcciones factuales seguras (las de mayor impacto en credibilidad, que es lo que citan los LLMs — el comprador #1):

- **`llms.txt`: precios obsoletos corregidos** — decía "Starter USD 49, Growth USD 299" y "Consignataria USD 39/mo, prueba gratis"; ahora los reales "Starter ARS 74.000, Growth ARS 451.000" y "PRO Consignataria ARS 45.000/mes". Los LLMs citaban mal la propia oferta.
- **`/quienes-somos`: cobertura desactualizada** — "67 consignatarias en 10 provincias" → "más de 100 en 12 provincias".
- **`/para-consignatarias` al sitemap + canonical** — la principal landing de captación del cliente que paga estaba huérfana (solo descubrible por links internos).

El resto del backlog (features + quick-wins P2/P3) queda para revisar/priorizar.

## [1.153.2] — 2026-07-13

### scrape-senasa-habilitados — el cron mensual no disparaba; pasa a semanal

Verificación disparando el workflow a mano: el **script funciona** (scrape Ciclo I/II/III → merge → commit → push, todos los steps verdes) y refrescó los frigoríficos (865 activos · 237 sin verificación · 1.102 total). El problema no era el scraper sino que **GitHub Actions no ejecutó el cron mensual** (`23 7 1 * *`) en jun ni jul-2026 — comportamiento conocido: despriorioza schedules de baja frecuencia.

- Schedule cambiado a **semanal** (`23 7 * * 1`, lunes 04:23 ART): dispara mucho más confiable y, como los habilitados cambian poco, casi siempre es no-op (sin commit).
- `EXPECTED_CRONS['scrape-senasa-habilitados']` ajustado de 720h a 168h.

## [1.153.1] — 2026-07-13

### /admin/ops — debug: dos falsos "overdue" removidos de EXPECTED_CRONS

Auditoría del dashboard de ops. El cableado y la data están sanos (15 workflows con 0 errores en 7 días, ops_events sin anomalías, `mcp-consumption-alert` corriendo). Se corrigieron dos falsos positivos del mapa `EXPECTED_CRONS`:

- **`weekly-digest`** removido: el workflow ya no existe (ni activo ni disabled) → mostraba "overdue" permanente.
- **`data-freshness-alert`** removido: es un alert GitHub-native (`::error::`), no loguea a `cron_runs` → mostraba "nunca corrió" permanente. Su falla sigue siendo visible en GitHub Actions.

Nota (sin cambio de código): `scrape-senasa-habilitados` (mensual, día 1) no tiene corridas en `cron_runs` — conviene verificar que haya disparado el 01-jul.

## [1.153.0] — 2026-07-13

### Alerta de ops — primer consumo MCP real e identificable

Nuevo cron `mcp-consumption-alert`: avisa por email (a `agro@memola.com.ar`) cuando un agente **identificado** (con `clientInfo` nombrado) llama una tool del MCP — el hito que importa seguir, filtrando el ruido.

- **Filtro**: sólo `tools/call` con `clientInfo.name` presente y que no sea crawler/scoring/probe (denylist de nombres conocidos + heurística `probe|scanner|scoring|registry|spec-check|bot…`) ni prueba propia. Las llamadas anónimas (como el `get_indice_novillo` recurrente) y los ~1.400 handshakes de discovery no disparan nada.
- **Dedup por watermark**: guarda el id máximo procesado como evento `mcp_alert_watermark` en `ops_events` (sin tabla nueva); cada corrida sólo mira ids nuevos. La primera corrida es no-op (fija el watermark; no hay tool_calls nombrados históricos).
- Cron route `src/app/api/cron/mcp-consumption-alert` (auth `x-cron-secret`) + workflow GitHub Actions diario (09:00 ART) + `sendMcpConsumptionAlert` en `email.ts` + registrado en `EXPECTED_CRONS` (visible en /admin/ops).

## [1.152.1] — 2026-07-13

### MCP — instructions del initialize + directorios al día (sanidad + BPG)

Auditoría de consistencia: las 17 tools ya tenían su descripción, pero el overview del servidor y algunos directorios estaban desactualizados. Se corrigió:

- **`initialize.instructions`**: reescrito como overview completo de las 6 familias de tools (mercado, directorio/remates, herramientas, sanidad SENASA, buenas prácticas, y crear_alerta_precio con su auth). Antes solo mencionaba precios y la alerta.
- **`server.json` y `server-card.json`**: la descripción ahora incluye las buenas prácticas ganaderas (además de sanidad).
- **Registry oficial** (registry.modelcontextprotocol.io): re-publicado **v1.2.0** con descripción que suma "buenas prácticas" (≤100 chars), firmado con la clave DNS guardada en Keychain (sin rotar).

## [1.152.0] — 2026-07-13

### BPG completo — subpágina por tema + tool MCP

Se profundizó la guía de Buenas Prácticas Ganaderas cargando **los 14 temas completos** desde la Guía de la Red BPA (2019), extraídos del PDF y reescritos/atribuidos:

- **Subpágina por tema** (`/buenas-practicas/[slug]`, 14 páginas SSG): cada una con "cómo implementarlo" — el intro del tema + sus secciones con las prácticas accionables (organización, personal, establecimiento, instalaciones, suelo, agua, forrajes, estiércol/efluentes, residuos, cambio climático, manejo de rodeo, alimentación, salud animal, bienestar animal), con navegación anterior/siguiente y vuelta al índice.
- **Índice** (`/buenas-practicas`) reescrito: los 14 temas agrupados por bloque, cada card enlaza a su subpágina.
- **Tool MCP `buenas_practicas`** (17 tools): sin argumento lista los 14 temas; con un tema devuelve cómo implementarlo. Aclara que las BPG son voluntarias vs. lo sanitario obligatorio.
- Las 14 subpáginas en el sitemap; server-card y llms.txt actualizados.
- Contenido reescrito y resumido con atribución + link a la guía (no reproducción textual).

## [1.151.0] — 2026-07-13

### Buenas Prácticas Ganaderas (BPG) — `/buenas-practicas`

Nueva página de contenido que carga las **Buenas Prácticas Ganaderas** para vacunos de carne, resumidas y atribuidas a la Guía de la **Red BPA** (Comisión de Ganadería, 2019, con respaldo de SENASA/INTA/IPCVA/SRA/CRA/etc.):

- **Framework de 14 temas en 4 bloques** (Personas · Infraestructura · Ambiente · Animal), cada uno con su descripción.
- **Prácticas clave de Salud animal** (plan sanitario con veterinario, registros con período de carencia, bioseguridad/cuarentena, manejo de medicamentos con cadena de frío y PEPS, uso prudente de antimicrobianos, manejo integrado de plagas) y **Bienestar animal** (manejo calmo con zona de fuga, destete de bajo estrés, buen alojamiento, procedimientos humanitarios, plan de emergencia).
- Distingue explícito: BPG **voluntarias** vs. planes SENASA **obligatorios** (link a `/sanidad`).
- Contenido reescrito y resumido con atribución + link a la guía (no reproducción textual — respeto de autoría). En nav (Herramientas), sitemap, y cross-link desde `/sanidad`.

## [1.150.1] — 2026-07-13

### Calendario mensual — franja tentativa de la 2da campaña

El calendario de 12 meses ahora muestra la 2da campaña antiaftosa como una **franja tentativa** en el 2do semestre (Sep–Nov, ventana típica), con estilo visualmente distinto de la 1ra: borde punteado y tono accent en vez del relleno emerald, más el item en la leyenda y la nota "tentativa · el mes exacto lo fija tu ente". Diferencia clara entre la 1ra (ventana confirmada) y la 2da (tentativa), sin afirmar un mes que no es citable con precisión.

## [1.150.0] — 2026-07-13

### Validador de RENSPA como herramienta propia + calendario mensual

Dos ajustes de producto pedidos:

- **`/renspa` — herramienta independiente.** El validador de RENSPA salió de `/sanidad` (no es contenido regulatorio de SENASA, es una utilidad) y pasó a su propia página en **Herramientas** (nav + sitemap), con explicación del formato (17 caracteres, PP·DDD·J·EEEEE·RR) y links a la consulta oficial. En `/sanidad` queda un CTA que apunta a la herramienta. Componente movido a `components/sanidad/RenspaValidator.tsx`.
- **Calendario de vacunación en formato mensual.** Nuevo `CalendarioMensual` (12 meses): pinta la 1ra campaña (enero→abril, Res. 711/2025) y destaca el grueso del país (marzo); la 2da campaña va como nota (2do semestre, según ente) — no se pinta mes por mes porque el mes exacto lo fija el Ente Sanitario y no es citable con precisión. Reemplaza las 2 tarjetas de la banda de la landing (más claro) y se suma arriba del detalle en `/sanidad`.

## [1.149.1] — 2026-07-13

### Sanidad — tono del disclaimer

Se quitó "no reemplaza a SENASA" del disclaimer (en el dataset, la página `/sanidad` y la banda de la landing): decir lo obvio sonaba condescendiente y como si no entendiéramos que SENASA es la autoridad del sector. El texto ahora es deferente y útil — "cada regla está codificada desde su resolución SENASA y citada; los días exactos los fija tu Ente Sanitario; confirmá la vigencia con tu ente antes de operar" — y la nota pasó de estilo "warning" a nota neutra. Cambio también propaga a las salidas de las tools MCP de sanidad (usan el mismo texto).

## [1.149.0] — 2026-07-13

### /sanidad — página de contenido navegable (más allá del MCP)

La página deja de ser un espejo de las tools y pasa a ser un recurso propio, navegable y con info que el MCP no da:

- **Índice navegable** (chips ancla) a Planes · Vacunación · Movimiento · RENSPA · Trámites · FAQ, con `scroll-mt` para el offset del nav.
- **"Cómo funciona el sistema sanitario"**: contexto real (SENASA fija la estrategia / los ~303 entes ejecutan con CONALFA-COPROSA / todo se apoya en el RENSPA / mover = DT-e).
- **Validador de RENSPA interactivo** (client component): pegás el código y se descompone en provincia · departamento · jurisdicción · establecimiento · productor en el navegador — algo que la web da y el MCP no.
- **Trámites** con deep-links oficiales (sacar RENSPA, emitir DT-e, consultar vigencia, digesto).
- **Preguntas frecuentes** (6, con la resolución fuente en cada una) + **FAQPage JSON-LD** para GEO/SEO.

Todo sobre el dataset citado; sin dato inventado.

## [1.148.1] — 2026-07-13

### MCP — sanidad en las descripciones de todos los directorios

Las tools de sanidad ya estaban en el endpoint y en el listado del server-card; faltaba reflejar la capa sanitaria en las **descripciones top-level** de los manifests y del registry oficial (que propagan a los aggregators):

- `/.well-known/mcp/server.json` y `server-card.json`: la descripción ahora incluye "sanidad SENASA (calendario de vacunación antiaftosa, requisitos de movimiento, RENSPA, DT-e)".
- **Registry oficial** (registry.modelcontextprotocol.io): re-publicado **v1.1.0** con descripción actualizada ("…consignatarias, frigoríficos y sanidad SENASA"). Requirió rotar el keypair Ed25519 de verificación DNS (la clave del 4-jul se había perdido) — DNS gestionado en Vercel; la nueva clave privada quedó en Keychain (`mcp-publisher-consignatarias`) para futuras publicaciones sin rotar.
- Glama/Forge y demás aggregators que introspectan el endpoint en vivo levantan las 5 tools de sanidad automáticamente en su próximo re-crawl.

## [1.148.0] — 2026-07-13

### MCP — tools RENSPA y DT-e / número de tropa (16 tools)

Dos tools nuevas en la capa Sanidad, ambas de referencia/validación (ni RENSPA ni el DT-e tienen API pública — viven tras clave fiscal ARCA en SIGSA):

- **`sanidad_renspa`**: valida y decodifica un código RENSPA en sus segmentos — provincia · departamento · jurisdicción de oficina local · establecimiento · productor. Formato oficial verificado: **13 dígitos / 17 caracteres** con máscara `00.000.0.00000.00` (Infoleg + instructivo MAGyP). Acepta con o sin puntos; remite a la consulta pública oficial para la vigencia (no la infiere).
- **`sanidad_dte_tropa`**: explica el DT-e (Documento de Tránsito electrónico) / número de tropa que ampara el movimiento de hacienda a remate o faena — qué es, qué se necesita para emitirlo (RENSPA vigente + clave fiscal ARCA + vacunación al día) y cómo se encadena con `sanidad_requisitos_movimiento`. No emite ni consulta un DT-e real.

Actualizados server-card y llms.txt (16 tools). El MCP pasa de 14 a 16 tools.

## [1.147.0] — 2026-07-13

### Sanidad en la landing — banda "Calendario sanitario"

Integra el tema sanitario a la home: una banda **Calendario sanitario** (`CalendarioSanitario.tsx`) entre "Cómo funciona" y el showcase, con las campañas de vacunación antiaftosa 2026 (Res. SENASA 711/2025), el caveat del Plan Local del Ente, y CTA a `/sanidad`. Server component sobre el dataset citado, sin lógica de fecha (SSG-safe), consistente con el manual de marca.

**Nota de dato:** el open-data de SENASA en datos.magyp.gob.ar (existencias/movimientos por especie) **termina en 2018-2019** pese al metadata reciente — se descartó ingerirlo como dato corriente (regla de datos reales). El bloque "duro" de números frescos no está disponible ahí; la capa sanitaria se sostiene en las reglas/resoluciones citadas.

## [1.146.0] — 2026-07-13

### Capa Sanidad / SENASA — MVP (dato regulatorio citado, MCP + web)

Nueva capa de datos: el **régimen sanitario del ganado argentino**, codificado desde resoluciones SENASA **públicas y citadas** (cada regla con su Nº de resolución + URL oficial). Modelo inspirado en el server `Ansvar-Systems/uk-livestock` (regulatory-knowledge-as-MCP). Extiende la tesis "capa de dato citable consumible por agentes" hacia un whitespace vacío en el ecosistema MCP (sanidad animal) y defendible por lo tedioso de ensamblar.

- **Dataset** `src/lib/data/senasa-sanidad.ts`: 4 planes obligatorios (aftosa, brucelosis, tuberculosis, garrapata/tristeza), zonas de aftosa con/sin vacunación por provincia, calendario 2026 (Res. 711/2025) y requisitos de movimiento (RENSPA, DT-e, serología, barrera). Regla de oro: para fechas/límites que fija el Plan Local del ente o los anexos, se devuelve la **ventana + la cita**, nunca un dato inventado.
- **3 tools MCP** (total 14): `sanidad_plan` (ficha de enfermedad), `sanidad_calendario_aftosa` (calendario + zona por provincia), `sanidad_requisitos_movimiento` (qué se exige para mover hacienda, marca cruce de barrera aftosa). Todas de solo lectura, con annotations, y devolviendo la resolución fuente.
- **Página `/sanidad`** (SSG, indexable/GEO): planes, calendario, zonas y requisitos con deep-links a argentina.gob.ar/SENASA + banner de disclaimer + CTA al MCP. En nav (Herramientas), sitemap, `llms.txt` y `server-card.json`.
- **Fuera del MVP** (fast-follow): existencias/movimientos por especie (CSV de datos.magyp.gob.ar), verificador de vigencia de RENSPA (consulta pública JSF). El DT-e/SIGSA queda fuera (requiere clave fiscal ARCA).

## [1.145.0] — 2026-07-13

### MCP — tool annotations (behavioral hints) + títulos

`tools/list` ahora emite las **annotations MCP** (spec 2025-03-26+) de cada tool: `readOnlyHint`, `destructiveHint`, `idempotentHint`, `openWorldHint` + `title` humano. Cierra la crítica recurrente del scorer de Glama en TDQS ("*No annotations are provided… the description does not disclose read-only nature, side effects, or required permissions*") — que penalizaba a **todas** las tools por igual. Es la forma estructurada y correcta de declarar el comportamiento, en vez de inflar cada description con "solo lectura, sin auth" (lo que castigaría la dimensión de concisión).

- Las 10 tools de lectura → `readOnlyHint: true`, `idempotentHint: true`, `destructiveHint: false`, `openWorldHint: true` (consultan datos de mercado en vivo).
- `crear_alerta_precio` (única de escritura) → `readOnlyHint: false`, `idempotentHint: false`, `destructiveHint: false` (crea un recurso, no destruye).
- `title` legible por tool (ej. "Índice Novillo (INMAG) hoy") en el listado y en cada annotation.

## [1.144.0] — 2026-07-13

### MCP — tool descriptions tier-A (ranking de aggregators)

Reescritura de las 11 tool descriptions del server MCP con el rubro de calidad de **Glama** (TDQS, 6 dimensiones: Purpose Clarity, Usage Guidelines, Behavioral Transparency, Parameter Semantics, Conciseness, Contextual Completeness). Es la palanca de ranking real: Glama y otros aggregators se conectan al endpoint EN VIVO, introspectan los schemas y puntúan las descripciones tal cual se sirven — un server publicado con descripciones pobres queda invisible aunque esté en todos los registries.

- **Desambiguación entre tools hermanas**, el error más caro para un agente: cada description ahora dice explícitamente cuándo NO usarla — `get_indice_novillo` (INMAG **diario**, ponderado por volumen) vs `get_precios_hacienda` (categorías, **semanal**) vs `get_precios_detallados` (subcategorías), con "no comparar 1:1"; `buscar_consignataria` (directorio) vs `actividad_consignatarias` (cabezas operadas en el MAG).
- **Behavioral Transparency**: cada una declara qué devuelve exactamente y sus caveats reales (flag de rueda flaca, aviso `<200 cab`, `crear_alerta_precio` = única tool de escritura y requiere API key Enterprise).
- **Parameter Semantics**: defaults y límites de cada parámetro (ventanas de días, límites de resultados, enums de categoría), antes ausentes.

Generado por un swarm de 18 agentes (11 reescrituras + 6 dossiers de submission por registry + 1 de artefactos de descubrimiento); aplicado tras verificar cada description contra el `run()` real de su tool. Sin cambios de comportamiento — solo el texto de `tools/list`.

## [1.143.0] — 2026-07-13

### MCP — descubrimiento y compatibilidad con el spec 2026-07-28

Preparación del server MCP para el spec MCP del **2026-07-28** (un prober público, `mcp-spec-check`, escaneó los 7.850 servers del registry oficial el 12-jul; el 90,8% no pasa los checks obligatorios). Corrimos los 3 checks contra producción y cerramos los dos gaps:

- **routing-headers**: cada respuesta MCP ahora emite el header `MCP-Protocol-Version` (antes ausente). Negociación de versión explícita: soportamos `2026-07-28` / `2025-06-18` / `2025-03-26`, devolvemos la que pida el cliente si la conocemos, si no la última — en vez de reflejar ciegamente cualquier string. El `GET` (405) anuncia transporte, versiones y la URL del server-card por header `Link`.
- **discover**: servimos `/.well-known/mcp/server.json` (schema del registry oficial, namespace `ar.com.consignatarias/cattle-market`) y `/.well-known/mcp/server-card.json` (card rica SEP-1649/2127 con las 11 tools, 9 prompts, auth y vendor). Antes los 4 paths `.well-known` daban 404.
- **session-independence**: ya pasaba — el server es stateless (tools-only, `force-dynamic`).

Sin cambios de comportamiento para los clientes actuales; es aditivo (headers nuevos + manifests estáticos).

## [1.142.0] — 2026-07-12

### Pase de animación y UX (audit multi-agente, on-brand)

Un swarm de 8 agentes auditó 7 superficies del sitio y un director de diseño curó las 34 propuestas contra la estética terminal (con un **presupuesto de moción** para no volver el sitio "juguete" y 4 ideas sobre-animadas descartadas). Se aplicó el TOP 12, todo reusando los primitivos de motion existentes y degradando con `prefers-reduced-motion`:

- **Fixes que violaban las propias reglas del sistema:** el hover-dot del chart animaba `width/height` (layout) → `transform: scale` (GPU-safe); el count-up del arrendamiento no honraba reduced-motion → guard agregado; las filas de remate (`role=link`) no tenían señal de foco de teclado → riel de acento por `focus-visible`.
- **De-flash (matar los clichés de dashboard-IA):** spinner rotante → skeleton (barrido de cinta); `animate-ping`/`animate-pulse` de los indicadores "en vivo" (dot de precio, banner de remates) → `ring-pulse`, unificando una sola cadencia de "vivo" en todo el producto.
- **Pulido sobrio:** `hover-lift` en las pricing cards; stagger de hijos al entrar en viewport **solo** en "Cómo funciona" y "El Corredor" (secuencias reales); cross-fade entre tabs del dashboard; restagger de filas al reordenar el directorio (ripple tipo Bloomberg); riel de acento en hover de fila (+ se removió un `hover:shadow` que no animaba); count-up escalonado en los stat tiles del perfil y remates.

## [1.141.0] — 2026-07-12

### Frigorífico PRO — confianza verificada + monetización

Cierra el vertical de venta de carne con la capa de confianza y el motor de caja:

- **Escalera de confianza** (`<BadgeConfianza>`): el perfil muestra su estado real, ordenado por confianza y con copy honesto — desde "No figura en registro SENASA" hasta "Habilitado para envío nacional · Tránsito Federal". La afirmación de alcance nacional vive **sólo** en el estado verificado; el paso por el registro scrapeado se muestra como dato factual con fecha, nunca como afirmación de jurisdicción.
- **Habilitación por constancia**: el titular declara su nivel (nacional/provincial/municipal), su número y sube la constancia (PDF/foto); un **admin la verifica a mano** antes de encender el badge de alcance. Nadie se auto-habilita — declarar siempre resetea la verificación. Es la vía que activa el envío interprovincial sin depender de inferencias sobre el dato scrapeado.
- **Checkout PRO Frigorífico** (ARS 45.000/mes, Rebill): "Activar PRO" desde el panel del establecimiento habilita su vitrina de carne + los pedidos mayoristas. Reusa el mecanismo de suscripción entity-agnóstico; el webhook activa/cancela con la misma gracia hasta fin de período que el PRO Consignataria.

## [1.140.0] — 2026-07-12

### Frigorífico PRO — el perfil como superficie de venta de carne

El perfil de frigorífico deja de ser una ficha registral y suma una capa de venta mayorista B2B (infraestructura; se activa cuando un establecimiento reclama su perfil y carga su catálogo real):

- **Vitrina + "Comprá al por mayor" (RFQ)** en el perfil: el comprador elige productos + cantidad de bultos, su provincia de entrega y sus datos, y pide una cotización (es un lead, no un checkout — el cierre es consultivo). Funciona sobre cualquier frigorífico: si no está reclamado, el pedido llega a `agro@memola.com.ar`; si está reclamado, al dueño (con copia). Doble captura: lead al establecimiento + señal a la capa de datos.
- **Dos gates distintos** (antes confundidos): **comercial** — la vitrina la habilita el plan del **frigorífico dueño** (`getFrigorificoPlanStatus`), corrigiendo un bug que gateaba por el plan del *visitante* (`session.tier`); y **regulatorio** — ofrecer **envío interprovincial** exige tránsito federal **verificado por constancia** (`frigorificoPuedeInterprovincial`), nunca derivado del dato scrapeado. Si la entrega es fuera de la provincia y el establecimiento no lo tiene, el envío se deshabilita con copy honesto.
- **Panel del dueño**: tabs **Catálogo** (alta/baja de productos de carne/embutidos) y **Pedidos** (los RFQ recibidos, con contacto directo por WhatsApp/mail).
- **Modelo de datos**: `frigorifico_products` (clon del motor de remates, RLS + GET público con column-list anti-leak), `frigorifico_rfq` (leads mayoristas, privado), y campos `habilitacion_*` en `frigorifico_profiles` para el gate de confianza por constancia.
- **Fix regulatorio**: el perfil ya no afirma *"Autorizada para tránsito federal"* deducido del Ciclo/Etapa — el ciclo es el eslabón productivo (faena/desposte), no la jurisdicción; afirmarlo por establecimiento sin constancia era un claim sin base.

## [1.139.0] — 2026-07-11

### Frigoríficos — paridad con consignatarias (logo + edición self-service)

Un frigorífico reclamado dejaba de ser "el registro scrapeado + una tilde de verificado": el andamiaje (claim → verificación → `frigorifico_profiles` → DAL que mergea JSON + DB) ya existía, pero le faltaban logo y campos, así que el dueño no podía enriquecer nada. Fundación de paridad con el modelo de consignatarias:

- **Logo por frigorífico** (lo que no existía): columna `logo_url` + endpoint `POST /api/frigorificos/[cuit]/logo` (espeja el de consignataria — bucket `consignataria-assets`, prefijo `frigo-`, gate por `claimed_by_email`), subida desde el dashboard y render en el perfil público (tarjeta clara con el logo, o el monograma por etapa si no hay).
- **Editor self-service ampliado**: el formulario del dashboard ya editaba teléfono/email/web/descripción; ahora suma **WhatsApp, localidad y logo**. La localidad editada pisa la scrapeada.
- **WhatsApp** en la sección de contacto del perfil (link `wa.me`).
- **Revalidación on-demand** de `/frigorificos/[cuit]` tras editar o subir logo (el perfil es estático).
- **Observabilidad del registro**: el submit de un claim ahora emite `ops_events` (`form_submit`) → aparece en `/admin/ops`, no solo en el mail (best-effort). La fila en `frigorifico_claims` sigue siendo la fuente durable, y el aviso al admin ahora deep-linkea al panel correcto (`/admin/frigorifico-claims`, antes iba al de consignatarias).

Nota de negocio: los frigoríficos **no son un pagador** en el plan (Motor 1 = consignatarias); esto es calidad de dato, relación y SEO — que la plataforma no sea "solo un scraper".

## [1.138.0] — 2026-07-11

### PRO Consignataria — hardening del producto vendible (audit de 3 sprints)

José pegó un audit consolidado de qué hace vendible a PRO Consignataria (Motor 1, ARS 45.000/mes). Verificado contra el código real —los hallazgos de un audit por lectura pueden estar stale— y cerrados los bloqueantes:

- **Fuente única de plan** (`getConsignatariaPlanStatus`): antes `getFeaturedSlugs` (directorio) y `getEntityTier` (`/go`, perfil, crons) divergían — una firma con `featured=true` se veía PRO en un lado y FREE en otro, y ninguna validaba `current_period_end`. Ahora un solo helper: PRO = destaque manual permanente **o** suscripción activa con período vigente. `getEntityTier` y el reporte PDF delegan; el directorio aplica la misma regla en batch.
- **Reporte PDF pago** dejó de usar la columna muerta `subscriptions.consignataria_slug` (dejaba `isPro=false` siempre y sacaba el branding PRO del reporte) → resuelve por `entity_type`/`entity_slug`.
- **Schema de `/planes`**: estaba en USD stale con "Prueba gratis", y como `SaaSPricingSchema` lee `currency` (no `priceCurrency`) renderizaba "ARS 49". Corregido a los precios ARS reales (74k/451k/45k), sin trial, FAQ en ARS vía Rebill.
- **Revalidación de `/go`**: el webhook de Rebill revalidaba el perfil pero no la landing `/go` (el QR seguía FREE tras pagar) → ahora revalida ambas en alta y baja.
- **Cancelación con gracia hasta fin de mes**: Rebill cancela inmediato y terminal (no tiene `cancel_at_period_end` ni gracia nativa — confirmado en su doc; ojo que Rebill ≠ Rebilly). Como el mes ya está pagado, la lectura honra la suscripción cancelada mientras `current_period_end` siga vigente y ahí cae a FREE (igual que PRO Usuario). El flip en las páginas estáticas lo hace el rebuild diario.
- **Videos PRO** (feature muerta): `/api/consignatarias/[slug]/videos` consultaba `consignatarias.slug`, columna que no existe en prod (solo `canonical_slug`, verificado por `information_schema`) → GET y POST devolvían 404 siempre. Ahora resuelve el canónico.
- **`/api/remates/hoy`** calculaba "hoy" con `toISOString()` (UTC) pese al comentario "Argentina timezone" → de noche mostraba el día equivocado. Ahora usa hora de Buenos Aires (la página ya lo hacía bien; solo la API).

### Housekeeping

- **Índice de Calidad de la Hacienda**: se prototipó un indicador de calidad derivado del MAG y se removió el mismo día — la rueda del MAG mide grado comercial, no calidad real (genética/cabaña), y la muestra es insuficiente para publicar el dato.

## [1.137.0] — 2026-07-11

### Swarm GEO/AEO — citabilidad para motores de IA

Cuando hoy le preguntás a ChatGPT o Perplexity el precio del novillo o cuándo hay remate, la respuesta sale de acá — y se productizó para que siga pasando:

- **Más de 50 answer-pages** (4 tandas: informacionales, tier-2, tier-3 práctico/comparativo y una pilar) reescritas answer-first con schema de citabilidad. Baseline de citation-audit tomado para medir NO→CITADA a fin de mes.
- **Schema de arrendamiento + `llms-full.txt`** generados; `knowsAbout` en el Organization (autoridad de entidad para AEO); schema de citabilidad en la cola de páginas de autoridad.
- **Repaso factual** del swarm: 17 correcciones en 10 páginas + fix del canon de arrendamiento (es kg/ha por MES, no por año).
- **Enlazado interno** hacia `/mercado/arrendamiento` reforzado (5→13 páginas) + FAQ "¿cuál es el índice novillo arrendamiento mensual?" en el hub (schema + visible).
- **Widget embebible del índice** + caja "insertá/citá" para backlinks, con el header scoping que permite framear el widget (`frame-ancestors`) sin abrir el resto del sitio.
- Claim de IA **verificado en vivo**: ChatGPT devuelve nuestro INMAG exacto y nos cita; Perplexity nos cita como fuente primaria del precio y del calendario de remates.

### Analytics y performance

- **Sesiones fantasma de GA4**: los eventos de engagement pasivo (`time_on_page`, `scroll_depth`) creaban sesiones sin pageview → ahora se emiten por beacon sin gatillar sesión.
- **Hero en webp** (mobile/desktop) + contraste del footer + title de índice arrendamiento.

## [1.136.0] — 2026-07-10

### Perfil de consignataria v3 — ficha branded

El color de marca dejaba de funcionar como fondo del logo (64/104 firmas sin color curado, logos no blanqueables) → pasa a ser ACENTO. Nuevo `IdentityMark`: con logo, tarjeta clara legible siempre; sin logo, isotipo de consignatarias sobre el color de marca (curado, o derivado del nombre por hash a una banda que lee bien sobre carbón, así toda firma tiene color estable). Layout de ficha: cover band + avatar montado sobre el borde + nombre grande + stat tiles.

### SEO, datos e integridad

- **`Place.name` siempre presente** en el schema Event (warning GSC "Falta el campo name en location"): fallback ciudad → provincia → "Argentina" en los 3 generadores.
- **Provincia por domicilio** de la consignataria como fallback del scraper (mapa autoritativo `consignataria-provinces.json`, 103/104 firmas web-verificadas por CUIT/sitio/localidad) — solo cuando el remate quedó sin provincia; no pisa la del evento.
- **Scraper**: colapsa remates duplicados (P0 de integridad), recupera ~20 remates de Canal Rural (mudó de dominio), y alias de slug variante (reggi-y-cia→reggi).
- **Deploy**: arreglados el build intermitente y 579 errores de runtime en las imágenes OG.

## [1.135.0] — 2026-07-09

### Fixes de precisión — reloj de remates e inputs de arrendamiento

- **Estado del remate contra el reloj REAL de ART**: un remate de mañana a la tarde aparecía FINALIZADO de noche (el `today` shifteado a mañana después de las 20:00 chocaba con el reloj real → `date===today` + hora pasada = "completed"). `getEffectiveStatus` ahora computa contra la fecha/hora real de ART (el `today` shifteado queda solo para filtrar listados); el badge del perfil suma el estado MAÑANA.
- **Inputs decimales de arrendamiento**: no se podía cargar el contrato real (1,6 kg/ha) — los `type=number` no aceptan la coma argentina y el `step` invalidaba decimales. Nuevo `DecimalNumberInput` (coma o punto, sin saltos al tipear, sin cero a la izquierda).

## [1.134.0] — 2026-07-09

### PRO Consignataria, vendible y self-serve

- **CTAs muertos arreglados**: los 3 links a PRO Consignataria (único plan vendible hoy) eran anclas rotas (`/planes#consignataria` sin ancla; `/enterprise#consignataria`, sección inexistente) → el usuario nunca llegaba a la oferta. Ancla agregada, CTA al WhatsApp de ventas, y el plan sube de último a segundo y destacado (glow ámbar).
- **Copy en lenguaje llano**: fuera la jerga (sales-led, alcance, badge, observatorio); headline "¿Sos consignataria? Que más productores vean tus remates" + beneficios claros (avisamos cada remate a +500 productores, perfil con distintivo dorado, analytics de perfil, página y QR propios).
- **Activación self-serve** (`/consignatarias/activar`): buscás tu firma en el directorio (~104) y activás PRO sola vía checkout de Rebill, sin humano en el medio. Antes cada firma le escribía a José y él onboardeaba a mano (cuello de botella).

## [1.133.0] — 2026-07-09

### Cuenta nudge-first + economía de coins (karma)

- **Nudge de cuenta** (`AccountNudge`, bus pub/sub): invita a crear cuenta gratis con Google en momentos de alta intención (calc, alerta, contacto), nunca bloquea la acción, snooze 24h. Fiel a la doctrina "el productor es el valor".
- **Karma con saldo gastable** (`karma_ledger`, append-only + `spend_karma()` atómica con advisory lock): el usuario gana coins usando la terminal (value-events, con techo diario anti-gaming en el engagement pasivo) y los gasta para desbloquear funciones — sin pagar plata. La reputación (hacienda/marcas/antigüedad) se sincroniza al saldo con top-up idempotente; el usuario ve un solo número entero.
- **Primer gate por coins**: la descarga del histórico INMAG completo (2015→ CSV) se desbloquea con coins (30), con defensa en profundidad — el endpoint `/api/market/inmag-export` revalida el unlock server-side (403 si no; antes servía el CSV a cualquiera). El precio del día y la serie reciente siguen gratis.
- **Tracking plan** como fuente de verdad (~55 eventos) + auditoría + hook de modo-test (Playwright), sin GTM. Fixes P0: `calendar_download` pasa por el ledger (GA4 + value_events); los leads de perfil (teléfono/email/web) emiten value-event — el índice de valor deja de estar ciego al lead no-WhatsApp.

## [1.132.0] — 2026-07-07

### Arrendamiento: una sola captura, en la posición que convierte

`/mercado/arrendamiento` tenía dos capturas compitiendo: la alerta genérica (solo email, `alerta-arrendamiento`) arriba del fold convertía por posición (~7 subs/sem) y el form de liquidación —que captura el contrato (kg/ha + ha) y liquida el canon a cada cierre de mes— vivía debajo del calculador y convertía 0 por estar bajo el fold. Diagnóstico de analytics: la página es la más engaged del sitio (48 eventos de valor/7d, ~5x la siguiente) y ChatGPT la cita 68 veces. Se unifica: el form de liquidación (`ArrendamientoLiquidacionSignup`) sube al slot de alta intención y se remueve la alerta genérica de esa página. Un solo embudo, capturando el dato de contrato que segmenta/monetiza. Baseline a batir: 7 subs/sem, ahora en `arrendamiento-liquidacion`.

### MCP: observabilidad de tool calls (`mcp_call` → `ops_events`)

El endpoint `/api/mcp` no dejaba rastro de las consultas de agentes AI: las tool calls de lectura (`get_indice_novillo`, `get_precios_hacienda`, etc.) se ejecutaban sin loguearse, así que no había forma de saber si alguien consulta el server. Ahora cada request emite `mcp_call` a `ops_events` (fire-and-forget, mismo canal que el API REST) con método (`initialize` / `tools/list` / `tools/call` / notificaciones), tool, argumentos (con `api_key` redactada), `clientInfo` del agente, user-agent, IP y latencia. Al prenderlo se confirmó que el MCP ya lo descubren e indexan registries del ecosistema (Siglume MCP Router, Glimind/SentinelOracle, agent-tools.cloud, MCPScoringEngine) — discovery activo, 0 tool calls reales de agentes todavía. No cambia el comportamiento de ninguna tool.

## [1.131.0] — 2026-07-07

### Logging por-request de la API: saber qué consume cada key sin adivinar

Antes solo teníamos el conteo diario (`api_usage_daily`) y el route a secas en `ops_events` — no distinguía `?detallado` de `?serie`, ni el host/app/user-agent. Ahora:

- **Tabla `api_request_log`** (method · path · query · user_agent · referer · ip · ts) escrita vía `after()` en `authenticate()` — best-effort, no bloquea la respuesta, cubre todos los endpoints auth-gated desde un solo lugar.
- **Vista `api_consumers_summary`**: por key → dueño, volumen, paths+queries, user-agents, IPs, referers, en una query.
- **`docs/API-CONSUMERS.md`**: las consultas listas y cómo leerlas para el caso Muu/Apesteguía (si `queries` incluye `?detallado=true` → arma el board con nuestra data; si no → scrapea el MAG por su cuenta).
- Contexto: `changa` (<email-del-cliente>) pega SOLO `/api/precios`, 1.236 req 200 desde el 14-may; falta capturar qué variante — el logging nuevo lo revela en el próximo día de uso.

## [1.130.0] — 2026-07-07

### "El novillo en dólares" — showcase histórico del Enterprise API

Página `/el-novillo-en-dolares`: máquina scrollable que muestra el valor de un novillo (~460 kg) en USD en los días clave de Argentina desde 2015, cruzando INMAG diario con el dólar blue. Chart-espinazo con marcador que glidea + número gigante con count-up; escenas por evento (cepo Macri USD 782 → piso USD 446 → récord de hoy). Es el demo del pitch "from ISO-8859-1 to full historic". Funciones SQL `novillo_usd_days`/`novillo_usd_series`. USD siempre explícito (en Argentina "$" = pesos), CTA a `/enterprise`.

### Perfil PRO — refinamientos

- **Freshness gate del video**: el reproductor del último remate en el hero PRO solo aparece si la transmisión es de los últimos 45 días. Si la firma no transmite hace meses, muestra logo destacado + badge PRO pero sin video viejo.
- **Revalidación on-demand**: el webhook de Rebill hace `revalidatePath('/consignatarias/<slug>')` al activar/cancelar la suscripción PRO → el hero PRO aparece/desaparece al instante, sin esperar un deploy (el perfil es estático).

### Housekeeping

- **Drift check**: verificado que los 6 objetos flaggeados (`visitors`, `upsert_visitor`, `visitor_stats`, `mag_monthly_consignatario_stats`, `novillo_usd_days`, `novillo_usd_series`) SÍ existen en prod; documentados en la allowlist de `check-db-refs` como falso positivo (cierran al regenerar `database.types.ts`).

## [1.127.0] — 2026-07-06

### Pipeline MAG, El Corredor, droplist e inicio del perfil PRO

- **Pipeline mag-lots arreglado** (se cancelaba a las 3h): batch processing con delay configurable. Backfill de junio 2026 completo (13 días · 35.637 cabezas · 22 firmas).
- **El Corredor** suma "Cabezas operadas por consignatario · mes cerrado" (dato transaccional del MAG, agregado en la DB con `mag_monthly_consignatario_stats`).
- **Droplist del intel/pulso** ahora trae las 103 firmas (con o sin remates) vía `/api/consignatarias/list`, y cada una linkea a su perfil.
- **Perfil PRO diferenciado (primer planteo)**: logo destacado (más grande + glow ámbar) y el último remate en autoplay/mute en un reproductor sin íconos pero pausable (`ProRemateVideo`). Solo para tier pro/enterprise.

## [1.123.0] — 2026-07-06

### `tool_used` cableado en las calculadoras

Cierra la señal de "herramienta usada" de la capa first-party: la calculadora de valuación (`ValuationWidget`) y la de arrendamiento (`ArrendamientoCalculator`) disparan `tool_used` (una vez, al primer uso real de un input) con `meta.tool` = `valuacion` / `arrendamiento`. Ligado al `visitor_id` como el resto de `value_events`.

## [1.122.0] — 2026-07-06

### Datos first-party, parte 2: dashboard + personalización + señales de engagement

Sobre el cimiento (v1.121): ver, usar y enriquecer la data del visitante.

- **Dashboard de visitantes** (`/admin/ops` → panel VISITANTES): total, registrados (stitched), nuevos 7d, recurrentes + breakdown por motor de IA / fuente / device + últimos 12 visitantes con su atribución. Función SQL `visitor_stats()`.
- **Personalización** (`getVisitorContext()` + `/api/visitor/me` + `SmartWelcome`): segmenta al visitante (consignataria / ai-curious / returning / nuevo) desde su historial y muestra un mensaje adaptado, progresivo (no des-optimiza) y descartable. 'nuevo' no ve nada.
- **Señales de engagement** en `value_events` (ligadas al `visitor_id`): `scroll_depth` (≥75%), `time_on_page` (segundos, al dejar la página) vía `EngagementTracker`; `tool_used` definido para instrumentar herramientas.

## [1.121.0] — 2026-07-06

### Capa de datos first-party: ID de visitante, atribución y stitching (cimiento)

Base para aprovechar la información de usuarios de forma propia y legal (consentimiento implícito, Ley 25.326).

- **Cookie propia `cid`** (httpOnly, 1 año) seteada en el middleware = ID de visitante anónimo, persistente entre sesiones.
- **Tabla `visitors`**: first-touch + last-touch (landing, referrer, utm, motor de IA, device), conteo de visitas/pageviews, y **stitching** (`user_id` al loguearse — todo el historial anónimo queda atado a la cuenta). RPC atómica `upsert_visitor` (preserva first-touch, incrementa, stitchea).
- **`/api/track/visit`** + **`VisitTracker`** (en `AnalyticsProvider`): el cliente manda la atribución 1×/sesión; el server lee el `cid` de la cookie. Con reintento por el race de la primera carga.
- **`value_events.visitor_id`**: cada evento se liga al visitante.
- **Banner de consentimiento discreto** → política de privacidad.
- Verificado end-to-end (cid + atribución + banner). **Próximo**: personalización + dashboard de visitantes en Observabilidad.

## [1.120.0] — 2026-07-06

### Todos los emails al manual de marca completo + BIMI listo

- **Newsletter semanal reescrita 100% al manual** (`buildWeeklyNewsletterHtml`, función pura testeable): panel carbón, isotipo cielo + wordmark en el header, filas de remate estilo terminal (PRO con ★ y borde ámbar), CTA cielo con texto carbón, cero emojis, radius 2px, mono. **Prueba real enviada a Jose** con los 55 remates de la semana (Resend 200) — es lo que sale el lunes 10:00.
- **24 templates más migrados** al mismo estándar vía `darkEmailShell()`: claims (confirmación/aprobado/rechazado/admin), PRO consignataria (eyebrow ámbar), alertas (sell-zone, precio, umbral — verde/rojo solo semánticos, CTA siempre cielo), DT-e ×3, bienvenidas ×2, faena, métricas y cierre mensual, Corredor delivery, Enterprise (welcome/quota/trial), arrendamiento, invitaciones. Digest semanal re-tokenizado (`digest-template.ts`). Emojis eliminados de subjects y cuerpos; grids no email-safe → tablas.
- **Sin marca a propósito**: los mails personales de outreach (texto plano "escrito desde Gmail").
- **Avatar del remitente (logo en el inbox)**: `public/bimi-logo.svg` (SVG Tiny-PS válido, isotipo sobre carbón) + guía completa en `docs/email-brand-avatar.md` — falta el paso DNS de Jose: DMARC `p=none`→`quarantine` + registro `default._bimi`; Gmail además exige VMC/CMC (certificado pago) — Yahoo/Fastmail lo muestran sin costo; Gravatar como atajo gratis.

## [1.119.0] — 2026-07-06

### Páginas de contenido/legal actualizadas al producto actual

Refresh de 5 páginas para reflejar lo que el sitio ES hoy (API + MCP, intel, PRO Consignataria, dato transaccional del MAG), sin inventar ni romper la solidez legal.

- **Términos** (`/terminos`): servicio = observatorio (INMAG desde 2015 + dato transaccional MAG Cañuelas); INMAG aclarado como índice y marca del MAG (Memola republica con cita, sin apropiárselo); sección "API y MCP Enterprise" (API keys, uso razonable, prohibición de reventa del dato); productor gratis + PRO/Enterprise pagos vía Rebill en ARS; precios remiten a /planes-/enterprise (sin hardcodear). Fecha → 06-jul.
- **Privacidad** (`/privacidad`): datos recolectados al día (email, login Google, API keys, GA4 + vistas de perfil + referrals de IA, watchlists, Mi Ganado, marcas); procesadores (Rebill/Resend/GA/Supabase/Vercel); derechos (baja de newsletter/alertas, borrado de cuenta, AAIP Ley 25.326).
- **El Oráculo / manifiesto** (`/el-oraculo` + `docs/EL-ORACULO-MANIFIESTO.md`): modelo en 3 capas (productor gratis · API+MCP para instituciones/IA · PRO Consignataria); misión ampliada a "legible por personas y máquinas/IA"; INMAG "desde 2015".
- **Glosario** (`/glosario`): conteo 39→46; INMAG corregido (Cañuelas, no Liniers); Liniers marcado como cerrado (2022); sumados MAG y Arrendamiento.
- **Enterprise** (`/enterprise`): API REST + servidor MCP (11 tools, registry oficial), auth por API key, tiers — alineado a "el dato del mercado como servicio para instituciones y agentes IA".

## [1.118.0] — 2026-07-06

### Cron mensual: el cierre de arrendamiento por email a los suscriptos

Los suscriptos de `/mercado/arrendamiento` (source `arrendamiento-liquidacion`) reciben, a principio de cada mes, el **cierre OFICIAL del INMAG del mes que cerró** — el número para su factura, con su **canon ya calculado** si guardaron su contrato (kg/ha × ha).

- Cron GH Action `arrendamiento-cierre` (día 3, 09:00 ART): baja el cierre del MAG (`haciinfo000011` Totales), lo upsertea en `inmag_monthly_close` (idempotente) y emailea vía Resend (`sendArrendamientoCierre`). Mismo patrón que faena-newsletter. `?month=YYYY-MM` fuerza un mes.
- Verificado: el run re-scrapeó junio (4.164,558) y guardó; con 0 suscriptos, 0 mails. Así el sistema queda listo para cuando alguien se anote.

## [1.117.0] — 2026-07-06

### Arrendamiento: el cierre mensual OFICIAL del MAG (el número para las facturas)

La gente liquida el arrendamiento con el **cierre mensual del mes anterior** (promedio ponderado por volumen), no con el promedio simple de la serie diaria — que daba mal (4.172 en vez de 4.164 para junio).

- **Nueva tabla `inmag_monthly_close`** con los cierres OFICIALES bajados del MAG (`haciinfo000011` rango mensual, fila "Totales"): 30 meses (2024-01 → 2026-06). **Junio 2026 = 4.164,558 — coincide EXACTO** con el MAG.
- **`/mercado/arrendamiento`** ahora muestra un panel prominente **"Cierre del mes · el número para tu factura"** ($4.164,558/kg · junio 2026) + la tabla mensual reconstruida con los cierres oficiales (antes: promedio simple, incorrecto).
- **Pendiente:** cron mensual que agregue el mes nuevo automáticamente (hoy backfilleado a mano); y opcional, que la calculadora permita liquidar con el cierre mensual además del valor de hoy.

## [1.116.0] — 2026-07-06

### El universo de marca, desplegado: las 60 oportunidades de la auditoría implementadas

De 5,5/10 (auditoría en `docs/marca-oportunidades.md`) a cobertura total, en una tanda:

- **Assets deployados** (`public/marca/`, ahora 9,3 MB, reproducible en `deploy_assets_web.py`): los 12 renders 3D `features/feat-*`, 5 patterns linocut, 27 ilustraciones (incl. las 8 cabeceras `ilu-sec-*`), 16 renders del Oráculo y los isotipos para email.
- **Favicon transparente** — la C en tinta cielo sin fondo negro (visible en pestañas claras y oscuras); apple-icon conserva carbón (iOS rellena el alpha con blanco).
- **`<EmptyState>` nuevo en el design system** y aplicado a los **23 empty states** del sitio (dashboard, admin, remates ×7, frigoríficos, DT-e, videos, buscadores…): pictograma color en chip hueso + copy original + CTA conservado.
- **`loading.tsx` y `error.tsx` globales** (no existían): la sonda respirando con la curva de marca / alerta con retry.
- **21 heros y fondos de sección**: el Oráculo con su monolito 3D, login con el arreo linocut, arrendamiento/inmag/enterprise/dte/en-vivo/directorio con sus renders `feat-*`, quiénes-somos ilustrada, patterns sutiles en pulso/mercado/novillo-historico, y chips de ícono en los h1 de calculadora, spread, internacional, exportar, calendario-exportar, reportes, api-docs, vender-ahora y /planes (API=agente-ia, PRO Consignataria=casa-remates).
- **31 emails HTML con header de marca** (isotipo + wordmark con punto cielo) vía `emailBrandHeader()`; los mails personales de outreach quedan SIN marca a propósito (texto plano deliberado).
- **14 componentes**: HerramientasCTA con chip por herramienta, los 6 signups de alertas, showcases de consignatarias, SinceLastVisit, onboarding (checklist/progreso/prompt) y MilestoneBadges DT-e.
- Adaptados con criterio (documentado): candado del Paywall y estrella de seguir se mantienen (íconos funcionales/semánticos); Badge/CoverageMap sin cambios visuales de riesgo.

## [1.115.0] — 2026-07-06

### Producto Consignataria PRO cerrado + landing rehecha sobre eso

**Producto (definido con Jose):** PRO = **destacá y publicitá tus remates** (destacados en el sitio + por email a la base) + **medí tu presencia en las IAs**. Se descartó el "análisis de redes" (no monitoreamos RRSS). El "priorizar en respuestas de IA" queda como roadmap a validar (hoy los referrals vienen del SEO/crawl, no del MCP) — se vende MEDICIÓN, no prioridad. CRM = v2.

- **Landing rehecha** (la anterior era floja) liderando con el dato sorpresa REAL de `ai_referrals`: **las IAs ya citaron 15 consignatarias el último mes** (Rosgan 4×, Hasenkamp, UMC, Colombo y Magliano, Saenz Valiente…) sobre 351 consultas/mes (Copilot 81% · ChatGPT 19%). Escenas: hook IA → publicitá tus remates → perfil destacado + medición IA ("sin humo") → teaser CRM.
- **Personalizada por slug** ahora muestra las **citas de IA reales de la firma** ("Copilot recomendó a {firma} N veces el último mes") + su actividad en el MAG. Helper `lib/ai-citations.ts`.
- **Hallazgo:** ya podemos medir qué consignataria citó cada IA (engine + path en `ai_referrals`) — feature honesto y funcionando.

## [1.114.0] — 2026-07-05

### Landing PRO reenfocada + personalizable por consignataria (ABM)

- **Reframe del PRO:** no es "aparecer" (tu firma ya está en el directorio) sino **destacar**. La escena PRO ahora dice "Ya aparecés. Con PRO, destacás." + **analizamos tus redes (logos IG/FB/WhatsApp/YouTube/TikTok) y tu web, y te posicionamos**. Nuevos mockups: "tu consignataria destacada" (badge dorado) y "tu remate destacado".
- **Landing personalizable por firma (`/para-consignatarias/[slug]`):** le mandás a cada consignataria su link y la landing se arma con SU nombre y provincia (hero, mockups) + **su actividad medida en el MAG** ("y a vos ya te medimos: X operó Y cabezas en el último cierre"). ABM puro. La base `/para-consignatarias` queda genérica; las personalizadas son noindex.

## [1.113.0] — 2026-07-05

### La serie de 20 años, navegable y comunicada

- **Nueva página `/mercado/novillo-historico`** — "El novillo en dólares: 20 años de historia": stats del día (USD oficial/blue, mín/máx 20 años), gráfico mensual 2006→hoy al oficial, gráfico de la brecha (blue 2011→hoy), últimos 12 meses diario, FAQ con datos vivos (Dataset + FAQPage schema), y CTA a la API (`?serie=novillitos`). SSG diario. En el sitemap.
- **Navegación**: ítem "Novillo 20 años" en el menú MERCADO (tag new).
- **/enterprise comunica la serie**: el alcance de datos y los features de Starter ahora dicen "Serie Novillitos 401/420 desde 2006 — 20 años en ARS y USD (única por API)" + índice de arrendamiento; corregido "histórico desde 2022" → 2015.
- **/precios/novillos y /precios/novillitos** linkean la página histórica ("El novillo en dólares: 20 años de historia →").

## [1.112.0] — 2026-07-05

### Landing scroll-to-discover de consignataria PRO (`/para-consignatarias`)

Landing de ventas para consignatarias, distinta de la de dev (`/mcp`). Frame acordado: **autoridad del dato de referencia + discovery (IA/Google) + herramientas PRO** — sin overpromise de "miles de productores" (la base directa es chica; el alcance real hoy es IA/SEO).

- Escenas con reveal on-scroll (IntersectionObserver + CSS, respeta reduced-motion): hero → **el dato en vivo** (embed del Pulso) + stats reales → **el alcance** (~325 consultas de IA/mes) → **la oferta PRO** (ARS 45.000, 4 beneficios) → **el intel de regalo** → CTA.
- Linkeada en el nav **DIRECTORIO → "Sumá tu firma"**. CTAs a `/planes#consignataria`.

## [1.111.0] — 2026-07-05

### La serie de 20 años, ahora también en dólares (oficial y blue)

Idea de Jose: con FX histórico, la serie novillitos se vuelve comparable a través de la inflación.

- **`usd_oficial_history`** (tabla nueva + migración): dólar oficial diario **2006 → hoy, 6.901 filas** — BCRA estadisticascambiarias (2006-2010, A3500) + ArgentinaDatos (2011→hoy) + dolarapi (upkeep diario en el cron, sección 3b). Backfill: `scripts/backfill-usd-oficial.mjs` (con sanitizado de env + sanity check).
- **`?serie=novillitos` en USD** — cada punto suma `usd_oficial`, `usd_blue`, `price_avg_usd_oficial` y `price_avg_usd_blue` (as-of join: último FX conocido ≤ fecha; el blue existe desde 2011 — pre-cepo no había brecha → null). Validado end-to-end: 2006 USD 0,79/kg · 2015 oficial 1,93 vs blue 1,33 · 2023 oficial 2,05 vs blue 0,93 · hoy 2,75/2,73. **Nadie más sirve esta serie por API.**
- **FIX (preexistente): PostgREST capa cada request en 1.000 filas** — `historico=3650` del INMAG devolvía solo ~4 años EN SILENCIO, y la serie nueva habría quedado en 2006-2010. Nuevo helper `pageAll()` con `.range()` paginado en las 4 queries de series largas.

## [1.110.0] — 2026-07-05

### La serie de 20 años: Novillitos 401/420 desde 2006, backfilleada y viva

El P1 del catálogo MAG. `haciinfo000307` publica la serie diaria del Novillito 401/420 kg desde la
era Liniers — la base contractual histórica de arrendamientos.

- **`mag_novillito_history`** (migración aplicada a prod): **4.046 días** backfilleados, del
  **02/01/2006 al 03/07/2026** (0 meses fallados) — de $2,38/kg a $4.537/kg. Max/mín/promedio/mediana +
  cabezas + kilos por día. El histórico Enterprise pasa de 11 a **20,5 años**.
- **`scripts/backfill-novillitos.mjs`** — one-shot mes a mes (el DLL no acepta rangos largos), throttle
  2s, retry por mes, y **sanity check anti-backfill-fantasma**: verifica tras el primer upsert que la
  tabla realmente tenga filas (el primer run "upserteó" 4.046 días a un path corrupto que Supabase
  respondía 2xx vacío — causa: valores de `.env.local` con `\n` literal; el script ahora sanitiza).
- **Upkeep diario** — `/api/cron/scrape-mag-detailed` (22:37 L-V) suma la sección novillito: upsert
  del día junto con INMAG/detallado/USD.
- **API**: `GET /api/precios?historico=N&serie=novillitos` (aditivo, key Enterprise) devuelve la serie
  con min/max del rango y fuente; el tope de `historico` sube de 3.650 a 7.700 días (~21 años).
- Catálogo MAG actualizado: 000307 ✅ integrado; 000007 (lots) ✅ revivido en v1.106.0.

## [1.109.0] — 2026-07-05

### Pulso público + Intel de-gateado por julio

- **`/mercado/pulso` — página pública** del Pulso del mercado (antes solo en el dashboard): la actividad de Cañuelas por consignatario, con count-up + drip, visible sin login. Agregada al menú **MERCADO → Pulso del mercado** (tag live). Sirve de demo y de contenido de autoridad.
- **Intel de mercado DE-GATEADO hasta el 31-jul (`DEGATE_UNTIL`).** Durante julio, `/api/market-intel` da acceso completo a todos: **todos pueden seguir TODAS las firmas, sin límite**, sin importar el tier — el panel muestra "Julio: acceso completo gratis" en vez del upsell. A partir del 1-ago vuelve el gate free 3 / PRO 20.
- **Linkeo `mag_consignatarias` ↔ directorio:** backfill del `consignataria_canonical_slug` (0 → 22, y **las 19 firmas con data quedaron todas linkeadas**), así el Intel muestra cabezas reales por firma seguida.

## [1.108.0] — 2026-07-05

### Pulso del mercado: drip animado de la actividad de Cañuelas en el overview

- **`MagPulse`** en el Resumen del dashboard: dripea las cabezas operadas por consignatario del último día con datos, con **count-up (ease-out)**, reveal escalonado y barra que se llena — dopamínico, con sensación de progreso (el acumulado histórico de operaciones también cuenta hacia arriba). Endpoint público `/api/market-pulse`.
- **Worker `mag-lots` ahora drena newest-first** (`order by date desc`): el mercado reciente se scrapea primero para que el pulso y el intel se sientan en vivo; el histórico viejo se backfillea después.

## [1.107.0] — 2026-07-05

### Integración del dato nuevo: Intel de mercado (seguí a la competencia) + MCP/API

Cablea el transaccional del MAG (recién destrabado) y los CUITs en las superficies de producto, con el frame acordado: **el MAG es el mercado de referencia (~12% nacional), no el total** — nada de overpromise, y el valor es ver lo que operan los OTROS.

- **Intel de mercado en el dashboard de la consignataria.** Nuevo `MarketIntelPanel` en el Resumen (solo firmas reclamadas, como gancho): seguí hasta N consignatarias y view cuántas cabezas y a qué precio operaron en el MAG de Cañuelas. Tabla `market_watchlist` (RLS) + API `/api/market-intel` (GET/POST/DELETE) con **capa de monetización por tier: free sigue 3 firmas, PRO sube a 20 + histórico**. Copy honesto ("no incluye ferias del interior ni venta directa").
- **MCP (11 tools).** Nuevo `actividad_consignatarias` — ranking de cabezas + precio promedio por firma en el MAG de referencia. **CUIT** agregado a `buscar_consignataria` (90 firmas). Actualizado `/mcp` y `llms.txt`.
- **API.** `/api/lots` (transaccional lote-level, ya existía) ahora con data fluyendo; el perfil `/api/consignatarias/[slug]` ya expone CUIT.
- **Pendiente menor:** regenerar `database.types.ts` para incluir `market_watchlist` (hoy da DRIFT en check-db-refs — la tabla existe en prod, es snapshot stale). El **feed** de actividad diaria ("X operó Y cabezas") queda anotado como próximo paso.

## [1.106.1] — 2026-07-05

### FIX CRÍTICO: el reclamo de consignataria estaba roto desde el 10 de abril

`ClaimForm` enviaba `cuit: null, claimant_phone: null, claimant_role: null` (rezago del commit
`718b27e` "Reduce friction" que recortó el form a 2 campos) y el schema zod no acepta `null`
(`.optional()` = solo `undefined`) → **el 100% de los envíos de "Verificar y acceder" devolvía
"Datos inválidos" durante ~3 meses**. Consistente con la base: 0 claims desde marzo. La entrada del
funnel B2B (reclamar perfil → PRO Consignataria) estaba muerta.

- Form: envía solo los 2 campos del formulario (sin claves null).
- Validator: `cuit`/`claimant_phone`/`claimant_role` ahora `.nullable()` (defensa server-side).
- Verificado sin side effects contra un perfil ya reclamado: ambos payloads pasan la validación y
  llegan al 409 de negocio. El flujo de frigoríficos no tenía el bug (manda el CUIT real).

## [1.106.0] — 2026-07-05

### CUITs de consignatarias + revivir el scraper transaccional del MAG (haciinfo000007)

Ronda de validación y enriquecimiento de la base de consignatarias contra el Mercado Agroganadero de Cañuelas, más el arreglo del pipeline de ventas por consignatario que estaba muerto.

- **Directorio enriquecido con CUIT (0 → 90 de 113 firmas).** La columna `consignatarias.cuit` estaba 100% vacía. Un swarm cruzó las razones sociales contra cuitonline.com (corroborado con Dateas/BORA/Nosis, con chequeo de homónimos y tipo societario) → 91% de hit. Cargados los de confianza alta/media. Validación cruzada contra el MAG (`haciinfo000008`, que resuelve CUIT→razón social): 11 casos donde el MAG mostraba otro nombre resultaron **confirmados** por AFIP (el MAG guarda un nombre de contacto distinto del titular).
- **+27 consignatarios activos del MAG que faltaban** en el directorio (Santamarina e Hijos, Madelan, Gahan, Heguy Hnos, Lartirigoyen & Oromí, Harrington y Lafuente, Crespo y Rodríguez, Irey Izcurdia…), detectados matcheando nuestra base contra la lista canónica de 45 consignatarios del dropdown de `haciinfo000006`/`000007`. Base: **86 → 113 firmas**.
- **Fix del scraper `mag-lots-worker` (haciinfo000007) — estaba trayendo 0 filas.** `mag_consignataria_sales_lots` llevaba semanas VACÍO pese a jobs marcados "done". Dos bugs: (1) el worker armaba la URL con los params de `000008` (`txtFECHAINI/FIN`, `LisConsignatario` mayúscula, `txtTipo=palabra`) → el DLL los ignoraba y devolvía el default → parser 0 filas. Correcto: `txtFECHA` única, `lisConsignatario` minúscula, `lisTipo` numérico, `CP=`. (2) El upsert usaba `onConflict` de 6 columnas pero **no existía la constraint única** → todo insert fallaba con "no unique or exclusion constraint matching the ON CONFLICT"; agregado índice `mag_lots_natural_key` (migración `20260705`). Bonus: los returns de error del worker no incluían `remaining` → un solo job fallado cortaba el loop entero del runner; corregido. Cola reseteada (2.816 jobs pendientes) y worker re-disparado.
- **Auditoría de cosecha de datos MAG:** confirmado que INMAG diario (`mag_inmag_history`, ~2015→hoy, 2.254 días), USD blue (5.644) y precios por categoría (`mag_prices_detailed`, fresco) SÍ se cosechan; las tablas `market_category_prices`/`market_price_series` son legacy muertas (el dato vive en `mag_prices_detailed`).

**Nota:** el catálogo de endpoints MAG y la receta para correr un CUIT quedan documentados en la memoria del proyecto. Cambios de datos (CUITs, +27 firmas) aplicados directo en Supabase; el índice va como migración.

## [1.105.0] — 2026-07-05

### Data útil para la consignataria: su demanda real, en el dashboard y en el outreach

El producto B2B se vende con el dato que ya generamos: cuántos productores están pendientes de cada casa.

- **Dashboard de consignataria** — "Tu impacto" pasa de 4 a 6 métricas: se suman **"productores te siguen"** (`user_favorites`, el FollowButton del perfil) y **"marcas en tus remates"** (`remate_marks`). La señal de audiencia ahora suma seguidores + watchlist: "N productores están pendientes de tus remates… tu audiencia cautiva".
- **Outreach post-remate con el número real** — el mail que pide los promedios ahora dice "Lo publico en el perfil de X — **N productores siguen sus remates en la terminal** — y te paso el link". N = usuarios únicos entre seguir-perfil, watchlist y marcas (sin doble conteo; si es 0, la línea no aparece). Es el argumento de venta de PRO Consignataria dicho con dato, no con humo.

## [1.104.0] — 2026-07-04

### Catálogo de endpoints MAG + índice oficial de arrendamiento en API/MCP

- **`docs/mag-endpoints-catalogo.md`** — inventario completo y VERIFICADO en vivo de las fuentes públicas del MAG: sondeo de `hacienda1/2/6.dll` + extracción del menú oficial del hub (`haciinfo000001`). 7 endpoints ya consumidos (mapeados a pipeline/tabla/API/MCP), 7 sin consumir con su oportunidad (⭐ serie Novillitos 401/420 **desde 2005** — 20 años, `haciinfo000307`), formatos, encoding latin-1 y próximos pasos por valor.
- **Índice Sugerido para Arrendamientos Rurales (haciinfo000013) integrado**:
  - `scrape-auctions.mjs` suma `scrapeArrendamientoOficial()` (últimos 10 días + fila Totales) → `market-prices.json.arrendamientoOficial`. Sembrado hoy con dato real: **$4.198,438 (03/07)** · período $4.213,507.
  - **MCP `calcular_arrendamiento`** usa el índice oficial como precio default (antes INMAG) y declara la fuente en texto y JSON; `get_contexto_macro` lo agrega a la respuesta. Verificado en vivo por JSON-RPC.
  - **`/api/precios`** expone el campo aditivo `indice_arrendamiento_oficial` (null hasta que el scrape corra).
  - La escena de arrendamiento del showcase de /mcp calcula con el índice oficial.
- Pendientes priorizados en el catálogo: P0 revivir `mag-lots-pipeline` (000007, tabla en 0), P1 backfill serie 2005 (000307).

## [1.103.0] — 2026-07-04

### /mcp épica: fondos del universo, chat extendido y carousel de IAs

- **El ovejero digital de fondo del hero** — `feat-mcp.jpg` (render 3D del universo: el perro arreando cubos de dato hacia la tranquera) full-bleed con degradés de legibilidad hacia carbón. El alambrado eléctrico del relato (`rel-alambrado.jpg`) queda de fondo sutil detrás del bloque CONECTAR.
- **Carousel de logos IA** — marquee infinito de logos blancos (Claude, OpenAI, Perplexity, Gemini, Copilot, Cursor, Windsurf, Mistral, Ollama) bajo el hero, con mask de fade en los bordes; fuente Simple Icons (CC0) + OpenAI (Wikimedia), rasterizados a PNG blanco por `marca/gen_ai_logos.py` → `public/marca/ai/` (44 KB). Estático con reduced-motion.
- **Chat extendido épico** — antes de las 8 escenas, una conversación completa de 9 mensajes que aparecen en secuencia (~5s): lote de 40 novillos valuado al INMAG del día (kg totales, ARS y USD reales), lectura del año vs semana, y alerta de precio creada. Header "Tu asistente · conectado a consignatarias.com" con punto vivo. Puente "Y tool por tool ↓" hacia las escenas.

## [1.102.0] — 2026-07-04

### /mcp: "Scrolleá para descubrir" — el servidor MCP demostrado en vivo

Rediseño al patrón blueprint de daisyUI (CTA arriba, descubrimiento animado abajo):

- **Hero nuevo** — badge "Servidor MCP oficial", H1 "Tu IA responde con el mercado ganadero real", CTA doble (Conectar mi IA → ancla al config / Planes · desde ARS 74.000) y la invitación "Scrolleá para descubrir lo que tu asistente puede hacer ↓".
- **Showcase animado de 8 tools** (`McpShowcase.tsx`) — cada tool es una conversación real que se anima al entrar en viewport: pregunta → typing → chip del tool call (⚡) → respuesta con **los datos del día** (nunca inventados; server-side desde market-prices + remates): INMAG con variación, grid de 6 categorías, sparkline YTD que se dibuja, macro (blue/maíz/spread), 4 remates reales, consignatarias de Entre Ríos del índice, canon de arrendamiento calculado al INMAG del día, y alerta creada (badge API key). IntersectionObserver + CSS; respeta `prefers-reduced-motion`. `revalidate: 3600`.
- El bloque CONECTAR, la tabla de tools y el CTA final quedan debajo del recorrido.

## [1.101.1] — 2026-07-04

### /planes: decir menos es más

- **Starter se llama "Starter · Conectá tu IA"** — el MCP es el gancho, no un feature enterrado: "Tu asistente (Claude, ChatGPT, Cursor) responde con el dato ganadero real. MCP incluido, sin programar." 3 bullets en vez de 5.
- **Growth y Scale recortadas** a lo esencial (4 y 3 bullets).
- **PRO Consignataria abre con "Lo que obtenés:"** y 4 entregables concretos (cada remate por email a la base, badge dorado + destacado, analytics de perfil, landing + QR). Header de sección: "más productores en tus remates".

## [1.101.0] — 2026-07-04

### Pricing unificado: TODO EN ARS, dos productos bien separados

Decisión de Jose: Rebill factura en ARS → los precios publicados son los que Rebill cobra, y
API/MCP vs PRO Consignataria son productos distintos que no deben confundirse.

- **Canónico en ARS** (= `src/lib/rebill.ts`): API Starter **ARS 74.000/mes** · Growth **ARS 451.000/mes** · Scale a medida · PRO Consignataria **ARS 45.000/mes**. Sin más USD en pricing: /planes, /enterprise (cards, metadata, FAQ de moneda, CTA Starter, nota de la calculadora), calculadora Scale (anclas en ARS), /api-docs, UpgradeNudge, README y CLAUDE.md.
- **Separación visual de productos en /planes** — API/MCP en cielo ("el dato ganadero como servicio · para desarrolladores, agtech e instituciones") y **PRO Consignataria en ámbar** (el color de su badge dorado), con divisor y título propio: "alcance para casas consignatarias · otro producto, otro precio". Precios además bien distintos (74.000 vs 45.000).
- Fix cosmético: la card Scale ya no muestra "ARS … /mes" alrededor de "A medida".
- Se resuelve el ⚠️ de v1.100.1 (tres precios de Consignataria conviviendo).

## [1.100.1] — 2026-07-04

### Consistencia: docs y pricing alineados al modelo vigente (productor gratis, API-first)

- **README** reescrito en lo comercial: productor GRATIS (PRO Usuario retirado), MCP en el intro y en la sección API, tabla Enterprise real (Starter USD 49 · 10.000 req / Growth USD 299 · 100.000 req / Scale a medida), /pro → /overview y /comparar en la sección del productor, versión al pie.
- **ROADMAP** — nueva sección "Estado v1.76 → v1.100"; ítems P2 marcados (Mi Panel ✅, alerta de precio ✅, muro PRO obsoleto); milestone "10+ PRO Usuario" tachado; pendientes marcados (pago real Rebill, pipeline mag-lots en 0, contador B2B de seguidores, pricing Consignataria inconsistente).
- **CLAUDE.md** — revenue lines: 3 → 2 (Enterprise API/MCP + PRO Consignataria; productor gratis).
- **FIX de cuota real:** `api-keys.ts` aplicaba Starter 1.000 / Growth 50.000 req/mes mientras /enterprise vende 10.000 / 100.000 → enforcement alineado a lo publicado.
- **Copy stale barrido:** api-docs (tabla de planes USD 500/700 → 299/a medida; cuotas; "PRO Usuario" en auth), calculadora de /enterprise (Growth USD 500 → 299), UpgradeNudge de api-keys, términos y arrepentimiento (lista de planes vigentes), comentario del checkout (USD 99 → 49). `docs/PRO-PRODUCT-STANDARD.md` marcado OBSOLETO (instruía construir muros PRO Usuario).
- ⚠️ **Pendiente decidido no tocar acá:** PRO Consignataria — /planes publica USD 39/mes pero Rebill cobra ARS 45.000 (≈USD 30) y dashboard/perfil dicen "$45.000/mes". Unificar precio y copy antes de vender.

## [1.100.0] — 2026-07-04

### El checklist de arranque celebra y el karma se mueve en vivo

- **Karma con componente ARRANQUE** — el motor (`src/lib/karma.ts`) suma +20 pts por cada paso del checklist (hacienda cargada, aviso semanal, resumen semanal, primer remate marcado/seguido): **con 3 de 4 el usuario sale de Novato → Productor** (60 ≥ 50). `/api/me/karma` incorpora las señales nuevas (`alerts_opt_in` + `newsletter_subscribers`) y devuelve el estado del checklist; tests actualizados.
- **Chispitas + karma en vivo** — el checklist de /cuenta es ahora `ArranqueChecklist` (cliente): cada paso completado dispara un burst de partículas cielo/ámbar sobre el check; los pasos completados en otras páginas se celebran al volver (diff contra el último estado visto en localStorage, escalonado); el header del panel muestra el karma EN VIVO ("N pts · Nivel") con count-up, y al subir de nivel aparece la línea brillante "★ ¡Subiste a Productor!". La suscripción al resumen sigue siendo un click inline y ahora suma karma al instante. Respeta `prefers-reduced-motion`.
- `KarmaBadge` muestra el chip "Arranque" en el desglose.

## [1.99.0] — 2026-07-04

### El dashboard reconoce al productor (la mayoría de los registros)

`/dashboard` asumía que todo usuario era una consignataria o frigorífico por reclamar. Ahora, si no
tenés perfil B2B ni claims pendientes, ves el **panel de productor**:

- **Mi ganado** — valor de tu hacienda hoy (o CTA para cargarla).
- **Tus consignatarias** — cuántas seguís y los **próximos remates de las que seguís** (el loop: seguir → aviso cuando publican; el cron `remate-reminders` ya existía). Sin seguidas, CTA al directorio.
- **Remates marcados** y acceso a alertas/resumen desde /cuenta.
- El flujo "reclamá tu perfil" (consignataria/frigorífico) queda como card secundaria al pie.

Además: **botón Seguir en el perfil de consignataria** — `FollowButton` existía pero solo estaba
montado en `/go/[slug]`; ahora está en el header del perfil (funciona anónimo con localStorage +
opt-in de resumen por email). Esto arma el dato B2B "N productores siguen tus remates"
(`user_favorites` + `remate_marks.consignataria_slug`). Fix: key faltante en `mediosPagoSlot`.

## [1.98.0] — 2026-07-04

### /cuenta: bienvenida + checklist de arranque; el karma se explica y va al final

El primer render post-verificación de email era "Tu karma · 0 pts · Novato" sin explicar qué es el
karma, más un upsell a PRO Usuario (discontinuado). Rediseño del recorrido:

- **Bienvenida para usuario nuevo** — si no completó nada todavía, el título es "Bienvenido a consignatarias.com" con un párrafo de qué es la terminal.
- **Checklist "Empezá por acá" (N/4) con estado real** — cargar hacienda en Mi Ganado (`user_ganado`), activar el aviso semanal de valor (`alerts_opt_in`), suscribirse al resumen semanal con un click desde la misma fila (`NewsletterOptIn` → `/api/newsletter`, el email ya lo tenemos) y marcar remates (`remate_marks`). Queda como utilidad permanente, no solo primera vez.
- **Karma al final y explicado** — `KarmaBadge` abre con "El karma es tu reputación de productor en la terminal: mide lo que aportás al dato del mercado…" y la página lo muestra después de plan/reportes, no como portada.
- **Sin upsell PRO Usuario** — la card de plan FREE ya no vende "Activar PRO · ARS $7.900/mes" (línea discontinuada; quedan superficies PRO en calculadora/inmag/vender-ahora/planes para una limpieza aparte).

## [1.97.0] — 2026-07-04

### El overview se convierte en home de broker

Rediseño de `/overview` con recorrido visual de terminal financiera: estado del mercado → tu posición → la agenda → los instrumentos.

- **Mi Ganado como módulo de cartera** — nuevo widget (`MiGanadoWidget`, cliente) arriba a la izquierda: tu stock valuado al INMAG de hoy (ARS + USD + cabezas), variación 7 días y sparkline de la semana (la composición actual valuada al índice de cada día, misma lógica que /mi-ganado). Sin sesión o sin hacienda muestra el CTA compacto "Tu stock, a valor de hoy".
- **Remates hoy y esta semana** — panel único a dos columnas: HOY (borde ámbar, badge live) y ESTA SEMANA (próximos 7 días, "+N más"), con cabezas de la semana en el pie.
- **Precios como panel de instrumentos** — las categorías dejan la tabla y pasan a 6 tiles estilo watchlist con el glifo color GRANDE (chip 56px), precio mono y variación; cada tile linkea a /precios/[categoria].
- La tendencia INMAG acompaña a Mi Ganado en la fila "tu posición vs el índice".

**Verificación:** tsc 0 · QA visual en dev del recorrido completo (estado logged-out del widget incluido).

## [1.96.1] — 2026-07-04

### Comparador: frecuencia en vez de "salida antes"; cabezas fuera (review de Jose)

- **"Remata más seguido" reemplaza "Salida más rápida"** — quién remata antes depende del día que mires; la cadencia es la señal robusta. Nuevo panel: consignataria con más remates *realizados* en los últimos 6 meses (+ programados). La fila "Próximo remate" (fecha + plaza) se mantiene como dato.
- **Cabezas eliminadas del comparador** — dato no verificado: "definitivamente no es 0, pero tampoco podemos asegurarlo". Sale la fila "Cabezas (est.)" y el componente Volumen del score.
- **Score con 2 señales disjuntas** — actividad (programados, 0.6) + frecuencia (realizados 6 meses, 0.4). Se elimina "trayectoria": el índice solo retiene ~6 meses hacia atrás (mín. 09-ene-2026), así que total ≡ ventana y la señal estaba duplicada. Sale también la fila redundante "Total remates".

## [1.96.0] — 2026-07-04

### El comparador se libera y cambia de premisa: de "quién te paga antes" a "quién te da salida antes"

La capa PRO de `/comparar` prometía medios de pago y días de cobro por consignataria — un dato que
no existe (0 de 86 en la base) y que las consignatarias no van a publicar: es información negociada
y competitivamente sensible. Se elimina la promesa y se reemplaza por el dato real equivalente que
sí poseemos: el calendario.

- **`/comparar` 100% gratis** — se quita el bloque PRO "Condiciones comerciales" (blur + gate sobre datos vacíos) y el fetch a `/api/consignatarias/medios-pago` (endpoint eliminado; 33→32 endpoints).
- **"Salida más rápida"** — nuevo panel de decisión: entre las seleccionadas, quién tiene el próximo remate más cercano en fecha, con plaza ("Tu hacienda sale antes con X — remata el 8 jul · Río Cuarto, Córdoba"). Nueva fila "Próximo remate" (fecha + lugar) en la tabla comparativa.
- **Medios de pago en perfiles sin paywall** — `MediosPagoSection` deja de mostrar PaywallCard/placeholder: solo se renderiza si la titular del perfil cargó datos (regla "datos reales"; hoy ninguna → no aparece).
- **Copy PRO saneado** — se quita "medios de pago" como beneficio en /cuenta, Paywall genérico, guía cómo-elegir y hint del nav (ahora "Quién te da salida antes · gratis").
- **Fix hydration** — `DatasetSchema` usaba `new Date().toISOString()` con milisegundos como `dateModified` default → mismatch server/cliente en todas las páginas; ahora precisión de día (como ya hacía el otro schema).

**Verificación:** tsc 0 · QA interactivo en dev de /comparar (selección de 3, panel salida, fila próximo remate) y perfil consignataria (sin paywall, sin issues de hydration).

## [1.95.0] — 2026-07-04

### Íconos color + terminal bajo el manual de marca

- **Tintas color en chips hueso** — los pictogramas y glifos del sitio pasan de la tinta blanco (plana sobre carbón) a la versión COLOR (carbón + acento cielo) dentro de chips `bg-zinc-100` redondeados, el patrón que mejor lee sobre carbón: cards de `/mcp` (chip 40px), 404 (chip 80px), tabla de `/mercado` y hero de `/precios/[categoria]`. Nuevos assets `public/marca/iconos-color/` y `glifos-color/` (`deploy_assets_web.py`, total 752 KB).
- **Overview con marca** — los tres paneles de `/overview` (Mercado hoy, Remates próximos, Categorías $/kg vivo) llevan chip de ícono color en el header (`IconChip`), y cada fila de categorías muestra su glifo color en chip hueso (≥sm).
- **Footer compacto en /overview** — el SystemFooter oculta el sitemap de 4 columnas en la pantalla-terminal y deja solo la línea de marca; en el resto de las sub-páginas queda completo.

**Verificación:** tsc 0 · QA visual en dev de /overview, /mcp y /precios/toro.

## [1.94.1] — 2026-07-04

### Fixes de la tanda universo (review de Jose)

- **El martillazo rediseñado** — la maza ahora es inconfundible (cabeza con tapas, tapa cielo, mango a la mano) y el golpe es una caída vertical con rebote sobre el taco (la rotación rígida anterior hundía la cabeza bajo el piso: en SVG y-abajo, levantar es rotación positiva). Onda/polvo/dato emanan del taco.
- **Banner "¿Vendo ahora?" de la landing** — copy acortado a una línea y media (se apilaba en 3-4 líneas entre el badge y el CTA).
- **Footer con marca en terminal y landing** — el SystemFooter (todas las sub-páginas de la terminal) y el footer de la landing llevan el isotipo vectorial + wordmark con puntos cielo + © Memola Medios S.A.S. (la landing usaba el raster viejo).

## [1.94.0] — 2026-07-04

### El universo gráfico entra a las páginas (antes: solo en share cards)

Primera tanda de la marca v2.0 DENTRO del sitio (assets en `public/marca/`, ~456 KB, `marca/deploy_assets_web.py`):

- **Glifos de hacienda** — la silueta de cada categoría en el hero de `/precios/[categoria]` y en la tabla PRECIOS POR CATEGORIA de `/mercado` (link con glifo 20px). El precio del H1 de precios pasa de ámbar inline a cielo (rezago del barrido).
- **Pictogramas** — cards de tools de `/mcp` (ícono por tool: índice, báscula, calendario, casa-remates, frigorífico, arrendamiento, alerta…) y el 404 (buscador-lupa).
- **Foto de marca en la landing** — `hero-pampa.jpg` (panorámica del amanecer) como fondo del hero con degradés de legibilidad.
- **El martillazo animado** — el motivo de marca (golpe → polvo → onda → dato → sonda, SVG+CSS, respeta reduced-motion) como firma al pie del hero de la landing (desktop).

**Verificación:** tsc 0 · QA visual en dev de landing, /mercado, /precios/novillos, /mcp y 404.

## [1.93.0] — 2026-07-04

### Pivot a API-first + productor gratis, onboarding no-técnico y pago de punta a punta

Rediseño del modelo de negocio y el pricing, cierre del flujo de pago, sistema de valor del usuario free (karma + marcar remates) y alineación de marca. Consolida los bumps 1.89.0→1.92.0 (hechos sin changelog) + el trabajo posterior.

- **Monetización / pricing (API-first, todo USD).** `/planes` reescrito: **productor GRATIS primero** (banner + "crear cuenta con Google"), después la caja real — **API/MCP** (Starter USD 49, Growth 299, Scale a medida) — y consignataria (alcance, prueba). PRO Usuario (ARS 7.900, 0 subs reales) retirado. Starter con copy **MCP-first** para el operador no-técnico (arquetipo: Apesteguía, consignataria con pull diario, ~7% de su quota). Consistencia: `/enterprise` (99/500/700→49/299/a-medida + calculadora de volumen que ya no contradice Growth), `/upgrade` y `/pro` (tour muerto) → redirect a `/planes`, `llms.txt` y api-docs actualizados.
- **De-gate de las herramientas del productor (presentadas como NUEVO).** PRO Usuario retirado dejaba las herramientas bloqueadas sin puerta de compra. De-gate en `ProReveal`, `RequirePro`, `useSessionTier`, `ProChartGate`, `HistoryDownloadPro` (passthrough) + las APIs (`vender-ahora`, `inmag-export`, `reportes/download`). Calculadora, ¿vendo ahora?, comparador, histórico, estacionalidad y exports ahora **gratis** para todos; tag "NUEVO" en el nav; se sacaron los labels/badges "PRO" estáticos que quedaban.
- **Pago de punta a punta (auditoría E2E).** El webhook de Rebill exigía mapear `plan_id→api_tier` vía env, pero los payment-links se crean por-checkout (para llevar el `userId`) con precio inline → `plan_id` dinámico, inmapeable. Fix: el webhook otorga por **`metadata.api_tier`** (seguro: links 100% server-side con la secret key, firma verificada, checkout self-serve solo emite Starter). Montos Enterprise de la lib 99/500→49/299. Post-pago: `/cuenta/api-keys` con **welcome "✓ Tu plan X está activo"** + panel de uso (X/10.000 req · %) + al generar la key, el **connector MCP listo para pegar, con la key adentro** (Claude/Cursor) — onboarding para el cliente no-técnico.
- **Valor del usuario free — karma + marcar remates.** Tabla `remate_marks` (RLS) + API toggle + motor `karma.ts` (Novato→Referente = hacienda cargada + marcas + antigüedad, con tests). Botón **"Estuve / Fui ✓"** en la lista de remates (desktop + mobile) con **social proof** ("X productores fueron a este remate", contador compartido vía contexto). Badge de karma en `/cuenta`. Tracker de hacienda cargada + karma por usuario en Observabilidad (`/admin/ops`).
- **Nav + marca.** Header rediseñado: nav del productor limpio (4 dropdowns, sin TERMINAL, logo = wordmark `consignatarias·com` con el punto en accent, sonda azul parpadeante), MCP/API al footer, PLANES como link sutil; activity bar y reloj-con-fecha eliminados. El ★ PRO de consignataria/featured (badge + glow + fila de remate) pasó de amber → **cielo**, cerrando la doctrina "cielo = único acento" (se preservó `live-badge-amber`).
- **MCP.** Servidor a 10 tools (+ `get_inmag_historico`, `get_precios_detallados`, `get_contexto_macro`, `buscar_frigorifico`), consistencia INMAG vs categorías (métrica etiquetada, variación robusta con flag de rueda de bajo volumen), onboarding de API key descubrible (param `api_key` + errores específicos), y anuncio en `/llms.txt`.

**Verificación:** tsc 0 · check-db-refs OK 65/65 · 40 tests · pricing/pago/de-gate verificados en prod · 13 screenshots del journey público capturados con Playwright.

## [1.88.0] — 2026-07-04

### Identidad v2.0 aplicada a todo el sitio — "El campo, medido"

Se aplicó el sistema de marca v2.0 (manual en `marca/`, gitignorado por peso; reproducible por script) a todas las superficies del sitio. La regla madre: **cielo (sky-400) es el único acento de marca**; pastura/emerald queda reservado a lo semántico (variación positiva, en vivo, éxito), ámbar a callouts/PRO/karma, rojo a lo negativo.

- **Favicons + OG global** — isotipo "la C y el dato" formalizado (vector) en `favicon.ico` 16/32/48 + `icon-*` + `apple-icon`; `og-image.png` nuevo (campo-noche + lockup + KPIs). Se detectó y reemplazó `src/app/opengraph-image.png` (convención de archivo) que pisaba al metadata con un diseño de mayo.
- **OGs por sección** — `/remates`, `/mercado`, `/frigorificos` con tarjeta propia (imágenes del sistema) cableada en metadata.
- **OGs dinámicos rebrandeados** — helper compartido **`src/lib/og/brand.tsx`** (colores, isotipo, JetBrains Mono TTF en `src/fonts/`, BrandChrome, Halo). Rediseñados: INMAG (precio vivo), `consignatarias/[slug]` (+ badge PRO ámbar), `remates/[slug]` (fecha-panel, tipo, cabezas es-AR) y fallbacks. `twitter-image` y `go/[slug]` pasan a re-exports de la misma tarjeta (una sola fuente de verdad).
- **Consolidación de acentos (~480 conversiones en ~100 archivos)** — emerald/amber usados como acento de sección → cielo (hero de landing, mapa de cobertura, INMAG, arrendamiento, spread, DTE/Mis Guías, enterprise, mcp, planes); charts INMAG/arrendamiento a `SEMANTIC_HEX.accent`. Unificación de familias rezagadas: green→emerald semántico, blue/cyan→sky, yellow→amber, rose→red. Se PRESERVARON: fila destacada PRO de remates, callouts de honestidad metodológica, karma/logros, éxitos, EN VIVO, WhatsApp (identidad), paletas categóricas (typeColors, DTE charts, STAGE_COLORS, calendarios Google/Outlook/Apple) y chips GET/POST (convención HTTP). Violeta de pricing enterprise → jerarquía zinc→cielo→sky-300.
- **QA visual** — 12 páginas clave antes/después (prod vs dev) + barrido de 12 páginas adicionales; tarjetas OG verificadas con render real en dev (perfil, remate, fallback, twitter, go).
- **El Corredor manifest-driven** — la landing `/el-corredor` hardcodeaba "Mayo 2026 · 05/26": ahora lee `public/el-corredor/manifest.json` (edición, cover, OG, short) y deriva "próxima edición" del `ym` — no vuelve a quedar vieja. Se quitó el KPI interanual hardcodeado de mayo (dato de edición vieja; el INMAG vivo queda).
- **Fix drift falso `remate_marks`** — la tabla existía en prod; el snapshot `database.types.ts` estaba viejo. Regenerado desde prod (Supabase MCP): `check-db-refs` 65/65 sin drift.

Alineación de facto con `src/lib/ui/tokens.ts` ("Estado ≠ marca"), que ya documentaba esta doctrina. Assets fuente y manual navegable: `marca/manual/index.html`.

**Verificación:** tsc 0 · check-db-refs OK 65/65 · QA visual 24 páginas · OGs 200 en dev y prod.

> **Nota (backfill 2026-07-04):** las entradas 1.76.0→1.87.0 se reconstruyeron desde git — esos bumps se hicieron en `package.json` sin escribir el changelog. Detalle completo en los cuerpos de commit referenciados.

## [1.87.0] — 2026-07-04

### Karma del productor — valor a cambio de free (`07d23e9`)

Sistema de señal a cambio de gratuidad: tabla `remate_marks` ("estuve en este remate" / "sigo a esta consignataria", RLS por usuario), `POST /api/remates/mark` (toggle idempotente con sesión Google), motor de karma (`src/lib/karma.ts`, función pura + tests) y vista en admin. El usuario free aporta asistencia + confianza, no dinero.

## [1.86.0] — 2026-07-04

### Herramientas del productor de-gateadas (`cf07bbf`)

PRO Usuario fue retirado; sus herramientas quedaban bloqueadas sin puerta de compra. ProReveal/RequirePro → passthrough con tracking `tool_view` por herramienta; `useSessionTier` → 'pro' para todos. Comparar, histórico, estacionalidad, exports y reporte semanal quedan gratis, comunicados como NUEVOS.

## [1.85.0] — 2026-07-04

### Tracker Mi Ganado en Observabilidad + productor-free primero (`6090240`)

## [1.84.0] — 2026-07-04

### Pricing API-first — la caja es la API/MCP (`7f9d93f`)

Rediseño de `/planes` con research + costos reales: 3 tiers de API en USD (Starter 49 / Growth 299 / Scale a medida) para instituciones; **el productor va GRATIS** (moat + autoridad — el directorio pago v1 lo probó con 0 subs). PRO Usuario eliminado del pricing.

## [1.83.0] — 2026-07-04

### Header compacto (`9922b45`)

Fuera activity bar, "TERMINAL" y fecha; entra el logo de marca. Continúa el rediseño de `740768a`.

## [1.82.0] — 2026-07-04

### Rediseño del header — sacar la sobrecarga de la top bar (`740768a`)

## [1.81.0] — 2026-07-04

### Área Desarrolladores + Planes visible en nav (`8cb2abe`)

Reframe por segmento (productor / consignataria / empresa·IA).

## [1.80.0–1.80.2] — 2026-07-04

### Página /mcp (AI-ready) + fixes del MCP (`893069c`, `cb3d3ca`, `fc0609d`)

- `/mcp`: presentación del servidor con las 10 tools, config de conexión y CTA a planes; grupo de nav "API / IA"; sección "Hecho para que las IAs lo usen" en la landing.
- Fixes: consistencia INMAG vs categorías, onboarding de API key, dedup de provincia en `list_remates`, descripción del registry con términos en español.

## [1.78.0–1.79.1] — 2026-07-04

### Servidor MCP — Consignatarias como servicio para agentes IA (`903c5d5` → `2deba16`)

Las IAs ya son la audiencia #1 (325 referrals/mes). Salto de "web que las IAs scrapean" a "tool que las IAs llaman": servidor MCP remoto propio (JSON-RPC 2.0 Streamable HTTP, sin deps) en `/api/mcp`, listado en el registry oficial como `ar.com.consignatarias/cattle-market` y anunciado en `llms.txt`. Creció de 4 a **10 tools**: índice, histórico, precios (base + detallados), contexto macro, remates, consignatarias, frigoríficos, arrendamiento y alerta de precio (API key).

## [1.76.0–1.77.1] — 2026-07-03

### Motor de alertas de precio por umbral + retención (`e3fe87b` → `4fec698`)

- **Alertas por umbral** ("avisame cuando el novillo cruce $X"): tabla `price_alerts` (email/user/webhook, categoría, umbral, dirección), captura en `/api/alertas/precio`, cron diario de evaluación. La retención más pegajosa: conecta el tráfico IA con un loop de email, y la puerta AI/API permite que el agente que trae el tráfico cree la alerta.
- Captura de alta intención arriba en `/mercado/arrendamiento`; botón "Actualizar" en `/admin/ops`.

## [1.75.4] — 2026-07-03

### Correcciones a v1.75.3 — el cambio de `alertas/*` era un cambio de CONTRATO, no solo limpieza

Un review señaló, con razón, que v1.75.3 se presentó como "cierre de deuda" cuando en realidad **cambió una superficie pública** (auth, header, ownership, plan, columna) y estaba **sobrevendido**. Correcciones concretas:

- **Bug real corregido — límite por plan.** `getAlertLimit` mapeaba `free/pro/enterprise`, pero `authenticate()` devuelve `plan ∈ {starter, growth, scale}` → `plan in PLAN_LIMITS` era **siempre false** y **todos quedaban capados en 3 alertas** (el fallback). Ahora el límite está tipado contra el `Plan` real (`Record<Plan, number>`: starter 25 / growth 100 / scale 500), así un desalineo futuro es **error de compilación**, no un cap silencioso.
- **Doc inline corregida.** El comentario de la route seguía enseñando el contrato viejo (`Headers: api_key: sk_live_xxxxx`) mientras el código exige `Authorization: Bearer`. Corregido. También se corrigió "plan Enterprise" (no existe ese plan) → el auth requiere **un plan API activo** (starter/growth/scale).
- **Migración ya no es un drop a ciegas.** `20260703_alertas_drop_plaintext_api_key.sql` ahora **guarda**: solo dropea `api_key` si la columna existe **y no tiene datos**; si un entorno divergente tuviera filas con valor, **falla con un mensaje** en vez de destruir irreversiblemente. ("Tabla vacía" era un estado de prod —0 filas verificadas—, no una garantía universal.)
- **Tests de contrato (antes: cero).** +10 tests para `alertas/*`: auth requerido (401 sin key), límite por plan real (starter crea con 3 pero corta en 25; scale permite 100), body inválido (400), y **ownership** en `[alerta_id]` (alerta ajena/inexistente → 404 sin filtrar, propia → 200). `pnpm check` prueba compilación + scanner; estos prueban el contrato.
- **`error` vs 404 distinguido.** En `[alerta_id]` GET, un `PGRST116` (0 filas) es 404 normal; cualquier **otro** error de DB ahora se **loguea** (fallo operativo visible), sin filtrar ownership.

**Reencuadre honesto del "breaking change":** el header y el auth cambiaron, pero el endpoint viejo estaba **100% roto en prod** — buscaba `public.users` (tabla inexistente) → **siempre devolvía 401**. No hay consumidor funcional que romper; es el reemplazo de un endpoint muerto, no la ruptura de una API viva. Aun así, lo que **falta** para llamarlo cierre de contrato (documentado, no hecho): actualizar la **doc pública/externa** del API, definir política de **deprecación/versionado** para cambios futuros, y una **verificación E2E** con una API key real de un plan. La afirmación "cero deuda real de acceso sin tipar" de v1.75.3 aplica al *checker* (0 `.from('users')`), pero quedan pendientes reales rastreados (baseline incompleto, 2 flujos auth-gated sin verificar en prod) — no es cierre operativo total.

**Verificación:** `pnpm check` verde (tsc 0, eslint 0, db-refs 331, **27/27 tests**).

## [1.75.3] — 2026-07-03

### `alertas/*` a `api_keys` hasheadas — deuda `users` cerrada, ALLOWLIST vaciada

Último y más sensible ítem del burndown: el API de `alertas/*` (crear/listar/editar/borrar alertas de remates) autenticaba con un helper local que buscaba `users.api_key` en **texto plano** contra una tabla `public.users` **inexistente en prod** — roto **e** inseguro. Ahora:

- **Auth canónico `authenticate()`** (`lib/api-auth.ts`): API keys **hasheadas**, con cupo mensual, IP allowlist y verificación de plan Enterprise. Header `Authorization: Bearer sk_...` (antes `api_key:` en texto plano).
- **Ownership por `user_id`**, no por la key: si el usuario regenera su key, conserva sus alertas. Consistente con los crons de entrega (que ya leen `alertas` por `user_id`).
- **Se eliminó la columna `alertas.api_key`** — guardaba la key en texto plano (liability). Tabla vacía → drop seguro; ningún cron la lee.
- Se borró el `validateApiKey` local duplicado de ambas rutas (`route.ts` + `[alerta_id]/route.ts`).

**Resultado — deuda de esquema cerrada.** Con esto hay **cero `.from('users')`** en todo el codebase. Se eliminaron los escape-hatches transitorios `fromUnsafe` y `requireServiceClientLegacy` (ya sin uso) y salió **`users` de la ALLOWLIST**. La ALLOWLIST del checker queda solo con `increment_api_usage` (falso positivo: la función existe en prod pero el generador de tipos no la lista). **Cero deuda real de acceso sin tipar.**

**Verificación:** `pnpm check` verde (tsc 0, eslint 0, db-refs 331, 17/17 tests). Migración versionada (`20260703_alertas_drop_plaintext_api_key.sql`).

## [1.75.2] — 2026-07-03

### `onboarding-emails` migrado a `auth.users` — drip de activación reactivado

El cron de emails de onboarding (recordatorio DT-e, éxito primer DT-e, retención) consultaba `public.users` (inexistente) para la lista/emails de usuarios, y trackeaba sus envíos en `outreach_log` (tabla de outreach a consignatarias, exige `consignataria_slug NOT NULL`, sin `user_id`) → **fallaba de punta a punta**. Ahora:

- **Usuarios desde `auth.users`** vía 2 RPCs nuevos (`SECURITY DEFINER`, `service_role`): `get_recent_user_infos(from, to)` (ventana de alta) y `get_user_infos(uuid[])` (por ids). `display_name` = `name`/`full_name` de la metadata (usuarios OAuth Google).
- **Dedup en tabla propia** `onboarding_email_log(user_id, email_type)` en vez de `outreach_log`.
- **Bug de columna** corregido: `user_dtes.cabezas` → `cantidad_cabezas` (el conteo de retención estaba roto).
- Pasa al **client tipado** (`requireServiceClient`), saliendo del client legacy.

Con esto, de los 2 consumidores del `users` inexistente queda **solo `alertas/*`** (el API-key legacy en texto plano) — próximo y último ítem de la ALLOWLIST, a migrar a `api_keys` hasheadas.

**Verificación:** `pnpm check` verde (tsc 0, eslint 0, db-refs 333, 17/17 tests). Migraciones versionadas (`20260703_get_user_infos_rpcs.sql`, `20260703_onboarding_email_log.sql`).

## [1.75.1] — 2026-07-03

### Burndown de deuda visible — 2 crons rotos reactivados + medios de pago + limpieza

Continuación de v1.75.0: se resolvieron **los 5 `TODO(canon)`** que habían quedado quarantined (features que el tipado destapó como rotas en prod). Ahora quedan **cero**.

**RPC canónico `get_user_emails(uuid[])` (SECURITY DEFINER, solo `service_role`).** La causa de fondo de varios cron rotos: `user_favorites` y `alertas` tienen FK a `auth.users`, no a `public.users`, así que el embed PostgREST `users(email)` no existe y los `.select('... users(email)')` fallaban. El RPC resuelve emails desde `auth.users` para un set de ids. Reusable por los dos crons.

**`cron/remate-reminders` — reactivado.** Los dos caminos (recordatorios a watchers de una firma; Mail-3 de resultados a productores con alerta) resolvían el email con el embed roto → **0 mails**. Ahora leen `user_id` y resuelven vía el RPC. `cron_state` no participaba (se `void`eaba).

**`cron/new-remate-alerts` — reescrito.** Estaba **triple-roto**: leía `cron_state` (tabla inexistente, y su resultado se descartaba con `void`), consultaba `alertas` por columnas inexistentes (`alerta_id`→`id`, `.eq('activa')`→`status`) y usaba el embed `users(email)`. Se eliminó `cron_state` por completo, se corrigieron las columnas y se resuelven emails con el RPC. **`cron_state` salió de la ALLOWLIST del checker.**

**`consignatarias.medios_pago` — reconciliado.** El feature "medios de pago" (endpoint + DAL + UI `MediosPagoSummary`) estaba construido pero la columna nunca se agregó a prod → el endpoint fallaba. Se agregó `medios_pago jsonb` (default `[]`) y el código volvió al client tipado.

**`webhooks/auth` — insert muerto eliminado.** Logueaba el welcome-email en `outreach_log`, que es la tabla de outreach a consignatarias (exige `consignataria_slug NOT NULL`, no tiene `user_id`) → el insert **siempre fallaba**. Se quitó; la entrega ya se rastrea vía Resend en `email_events`.

**Verificación:** `pnpm check` verde (tsc 0, eslint 0, db-refs 332, 17/17 tests). RPC probado contra prod. Migraciones versionadas (`20260703_get_user_emails_rpc.sql`, `20260703_consignatarias_medios_pago.sql`). Deuda restante en la ALLOWLIST: solo `users` (el API-key legacy de `alertas/*` + onboarding, que sigue en el client legacy sin tipar) — próximo chunk: migrar a `api_keys` hasheadas.

## [1.75.0] — 2026-07-03

### Canon Fase 2 — cerrar de verdad la clase de bug (no solo contenerla)

La Fase 1 (v1.74.0-1.74.1) fue contención: snapshot de esquema, scanner, pre-commit, fix puntual. Un review interno marcó, con razón, que eso NO alcanza para afirmar que la clase de bug "quedó cerrada": faltaba conectar los tipos, mover el enforcement a CI, no reintroducir silencios, y tener tests. Esta versión ataca cada punto.

**1. Tipos CONECTADOS al type system (antes: solo un regex checker).** Los tres clients Supabase ahora se instancian con `<Database>` (`createClient<Database>()` en `supabase.ts`, `supabase-server.ts`, `supabase-browser.ts`). Un `.from('alerts')` ahora es **error de compilación**, no solo un warning del scanner. Eso destapó **38 errores de tipo reales** — varios eran **bugs latentes de prod** que el scanner no podía ver: `videos/route.ts` comparaba `claimed_by` (columna inexistente) como si fuera un user id → **bug de autorización**, corregido a `claimed_by_email` vs `user.email`; `user_dtes.cabezas`→`cantidad_cabezas`; `alertas.alerta_id`→`id`; selects de `consignatarias` a `nombre`/`medios_pago` inexistentes. Los 38 se resolvieron: renombres verificados contra prod, coerción honesta de nullables en el borde (no defaults que cambien semántica), y quarantine explícito (`fromUnsafe` + `TODO(canon)`) para 5 features genuinamente rotas en prod (medios_pago, embeds `users(...)` sin relación, `outreach_log.user_id`).

**2. NO se reintrodujo un silencio (la crítica más dura).** El endpoint nuevo ya no puede convertir un fallo de datos en un `false` que parezca válido. La lógica se movió a un **DAL canónico** (`src/lib/dal/activation.ts`, no ad-hoc en la route): `getActivationStatus` **inspecciona `error` y LANZA** si la query falla; la route traduce eso a un **500 explícito**; y el componente `ActivationChecklist`, ante un 500, **no marca pasos como incompletos** (oculta el checklist en vez de mostrar estado falso). Además se alineó producto↔dato (otra observación): "Guardá un remate" ahora se mide contra `remate_favorites` (guardar un remate), no contra `user_favorites` (seguir una consignataria).

**3. Un solo service client.** `createAdminClient` (que era una 2da implementación divergente con `!` que tiraba en preview) ahora **delega** en `requireServiceClient` — hay UN service client canónico, tipado.

**4. Enforcement REAL en CI (el pre-commit no alcanza).** Nuevo workflow `.github/workflows/ci-check.yml` corre `pnpm check` (tsc + eslint + db-refs + tests) en cada push a main y cada PR. El pre-commit se saltea con `--no-verify` y depende de tener el hook instalado; la CI no. Ahora lo que entra por GitHub también se valida.

**5. El scanner deja de venderse de más.** `check-db-refs` documenta EXPLÍCITAMENTE su alcance: valida `.from('literal')`/`.rpc('literal')` en `.ts/.tsx/.js/.mjs` bajo `src/` y `scripts/` (antes solo `.ts/.tsx` de `src/`), ignora comentarios y `scripts/archive/`. Lo que NO puede validar (refs dinámicas `.from(variable)`) lo dice claro y lo delega al **tipado de los clients** (que ahora sí existe) — no finge cubrir "todos". Nuevo **modo estricto** (`--strict`) que hace que el DRIFT bloquee, para política por entorno.

**6. Tests (antes: cero).** Se agregó **vitest** + 17 tests: el parser del scanner (`parseTypes`/`parseSql`/`extractRefs` — incl. que ignora comentarios y buckets con guion), el DAL de activación (sin datos → false; con datos → true; **error de Supabase → LANZA**, no false), y el **contrato del endpoint** (no autenticado → 401; ok → 200; **DAL lanza → 500**, nunca un false silencioso).

**7. ALLOWLIST con gobernanza.** Cada entrada de deuda (`users`, `cron_state`, `increment_api_usage`) ahora lleva **dueño, fecha, severidad y criterio de vencimiento** — deja de ser un cementerio anónimo.

**8. Baseline del esquema.** `supabase/migrations/00000000_baseline_from_prod.sql` — snapshot column-level de las 55 tablas base de prod (autogenerado). Es de referencia/`db diff`; el baseline 100% fiel (enums, secuencias, índices, RLS) requiere `supabase db pull` con credenciales de DB (documentado, ROADMAP §P0.1).

**Verificación:** `pnpm check` en verde (tsc 0 errores — arrancó en 103 al tipar; eslint 0; db-refs 329 refs validadas; 17/17 tests). E2E data-layer de las tablas reconciliadas (`sell_zone_alerts`, `webhooks`, `remate_favorites` + RPC `get_remate_watchers`): insert→read→cleanup OK. Los 2 flujos auth-gated (`user_dtes`, `user_favorites`) quedan para verificación con sesión logueada (ROADMAP).

**Honestidad de alcance:** esto sí cierra la clase de bug para código nuevo (tipos + CI + tests + no-silencio). Lo que queda es burndown de la deuda ya visible (los `TODO(canon)`, la ALLOWLIST, los 2 flujos UI) — rastreado, no oculto.

## [1.74.1] — 2026-07-03

### Reconciliación del estado de Supabase — se destraban 5 features rotas en silencio

Continuación directa de v1.74.0: el `check-db-refs` había detectado **6 objetos que las migraciones del repo crean pero prod nunca aplicó** — features enteras que consultaban tablas inexistentes y **fallaban en silencio** en producción (por los `catch {}` vacíos). Este release **aplica esas migraciones faltantes a prod**, con el RLS correcto (no se reintrodujo ningún `USING(true)`).

**Aplicado a prod (migraciones ahora versionadas en `supabase/migrations/20260703_reconcile_*.sql`):**
- **`user_dtes`** (17 refs — todo el feature DT-e: upload con OCR, historial, stats, onboarding). RLS own-row para SELECT/INSERT/UPDATE/DELETE.
- **`sell_zone_alerts`** (alertas de zona de venta + su cron). RLS service-role-only.
- **`webhooks`** (registro de webhooks de la API). RLS on, service-role-only.
- **`remate_favorites`** (watch/guardar remates). Aplicada **HARDENED**: en vez del `USING(true)` de la migración original (que filtraba los `user_id` de todos), SELECT scopeado (`auth.uid() = user_id OR user_id IS NULL`) + insert/delete own-row. Incluye `get_remate_watchers`.
- **`consignataria_followers`** (view de conteo) con `security_invoker = on`.
- **Fix de `user_favorites`:** existía en prod pero con **RLS habilitada y 0 políticas** → nadie podía leer/escribir sus favoritos (la feature de "seguir consignataria" estaba rota). Se agregaron las 4 políticas own-row.

**Por qué ahora y no en v1.74.0:** en v1.74.0 se dejó como decisión pendiente por el riesgo de aplicar migraciones viejas a ciegas. Se aplicó controladamente: una por una, verificando existencia + RLS tras cada una, y corriendo el **security advisor** de Supabase al final (**limpio**: las tablas nuevas no aparecen en "RLS sin política"; `remate_favorites` no aparece en la lista de `USING(true)`; la view no es SECURITY DEFINER).

**Resultado:** drift del checker **6 → 0**; se regeneró `src/lib/database.types.ts` (57 → 62 tablas/vistas). Deuda documentada (ALLOWLIST): `users` (API-key legacy en texto plano) y `cron_state`.

**Pendiente (ver ROADMAP):** verificar los 5 flujos end-to-end en prod; baseline del esquema desde prod para versionar las ~16 tablas prod-only; tipar los clients con `<Database>`; `pnpm check` en CI.

## [1.74.0] — 2026-07-03

### Canon Agent — Fuente de verdad del esquema + fix de bug silencioso en prod

Este release ataca el hallazgo **crítico** del review general (2026-07-03): *no había fuente de verdad del esquema de base de datos*, y eso ya estaba produciendo bugs reales que fallaban en silencio. No es un cambio cosmético — es infraestructura de gobierno para que una clase entera de bug deje de ser posible. Documento completo: [`docs/PROYECTO-C-fuente-de-verdad-esquema.md`](docs/PROYECTO-C-fuente-de-verdad-esquema.md).

#### El problema, y por qué importa

El código habla con Postgres con strings sin tipar (`.from('tabla')`, `.rpc('fn')`). Como los clients Supabase se instancian **sin tipos** (`createClient()` en vez de `createClient<Database>()`), un `.from('alerts')` hacia una tabla que **no existe** compila igual y falla recién en runtime — y como casi todas esas queries están envueltas en `try {} catch {}` vacíos, **falla en silencio**. Nadie se entera. Verificando el esquema **real de producción** (proyecto `nyqkgorazkwcufkzxmhd`) contra el código, apareció un drift bidireccional serio:

- **Bug raíz (`src/components/dte/ActivationChecklist.tsx`):** consultaba `.from('alerts')` y `.from('saved_remates')`. **Ninguna de las dos tablas existe** — son typos de `alertas`/`remate_favorites`. Peor: usaba el client **anon del browser**, y aunque los nombres fueran correctos, RLS bloquea la lectura (`alertas` quedó `service_role`-only tras el hardening de seguridad; `user_favorites` tiene RLS on sin policy). O sea **dos bugs superpuestos**: nombre inexistente + arquitectura equivocada. Consecuencia: los pasos "Creá una alerta" y "Guardá un remate" del checklist de activación **nunca se marcaban**, sin importar lo que hiciera el usuario.
- **Drift "prod le falta lo que el repo tiene":** el nuevo escáner encontró **6 objetos** que las migraciones del repo crean pero **prod no tiene**, con el código usándolos igual — es decir, **features enteras rotas en silencio en producción**: `user_dtes` (17 referencias — todo el feature DT-e), `remate_favorites` (watch/guardar remates), `sell_zone_alerts` (alertas de zona de venta + su cron), `consignataria_followers` (top-followed), `webhooks` (registro de webhooks). Sus migraciones (`20260318_user_dtes.sql`, `20260625_sell_zone_alerts.sql`, etc.) **nunca se aplicaron a prod**.
- **Deuda sin migración en ningún lado:** `users` (el API-key legacy de `alertas/*` asume `public.users` con la key en texto plano — no existe) y `cron_state` (`cron/new-remate-alerts`).

#### Qué cambié y por qué

**Added — `src/lib/database.types.ts` (fuente de verdad del esquema).** Tipos autogenerados desde el esquema **real de producción**. Antes, "qué tablas existen" era conocimiento tácito en la cabeza de quien escribía cada `.from()`; ahora es un artefacto versionado y regenerable. Es la base para, más adelante, tipar los clients y que `.from('alerts')` sea error de compilación.

**Added — `scripts/check-db-refs.mjs` + `pnpm check:db-refs` (enforcement).** Un escáner que valida **todos** los `.from()`/`.rpc()` del código contra el esquema intendido = (prod, desde los tipos) ∪ (objetos que crean las migraciones del repo). Clasifica cada referencia en OK / **DRIFT** (la crea una migración pero prod no la tiene → warning, no bloquea) / **ERROR** (no existe en ningún lado → bloquea) / **ALLOWLIST** (deuda documentada con motivo). Por qué así: distinguir un **typo real** (`alerts`) de un **drift de migración** (`user_dtes`, que sí tiene migración pero prod no la aplicó) — tratar todo como error haría el checker inservible; ignorarlo escondería features rotas. Ignora referencias dentro de comentarios (enmascara `//` y `/* */` preservando líneas) para no auto-marcarse. Habría cazado el bug de `ActivationChecklist` en el commit que lo introdujo.

**Enforcement — `.githooks/pre-commit`.** El checker corre en cada commit (mismo mecanismo que ya se usa para el escáner de secretos). Bloquea el commit ante una referencia a una tabla/función inexistente. `--no-verify` para saltear un falso positivo real. Motivo: convertir la regla en algo que el sistema aplica solo, no que alguien tiene que recordar.

**Fixed — el bug de `ActivationChecklist`.** Se creó el endpoint **`GET /api/me/activation`** (`requireAuth` + `service_role`, `dynamic = 'force-dynamic'`) que computa `hasSavedRemates`/`hasAlerts` desde la tabla que **sí existe** (`user_favorites`), server-side y con el acceso correcto (bypassa RLS legítimamente). El componente ahora consume ese endpoint en vez de consultar tablas rotas con el client anon. Por qué endpoint y no solo renombrar: renombrar no alcanzaba — el client del browser no puede leer ninguna de esas tablas por RLS; el fix correcto es mover el cómputo al server.

**Deprecado.** `.from()`/`.rpc()` sin validar contra `database.types.ts`, y consultar tablas con RLS desde el client anon esperando leer filas de otro scope. Reemplazo: referencias validadas por `check-db-refs` + endpoints `service_role` para datos con RLS (patrón `/api/me/activation`).

#### Lo que NO hice (a propósito) — decisión pendiente del dueño

**No apliqué a ciegas las 6 migraciones faltantes a producción.** Crear esas tablas activaría features hoy rotas (DT-e, alertas de zona, etc.), pero son migraciones viejas nunca aplicadas y pueden tener conflictos (ej. la doble definición incompatible de `whatsapp_clicks` ya detectada). El plan de reconciliación seguro (baseline desde prod + aplicar una por una y verificando + resolver la deuda `users`/`cron_state` + tipar los clients + CI) está en el Proyecto C como **decisión pendiente**, no como algo a ejecutar sin aval.

#### Impacto

- El checklist de activación de DT-e vuelve a funcionar (para la señal que hoy es medible con `user_favorites`).
- Cualquier `.from('tabla_inexistente')` futuro se bloquea en el commit.
- Queda documentado, con evidencia, que **5 features están rotas en prod** por migraciones sin aplicar — algo que estaba oculto por los `catch {}` vacíos.

## Review general de la base de código — 2026-07-03

Auditoría estructural en 3 ejes (backend / frontend / datos) + review de los cambios de la sesión. Documento completo: [`docs/REVIEW-GENERAL-2026-07-03.md`](docs/REVIEW-GENERAL-2026-07-03.md).

**Veredicto:** islas de excelencia (webhook Rebill, api-auth, cron-auth, contrato `value-events`, `security_hardening.sql`) rodeadas de código que las reimplementa peor. El riesgo dominante no es un bug puntual sino **entropía de patrón** + **falta de fuentes de verdad únicas**. Mayor ROI = convergencia, no features.

**Hallazgo crítico — no hay fuente de verdad del esquema:** sin tipos generados; 16 tablas usadas en código sin migración en el repo (viven solo en prod, incl. `market_price_snapshots`); el hardening de seguridad vive en una migración tardía (si no se aplica a un entorno nuevo, vuelven las vulnerabilidades). **Bug real detectado:** `dte/ActivationChecklist.tsx` consulta `.from('alerts')`/`.from('saved_remates')` — tablas inexistentes (son `alertas`/`remate_favorites`) → falla en silencio.

**Concerns por eje (resumen):**
- **Backend:** esquema de API-key paralelo con keys en texto plano (`alertas/*`); 5 crons reintroducen el canal `?secret=` (no usan `authorizeCron`); DAL usado por 4/110 rutas (73 hacen `.from()` ad-hoc); dos service clients; zod inconsistente; sin error handler central.
- **Frontend:** god-components (`DashboardClient` 1535 líneas, `ConsignatariaProfileClient` 1344); trackers huérfanos (`TrackOnMount` dead code); sprawl de WhatsApp (6 componentes, `wa.me` en 16 archivos); faltan primitivos `<Button>`/`<Input>`. **La consolidación de analytics de la sesión SÍ cumplió su objetivo.**
- **Datos:** migraciones no idempotentes; `whatsapp_clicks` duplicada e incompatible; `remates.json` (450 KB) en el bundle del cliente; scraper sin validación de esquema.

**Roadmap (convergencia > features):** (1) fuente de verdad del esquema (baseline desde prod + tipos generados + CI `db diff`); (2) fix `ActivationChecklist`; (3) 5 crons → `authorizeCron`; (4) deprecar API-key en texto plano; (5) un service client + DAL como choke point; (6) partir god-components; (7) primitivos UI + borrar huérfanos; (8) sacar JSON del bundle cliente.

## [1.73.0] — 2026-07-03

### Analytics F2 (dedup/unificación) + retención F1 + bandeja de leads

- **Integridad de analytics — Fase 2:** `pro_prompt_view` deduplicado a UNA impresión por página (lo emitían 6 componentes → denominador del funnel inflado) y unificado a GA + ledger (`ProPromptView` reemplaza el `TrackOnMount` del Paywall); helper único `trackWhatsAppClick()` — las 3 superficies (perfil/SmartCTA/FAB) ahora emiten señales coherentes; `subscription_paid` deduplicado por `subscription_id` (no cuenta renovaciones).
- **Retención — Fase 1:** `HerramientasCTA` ("cosas para hacer": calculadora, mi-ganado, ¿vendo ahora?) surfaceada en `/precios` y `/mercado/arrendamiento` (entrada #1, 57% bounce).
- **Hook de pago — bandeja de leads:** tab "Leads (N)" en el dashboard del dueño verificado con la lista real (nombre, tel/email, mensaje, fecha, fuente) + botones WhatsApp/Email. La captura ya existía (`consignataria_leads`); faltaba la gestión.

## [1.72.0] — 2026-07-03

### Integridad de analytics — Fase 1 (fix pageview + higiene de eventos) + proyectos A/B

- **Fix de inflación de pageviews:** `PageViewTracker` dispara por cambio de `pathname`, no de `searchParams` (cada filtro/paginación era un `page_view` → inflaba pág/sesión, bounce, engagement en `/frigorificos/*`, `/mercado/arrendamiento`). Detectado cruzando GA4 (208 sesiones / 993 pv el 29-jun) con la data first-party.
- **Higiene de eventos:** guard de sesión en `SinceLastVisit` (disparaba ~3× por usuario en 4 páginas); wire al ledger de eventos que nunca llegaban (`alert_create`, `newsletter_subscribe`, `signup`) → los grupos recurrencia/lead del value-index dejan de estar vacíos.
- **Nav fix:** los links "Remates/Frigoríficos/Mercado" de la home eran anclas muertas (`#remates`…) → ahora van a las páginas reales. **Buscador** por nombre en la home. **Burbuja WhatsApp** movida al root layout (aparece también en la home de la raíz).
- **Docs:** `docs/PROYECTO-A-integridad-analytics.md` (root cause + auditoría + roadmap) y `docs/PROYECTO-B-motivos-para-quedarse.md` (retención por audiencia: productor vs consignataria, JTBD, cosas para hacer).

## [1.71.0] — 2026-07-02

### Captura de lead para consignatarias sin contacto público

Las firmas sin whatsapp/tel/email/web eran un **dead-end** ("Sin datos de contacto públicos todavía") — el lander frío (mayormente de IA) no tenía ningún camino. Nuevo `ContactlessLeadForm` en la Card C del perfil: botón "Pedí que te contacten" → form (nombre + tel/email) → `POST /api/leads`.

- **Tabla `consignataria_leads`** (migración `20260702_consignataria_leads.sql`, **aplicada en prod**): no existía, así que el endpoint tiraba 500 en cada envío. RLS on, sin acceso anon (contiene PII: name/phone/email/message), inserts vía `service_role`. El endpoint ya trae validación (zod) + rate-limit propio (3/IP/firma/día por `ip_hash`).
- **Value-event `lead_form`** (peso 10, grupo lead) para medir el lead capturado en `value_events`.
- Verificado en vivo: `/api/leads` → 200 + fila insertada (y borrada la de prueba); el form renderiza en `j-s-russo` reemplazando el dead-end.

## [1.70.0] — 2026-07-02

### Fix del nav de la home + instrumentación del funnel + buscador por nombre

- **Fix nav (reporte del dueño):** en la home, los links "Remates / Frigoríficos / Mercado" del top nav eran **anclas muertas** (`#remates`/`#frigorificos`/`#mercado` apuntaban a secciones inexistentes → no llevaban a ningún lado). Ahora van a las páginas reales `/remates`, `/frigorificos`, `/mercado`.
- **Funnel al ledger `value_events`** (antes solo emitía a GA4 → el ledger interno estaba vacío para el embudo): nuevo `emitValueBeacon()` (beacon sin duplicar el evento de GA4); `planes_view` + `checkout_start` desde sus helpers de analytics; `pro_prompt_view` (`TrackOnMount`) + `pro_prompt_click` (`ValueLink`) en el muro PRO; `subscription_paid` **server-side** desde el webhook de Rebill (peso 100 = la conversión).
- **Buscador** por nombre de consignataria en la home (typeahead client-side sobre las ~100 firmas → link directo al perfil): el caso típico de la IA es que el usuario ya sabe el nombre y no tenía dónde tipearlo.
- **Burbuja WhatsApp** movida del layout terminal al **root layout** para que aparezca también en la home de la raíz (que no usa el layout terminal).

## [1.69.0] — 2026-07-02

### Legibilidad + burbuja WhatsApp "sumá tu consignataria" (lead B2B medido)

Del reporte de tráfico/UX: la IA (Copilot + ChatGPT) es el canal de descubrimiento dominante y el sitio perdía esa demanda por legibilidad y falta de captura.

- **Legibilidad:** subidos los tokens mínimos que usan contacto/precios/CTAs — `text-xxs` 11→12px, `text-data` 13→14px, `label` 14→15px. Audiencia mayor, mobile-first.
- **Burbuja global de WhatsApp** → `wa.me/5493773418130` con mensaje "quiero sumar mi consignataria"; el clic se mide como value-event **`whatsapp_lead`** (peso 12, b2b). Se oculta en el detalle de una firma y en `/admin`.
- **Tabla `whatsapp_clicks`** (migración `20260702_whatsapp_clicks.sql`, **aplicada en prod**): el código (`/api/track/whatsapp`, CTAs) ya insertaba ahí vía `service_role` pero la tabla no existía → cada clic-lead se perdía en silencio. RLS on, sin anon.
- **CTA de conversión** en `/precios` → `/consignatarias` ("¿Querés vender a estos precios? Encontrá tu consignataria"): era un dead-end y es un top-landing de IA.
- **Perfil:** el contacto WhatsApp pasa de link `text-xxs` a **botón primario** verde legible.

## [1.68.0] — 2026-07-02

### Auditoría de seguridad + remediación (código + DB) — "building in the open"

Auditoría 0-day del repo público. Remediación desplegada en código y aplicada en la DB de producción.

- **Webhooks fail-closed:** `rebill` + `auth` ahora exigen el secreto y verifican la firma **incondicionalmente** — antes estaban gateados con `if (secret && !verify)`, así que un secreto sin setear (env nuevo, preview, rotación) saltaba la verificación entera → cualquiera podía forjar una suscripción y auto-otorgarse un tier pago. `rebill` deja de caer al `metadata.api_tier` del cliente; `resend` suma ventana anti-replay (svix timestamp).
- **Cron auth:** `post-remate-outreach` + 3 crons env-gated → `authorizeCron()` (fail-closed en todo entorno; antes bypassables off-prod o con el secreto sin setear, y `post-remate-outreach` era GET-triggerable → blast de email). `authorizeCron` deja de aceptar el secreto por query-string y compara en tiempo constante; `internal/cron-hook` idem.
- **DB (Supabase, aplicado en prod — migraciones `20260629_security_hardening*.sql`):** se sacaron las políticas `USING(true)` de `alertas`/`alerta_logs` (leakeaban a anon el `api_key` en texto plano) y `subscriptions`; `get_user_report_stats` (IDOR) e `increment_api_usage` (DoS de cupo) revocadas de anon/authenticated → `service_role`; `email_tracking` anon `FOR ALL` (leakeaba email + IP de cada destinatario) → INSERT-only; vistas `value_events_*` SECURITY DEFINER → invoker; funciones-trigger sacadas del RPC público.
- **App:** se enforcea el allowlist `allowed_ips` de las API keys (estaba guardado pero nunca chequeado); rate-limiter **durable en Postgres** para endpoints de email/escritura anónimos (el in-memory era per-instancia, inútil en serverless); SSRF en `webhooks/register` (resuelve DNS y rechaza IPs privadas); fuga del email del dueño en `auctions` GET (`select *` → lista explícita de columnas); validación en `track/whatsapp`; sanitización del `ilike` en `lots`; el checkout público deja de pre-confirmar cuentas (account squatting); **HSTS + CSP** (frame-ancestors/base-uri/object-src).

Verificado en vivo: headers presentes, `POST /api/webhooks/rebill` sin firma → 401, y políticas/grants confirmados en la DB. Diferido (decisión de producto): `fpt_approvals` anon ALL, `increment_aperturas` anon, listado del bucket, leaked-password protection de Auth.

## [1.67.3] — 2026-06-29

### Fix: Canal Rural ya no duplica O'Farrell/Mondino (alias de slug)

Verificando en vivo aparecieron 2 duplicados: Canal Rural slugifica algunos nombres distinto al canónico ("O'Farrell"→`o-farrell` vs `ofarrell`; "Alfredo S. Mondino"→`alfredo-s-mondino` vs `alfredo-sebastian-mondino`), dejando la firma 2 veces (su entrada propia + la de Canal Rural). Agregados los alias a `SLUG_DEDUP_MAP` → ahora colapsan en la entrada propia (con location) y la **enriquecen** con el deep-link de elrural. Verificado: O'Farrell y Mondino 30/06 quedan en 1 entrada cada uno, con el link de Canal Rural. Nota: futuras firmas de Canal Rural con slug divergente pueden requerir un alias nuevo (lo detecta `audit-data-integrity.mjs`).

## [1.67.2] — 2026-06-29

### Fix dedup: remates sin location (Canal Rural) ya no duplican

Los remates de Canal Rural no traen localidad (`location=""`), lo que rompía la clave del dedup (`date|slug|location`) y generaba **duplicados** (la firma aparecía 2 veces: una con provincia, otra sin). `deduplicateAuctions` ahora es de **dos pasadas, order-independent**: indexa primero las entradas "con location" por firma+fecha, y colapsa las sin-location en esa ancla (enriqueciéndola con el deep-link de elrural en vez de duplicar). Verificado: los 3 duplicados de Canal Rural se colapsan; el único residual es un caso pre-existente de ClicRural-vs-sitio-propio con strings de ubicación distintos (matching difuso, fuera de alcance).

## [1.67.1] — 2026-06-29

### Canal Rural sumado al fetch local (elrural.com/remates) — 3er agregador

`scrapeCanalRural()` (en `scrapers/nea.mjs`) parsea la agenda de remates televisados de `elrural.com/remates/` — server-rendered, bloqueada para datacenter (403) pero 200 desde IP residencial AR, así que entra por el fetch local (`local-nea-fetch.mjs`) junto a Entre Surcos + Rosgan. 1ra corrida: **20 remates** (total local 113). Source `tv`, con deep-link a `remates.elrural.com` por remate.

El dedup es seguro: keepea el primer ocurrencia (los existentes con provincia van antes que el localNEA) y a los duplicados solo les **suma** campos faltantes (catalogUrl/time) sin pisar — así que Canal Rural no degrada nada y enriquece remates ya conocidos con el link de elrural. Limitación honesta: ~18/20 entran sin provincia (los títulos no la traen); afecta solo a los Canal-Rural-exclusivos, que igual aparecen en perfil/listados aunque no en páginas por provincia.

## [1.67.0] — 2026-06-29

### Instrumentación del canal email — webhook de Resend (dejamos de volar a ciegas)

Evaluación del canal email reveló que **no medíamos nada**: 0 webhooks de Resend → sin tasa de apertura, click, bounce ni quejas. En 3 meses salieron ~115 mails (51 newsletters/cierre/digest a ~38 suscriptores + 64 de outreach a consignatarias), y la única señal medible que teníamos (los 64 pedidos de cargar resultados → `auction_results`) dio **0**. No se puede optimizar lo que no se mide, y el email es EL canal de la estrategia (alertas, liquidación, cierre).

- **Tabla `email_events`** (migración `20260629_email_events.sql`, **aplicada en prod**): recibe sent/delivered/opened/clicked/bounced/complained.
- **`POST /api/webhooks/resend`**: verificación de firma Svix (HMAC-SHA256 sobre `id.ts.body` con `RESEND_WEBHOOK_SECRET`, sin dependencia externa), dedupe de reintentos vía `processed_webhook_events` (source='resend'), insert normalizado (email_id, type, recipient, subject, campaign de tags, link, bounce_type).
- **`EmailHealthCard`** en `/admin/overview`: tasa de apertura / click / bounce / quejas sobre 30d (únicos por email_id), con estado vacío que explica el setup pendiente.

**Setup del dueño (una vez):** (1) Vercel env `RESEND_WEBHOOK_SECRET` = el Signing Secret del webhook; (2) Resend → Webhooks → Add Endpoint `https://www.consignatarias.com.ar/api/webhooks/resend` + seleccionar los eventos; (3) Resend → Domain → activar Open + Click tracking. Recién con eso el card se puebla.

## [1.66.3] — 2026-06-29

### Fetch local de Entre Surcos/Rosgan desde IP residencial AR (sin proxy)

Las 2 fuentes bloqueadas para la IP del runner (Entre Surcos fetch-failed, Rosgan 403) ahora se fetchean **desde la máquina del owner en Corrientes** (IP residencial AR → 200), sin pagar proxy. Nuevo `scripts/local-nea-fetch.mjs`: reusa las funciones canónicas `scrapeEntreSurcos()` + `scrapeRosgan()` (ahora exportadas; `main()` de scrape-auctions quedó guardado tras `import.meta.url === entrypoint` para permitir el import sin ejecutar todo), escribe `src/lib/data/remates-local-nea.json` y commitea solo ese archivo (rebase autostash). El scraper de la nube lo lee y mergea (dedup) — esas fuentes tienen slug fuera de `scrapableSlugs`, así que sobreviven como curated.

**Rinde:** primera corrida trajo **92 remates** (Entre Surcos 82 + Rosgan 10) que la nube perdía por completo. Agendable con `scripts/local-nea-fetch.bat` + Task Scheduler (2×/día). Best-effort por diseño: si la PC está apagada, la nube conserva el último archivo bueno como curated. Cero dependencia de terceros.

## [1.66.2] — 2026-06-29

### Revert del "fix" de scrapers v1.66.1 — el problema es la IP del runner, no los headers

La corrida de verificación mostró que v1.66.1 fue **net-negativo**: el UA de navegador NO resolvió Rosgan (sigue 403) ni Entre Surcos (sigue fetch-failed) — son **bloqueo a nivel IP del runner de GitHub Actions** (datacenter), no de headers (ambos endpoints responden 200 desde una IP residencial, con o sin UA) — y encima **regresó CACG y O'Farrell** (HTTP 415 desde el runner; con el código original daban 200), bajando el scrape de 255→119. Restaurados los helpers de fetch a su estado original conocido-bueno (verificado: diff exacto vs pre-fix).

**Conclusión honesta:** Rosgan y Entre Surcos no se arreglan por código — el runner de GitHub (IP de datacenter) está bloqueado por esos sitios. Resolverlo requiere infraestructura (proxy / IP residencial / runner self-hosted en AR), fuera de alcance de un cambio de scraper. Los demás scrapers vuelven a andar normal.

## [1.66.1] — 2026-06-29

### Scrapers más robustos: UA de navegador + retry (fix Rosgan 403 / Entre Surcos fetch-failed)

El log del scraper mostraba **Rosgan HTTP 403** y la cartelera de **Entre Surcos "fetch failed"** desde el runner de GitHub Actions (ambos endpoints responden 200 desde una IP normal → el fallo es IP/UA-específico del datacenter). Fix de robustez en los helpers de fetch (`scrape-auctions.mjs` + `scrapers/nea.mjs`):
- **UA de navegador real** en vez de sin-UA (scrape-auctions, que no mandaba ninguno) y del UA de bot "ConsignatariasBot" (nea) — varias APIs rechazan ambos.
- **Retry con backoff (3 intentos)** ante fallos transitorios (fetch failed, timeouts, 403/5xx intermitentes).
- **Referer/Origin** en la llamada a la API de Rosgan (filtra por origen).

Verificado local: con UA navegador + Referer, Rosgan devuelve 200 (5 rows) y Entre Surcos 200 (101k chars). Honesto: si el 403 de Rosgan fuera puro bloqueo de IP de datacenter, esto no lo resuelve — la prueba es la próxima corrida en el runner.

## [1.66.0] — 2026-06-29

### Matcher de streams de agregadores — surfacea remates de consignatarias sin canal propio

~47 consignatarias con remates próximos no tienen canal de YouTube propio: las transmiten **AGREGADORES** (Canal Rural, Rosgan, Entre Surcos y Corrales). El matcher de canal propio no las cubría → no figuraban en vivo. Nuevo `scripts/match-aggregator-streams.ts` (2da pasada en `scrape-auctions.yml`, tras el matcher de canal propio): para cada remate de hoy SIN `youtubeUrl`, busca en los canales con flag `isAggregator` un stream EN VIVO/UPCOMING cuyo título matchee la consignataria, y se lo attachea → aparece en su página vía el render de `youtubeUrl` existente.

Precisión validada sobre streams reales de Canal Rural + Entre Surcos:
- Exige keyword **"remate|feria|subasta" + needle estricta** (multi-palabra, sin sufijos societarios/genéricos) → elimina falsos positivos de topónimos (ej. "Hasenkamp" el pueblo) y palabras genéricas. Mapear a ciegas el top-de-búsqueda metía links errados; esto no.
- En la prueba encontró en vivo a consignatarias sin canal propio (Esteban Abelenda, Gananor Pujol) transmitidas por Canal Rural.

**Por qué:** el modelo consignataria→canal-propio deja afuera a las que se transmiten por broadcaster; el matching en tiempo de stream (no mapeo estático) las cubre confiable. Honesto: **precisión > cobertura** — solo attachea con match fuerte, no infla el número con mapeos dudosos.

## [1.65.1] — 2026-06-29

### "EN VIVO" en la página de cada consignataria (no solo con URL directa)

Bug: el perfil de la consignataria mostraba el botón "En vivo" / link de transmisión **solo** cuando el remate tenía un `youtubeUrl` directo (que el scraper adjunta recién DESPUÉS de transmitir). Las consignatarias con **canal de YouTube mapeado** (~53%, en `youtube-channels.json`) no figuraban en vivo el día del remate — ej. Pedro Noel Irey (canal mapeado, remate hoy) no mostraba nada.

Fix — reusa `resolveYoutubeUrl` (que ya cae al `/streams` del canal), sin data nueva:
- **Hero "próximo remate":** muestra "▶ En vivo ahora" cuando el próximo remate está en vivo (`getEffectiveStatus === 'live'`) y la consignataria tiene canal, linkeando al `/streams`. Con URL directa sigue igual.
- **Filas del cronograma:** mismo indicador "● EN VIVO" para remates en vivo ahora sin URL directa (cubre el caso de varios remates el mismo día — ej. 11hs y 14hs).

**Por qué:** el dato (calendario + mapeo de canal) ya existía; solo el perfil lo ignoraba. Honesto: el indicador sale solo durante la ventana en vivo (no antes), y solo para remates que figuran en el calendario — los que el scraper no captura (ej. broadcasts de Canal Rural a consignatarias sin canal mapeado) siguen sin aparecer: ese es un gap de DATOS, no de UI.

## [1.65.0] — 2026-06-29

### Remate en vivo: transcripción automática del cantaleo → ticker de precios preliminar

Nueva herramienta que lee el audio de un remate en vivo (YouTube) y publica un ticker de precios por categoría en `/remates/en-vivo` (~30-60s de latencia). Valida que el cantaleo es máquina-extraíble: contra el promedio oficial publicado por **JUA (Mercedes, Ctes — 22/05/25)**, el precio reconstruido del video da **~3% de error en las categorías limpias** (terneras −1,4%, vacas gordas −2,2%, invernadas +0,6%, toros −5%; novillos sigue flojo por la ambigüedad gordo/invernada). El número se muestra SIEMPRE como **"lectura automática · preliminar"**, nunca como precio oficial — el promedio real lo publica la consignataria al cierre (regla de confianza + posicionamiento neutral).

Arquitectura en dos piezas (el worker **NO** corre en Vercel — serverless no sostiene captura de audio en tiempo real):
- **Worker off-Vercel** (`scripts/live-remate-worker.py`): yt-dlp (stream) → ffmpeg chunks 30s → faster-whisper local → parser de la gramática del cantaleo (encuadre + chant base/incrementos + cierre "va una/va dos/vendí", precio = máximo del chant) → escribe a Supabase vía service_role. Corre a ~0,58x tiempo real (mantiene el vivo). **Bandas de plausibilidad dinámicas** ancladas al INMAG del día (`--inmag`) → generaliza a cualquier firma/fecha/inflación. Dedup de cierres que spannean segmentos; clasificación gordo/invernada por peso.
- **Sitio** (Vercel): migración `live_remate_session` + `live_remate_lot` (RLS lectura pública, escritura service_role), `lib/live-remate.ts` (sesión activa + promedios corrientes, soft-fail, descarta worker caído >3min), `/api/live-remate` (polling no-store), `<LiveRemateTicker>` en `/remates/en-vivo` (se auto-oculta sin sesión activa). Runbook: `docs/LIVE-REMATE.md`.

**Por qué:** abre el camino de datos por captura del stream público (alternativa a la ingesta consentida por IMAP) y materializa el viewer de mercado en vivo — no un marketplace de pre-oferta, sino dato read-only que no desintermedia a la consignataria. Pendiente: correr el worker contra un stream real; detección de segmentos de venta (el muestreo ciego cae en silencio/música); fine-tune del ASR sobre el corpus etiquetado que el pipeline genera.

## [1.64.0] — 2026-06-28

### Pivote al cluster que explota: captura de arrendamiento liderada por la liquidación

Profiling con datos (GA4 + GSC + newsletter_subscribers): TODO el crecimiento del sitio es UN cluster — "índice novillo arrendamiento" (`/mercado/arrendamiento` **+110% impresiones WoW**, superficie de queries ensanchándose ~1.100 impr nuevas/semana: "…semanal", "…cañuelas", "…el rural"). Pero NO es el que vende hacienda: es el **arrendador/arrendatario/contador que liquida un canon cada mes** (~85% nuevos, one-shot, no tocan /remates ni /consignatarias). Y estaba **casi sin convertir**: 2 emails en toda la historia del sitio contra el tráfico #2. Causa: le dábamos "un mail por mes / novedades" cuando el job es **liquidar** y la cadencia pedida es semanal/hoy.

Fix (quick win, código puro):
- **`ArrendamientoLiquidacionSignup`** reemplaza las dos capturas genéricas (`PriceAlertSignup` + `CierreMensualSubscribe`) en `/mercado/arrendamiento`. Lidera con la liquidación, no con novedades: inputs del contrato (kg/ha + ha) **inline** (no depende de haber usado el calculador antes), **canon en vivo** como ancla de valor, y promesa **cumplible** — el cierre mensual con TU canon ya calculado. Sin sobre-prometer "semanal" ni "constancia PDF" que aún no existen (regla de confianza). Sincroniza el contrato con el calculador (mismo localStorage).
- **Segmentación:** `arrendamiento-liquidacion` agregado a `SEGMENT_SOURCES.monthlyClose` → el cron `monthly-close` (activo) le manda su canon vía `lease_kg_ha`/`lease_hectareas`. Cerrado el gap que habría dejado al suscriptor sin recibir nada.

**Por qué:** alinea con la bibliografía verificada ([[posicionamiento_pro_consignatarias]]): se paga por la DECISIÓN/operación (liquidar), no por el número suelto. Es el test H1 directo sobre el tráfico que ya está explotando. Lo que sigue (diseño completo): constancia PDF citable + cadencia semanal + producto de liquidación PRO.

## [1.63.0] — 2026-06-26

### Modelo de venta TRUST-FIRST — describe, no ordena; alerta validada con backtest

Backtest del modelo de "¿cuándo vender?" sobre el INMAG en USD reales 2015-2026 (percentiles trailing, sin lookahead). Hallazgos: el orden `aguantar > neutro > vender` en retorno forward se sostiene en ambas mitades del período (la señal lleva información direccional real, no es humo). **PERO** en un bull estructural (2021-26) el percentil solo gatilla "vendé" casi todos los días (446 días) mientras el precio igual sube (+1,5% a 60d) — exactamente lo que erosiona la confianza: el productor vende y ve el mercado seguir subiendo.

Fix validado con backtest: la alerta ya **no** dispara por percentil solo, sino por la **conjunción "zona alta del año Y girando"** (precio en franja alta pero ≤ su media móvil de 90d, i.e. sin hacer nuevos máximos). Eso recorta ~84% de los falsos avisos del bull (446→72) y los 72 restantes precedieron **caídas** (-3,1% a 60d). No es un oráculo universal (en el régimen lateral 2015-20 el filtro se invierte), por eso el cambio de fondo es de **framing**: dejamos de dar la orden y pasamos a describir.

- **`computeSellZone`** ahora devuelve `zone` (alta/media/baja, descriptivo, ex-"verdict") + `trend` (subiendo/estable/bajando vs MM90) + `ma90` + `alertWorthy` (el gatillo trust-safe de la conjunción).
- **`SellZoneBadge`** muestra zona + tendencia + nota honesta ("en zona alta pero todavía subiendo — no necesariamente el techo") y un explícito "No es una recomendación".
- **Alerta (cron + emails)** dispara solo en `alertWorthy`; copy reescrito de imperativo ("Vendé hoy") a descriptivo ("está caro vs el año y empezó a girar — la decisión es tuya"). El mail de confirmación promete exactamente eso, sin sobre-prometer.
- **`/api/sell-zone`** expone la nueva forma (zone/trend/ma90/alertWorthy).

**Por qué:** "todo lo que erosione la confianza no nos gusta". Un modelo que ordena se puede falsar; uno que describe el percentil + la tendencia es siempre cierto y deja la decisión —y el riesgo— del lado del productor.

## [1.62.1] — 2026-06-26

### El valor PRO Usuario llega a la puerta de entrada (home)

Hasta ahora el home solo tenía conversión B2B ("¿querés estar acá?" para consignatarias) + el ValuationWidget. El productor — el grueso del tráfico SEO de precio (~5000 vistas/día) — no encontraba ningún hook de su valor (PRO Usuario) en la portada. Esta release pone el **par decisión** junto al ValuationWidget: el semáforo de venta (¿conviene vender hoy?) + CTA directo a `/mercado/vender-ahora`. **Por qué:** "sabés cuánto vale → ¿conviene venderla?" es la secuencia natural, y la mueve desde el front door donde entra la mayoría, no solo en las páginas de mercado internas. Home sigue ISR; el badge se hidrata client-side (sin impacto en SSG/SEO).

## [1.62.0] — 2026-06-26

### Semáforo de venta on-site — la señal "¿conviene vender hoy?" gratis y diaria

La mecánica de retención #1 en productos de precio agro (Bushel/DTN) es la señal "is now a good time to sell". v1.61 la entrega por mail (cuando entra en zona de venta); esta release entrega la versión **on-site, gratis y para todos**: un semáforo que muestra de un vistazo si el mercado está en **zona de venta / aguante / neutra** (INMAG en USD reales, percentil del año y del mes).

**Por qué importa para la conversión:** (1) da un motivo de volver TODOS los días, no solo cuando hay remate — ataca la baja stickiness (DAU/MAU ~5%); (2) hace la alerta más deseable — el usuario ve el estado y quiere que le avisen cuando cambie, así que el semáforo y la captura de alerta van apareados; (3) es valor-primero: damos la señal gratis y la decisión completa (lectura + brecha estacional + neto) queda en PRO.

- **`GET /api/sell-zone`**: señal pública (computeSellZone), cacheada 1h en el edge (`s-maxage=3600`). Cambia solo con el cierre diario.
- **`SellZoneBadge`**: el semáforo. Colores por veredicto (verde/ámbar/zinc), percentil 365 + 30, honestidad de precisión (preciso para novillo, dirección del mercado para el resto). Skeleton sin números falsos mientras carga.
- Montado en `/mercado/vender-ahora` (antes de calcular), `/mercado/inmag`, y las 6 páginas de categoría (apareado con la captura de alerta de esa categoría). Render client + endpoint cacheado → no afecta el SSG/SEO de esas páginas.

## [1.61.1] — 2026-06-26

### Captura de zona de venta en las 6 páginas de categoría

Extiende la captura de la alerta (v1.61.0) a `/mercado/[categoria]` — las 6 páginas de precio por categoría (novillo, ternero, vaca, etc.), justo debajo del precio (pico de intención). Cada página captura la alerta de SU categoría con el slug pre-seteado: quien mira "precio de la vaca" se anota a "avisame cuando la vaca entre en zona de venta". **Por qué:** multiplica las superficies de funnel-top con contexto exacto y cero infra nueva — estas páginas viven de SEO de precio ("cuánto vale un novillo"), la misma intención que la alerta resuelve. Render estático (sin tocar la DB en SSG).

## [1.61.0] — 2026-06-25

### Motor de alertas de "zona de venta" (FASE 1) — la primera pata del plan de conversión

Contexto: el sitio tiene tráfico fuerte (~150k vistas/mes, mayormente SEO de precio) pero conversión ≈0%. La research (3 streams: auditoría del producto PRO, datos GA4 del embudo, y playbooks de productos de datos/agro) cruzó en un diagnóstico: el problema no es el precio (USD ~6 contra una decisión de USD 16-20k/jaula), es **mecanismo + canal + un muro que pide pagar antes de dar valor**. El embudo medido: 814 usuarios ven el muro PRO → 16 clickean (~2%) → 3 envían el form → 0 pagan. La palanca #1 validada es capturar el contacto en el momento de máxima intención (los registrados convierten 10x) con un beneficio **sticky real**, no un paywall.

Esta release entrega ese beneficio: la alerta personalizada de zona de venta — el patrón Bushel/DTN ("avisar sobre TU posición, no publicar un feed genérico"), inexistente en el mercado argentino (Agrofy/Rosgan/Infocampo publican precios a todos; nadie te avisa a vos).

**Qué hace**
- El productor deja su email + categoría en `/mercado/vender-ahora` (después de ver el veredicto) o en `/mercado/inmag`, y recibe **un solo mail cuando su categoría entra en zona de venta** (percentil alto del INMAG en dólares reales), no por cada tick. Sin login, sin tarjeta, single opt-in.

**Piezas**
- **`sell_zone_alerts`** (migración `20260625_sell_zone_alerts.sql`): tabla con dedup en la propia fila (`last_sent_zone` + `last_sent_at`), RLS service-role. *(Pendiente: aplicar a prod — el classifier bloqueó la migración automática; SQL en el archivo.)*
- **`src/lib/market/sell-zone.ts`**: `computeSellZone()` — extrae la lógica de percentiles de `/api/vender-ahora` a un helper compartido para que el mail y el sitio nunca discrepen (mismo INMAG-USD, mismos umbrales). **Por qué:** evitar drift entre lo que el sitio dice y lo que el mail dice.
- **`POST /api/alertas/venta`**: alta idempotente (upsert email+categoria) + espejo del contacto en `newsletter_subscribers` sin pisar suscripciones previas + mail de confirmación con el percentil de hoy.
- **`GET /api/cron/sell-zone-alerts`**: el motor. 1×/día calcula la señal; si está en zona de venta avisa a los no-avisados de este episodio; si no, re-arma el latch. `authorizeCron` + `?test=email` para preview. Dedup re-afirma cada 14 días. **Por qué diario es seguro:** la mayoría de los días no manda nada.
- **`sendSellZoneAlert` + `sendSellZoneAlertConfirm`** (email.ts): plantillas terminal-dark con List-Unsubscribe (RFC 8058).
- **`SellZoneAlertSignup`**: captura category-aware; reemplaza en `/mercado/inmag` al `PriceAlertSignup` de cierre mensual (promesa vaga, sin motor) por esta (promesa cumplible, con motor). Dispara `alert_subscribe` para medir el embudo.
- **`.github/workflows/disabled/sell-zone-alerts.yml`**: cron armable (18:30 ART lun-vie). **NO activado** — se arma moviéndolo a `.github/workflows/`.

**Por qué es a la vez el "aha" y el sticky:** el productor ve el veredicto sobre su lote (aha), y se lleva el aviso para la próxima sin tener que volver a entrar (hábito/retención) — capturando el email que faltaba en el embudo. Es el riel para WhatsApp después (decisión: email primero).

## [1.60.1] — 2026-06-25

### Hotfix: `remates.json` con marcadores de conflicto

El commit de v1.60.0 incluyó `remates.json` con marcadores de conflicto de git (un `git stash pop` chocó entre la higiene C12 y un scrape remoto durante el rebase) → JSON inválido. Producción no se rompió (el build de Vercel falla y mantiene el deploy anterior). Resuelto tomando el lado upstream (scrape más reciente, 622 remates) + re-aplicando la higiene C12. JSON válido, build verde.

## [1.60.0] — 2026-06-25

### Wave 2 + 3 del plan de auditoría — SEO, conversión, datos y design system

Segunda y tercera ola del plan verificado (`docs/strategy/MODIFICATION-PLAN-2026-06-25.md`).

**SEO / distribución**
- **C6 — `/go/[slug]` a `noindex,follow`**: es superficie de share (QR/WhatsApp/.ics), no SEO; duplicaba indexablemente a `/consignatarias/[slug]`. **Objetivo:** cortar la canibalización (su gemelo SEO ya tiene self-canonical).
- **C7 — OG dinámica para `/go/[slug]`**: la metadata apuntaba a `/og-consignataria.png` (404) → previews sin imagen al compartir. Nuevo `opengraph-image.tsx` (ImageResponse, espeja el de la ficha, con badge PRO). **Objetivo:** subir el CTR del canal de distribución.
- **C11 — Entidad INMAG unificada a "Mercado Agroganadero de Cañuelas"** en el JSON-LD (Dataset de `/mercado/inmag` + `/mercado/[categoria]` + arrendamiento) + `sameAs`. Borrado el `aggregateRating` muerto de `SaaSPricingSchema`. **Objetivo:** una sola asociación marca↔INMAG para los motores de IA.

**Conversión**
- **C9 — Desambiguados los dos "PRO" en la ficha**: el gate de Medios de Pago ahora dice **"PRO USUARIO"** (productor, $7.900) y el bloque de activación **"PRO CONSIGNATARIA"** (firma, $45.000), con a-quién-sirve cada uno. **Objetivo:** que el usuario entienda qué compra en la pantalla de decisión.
- **C10 — CTA B2B en la vista provincial de frigoríficos** (`FrigorificoProvinceView`): la landing orgánica de mayor profundidad (hasta 10 min) no tenía ningún CTA. Sumado "Reclamar perfil" + "Datos para empresas". **Objetivo:** activar la línea B2B en el flujo de mayor profundidad.

**Datos**
- **C8 — `/remates/ciudad` usa el campo `province` real** en vez de parsear `location` (que tenía la provincia mal en 76 casos: Vicuña Mackenna→Neuquén, etc.). **Objetivo:** geografía correcta en un producto que vende precisión.
- **C12 — Higiene de datos**: 50 títulos con `\r\n` saneados (+ `cleanTitle` en el scraper para que no recurra), typo `alopnso→alonso`, fusión de la entidad duplicada Lehmann (104→103 perfiles), y borrado de `public/robots.txt` obsoleto (precede `robots.ts`).

**Design system (Wave 3)**
- **C13 — `/mercado/arrendamiento` migrado al tema terminal** + nuevo `MarketHero` compartido (número-hero con DeltaFlash + AnimatedPrice + quick-stats). Antes era 100% SaaS crudo. **Objetivo:** una sola estética en arrendamiento→inmag→ficha.

_Nota: C8 y C9 los disparó un rate-limit del servidor a mitad del swarm; C8 ya estaba aplicado y C9 + la consistencia de C11 en `/mercado/[categoria]` se completaron a mano._

## [1.59.0] — 2026-06-25

### Wave 1 del plan de auditoría verificada — 5 quick-wins (conversión + SEO + a11y)

Primera ola del plan (`docs/strategy/MODIFICATION-PLAN-2026-06-25.md`), cada cambio verificado con evidencia dura antes de ejecutar. Falsos positivos del audit (overflow mobile, "INMAG $0", 108-vs-104) descartados, no tocados.

- **C1 (crítico, SEO) — Borrado el `AggregateRating` FABRICADO** (`JsonLd.tsx`, `ConsignatariaProfileSchema`): inyectaba `ratingValue` literal + `reviewCount` = nº de remates (no reseñas) en las 104 landings `/go/[slug]`. **Objetivo:** eliminar el riesgo de penalización manual de Google sobre el dominio — el activo de citabilidad que todo el sitio protege. Cero structured-data de reseñas sin reseñas reales.
- **C2 (crítico, conversión) — PRO-prompt → `/upgrade`** (era `/planes`, `ProUpgradePrompt.tsx`): el prompt de máxima intención (sobre inmag #2 y arrendamiento #3) mandaba al catálogo de 3 audiencias (3 clics) en vez del checkout email-first de 1 paso. **Objetivo:** destrabar la fuga medida `pro_prompt_view 420 → click 16` (CTR 0,5% → meta >2%).
- **C3 (alto, conversión) — Sacado el muro de login del CTA sticky mobile** (`MobileStickyCTA.tsx`, rama productor → `/upgrade` en vez de `/login`): mobile es ~48% del tráfico. El login wall ya había costado $0; el sticky lo reintroducía. **Objetivo:** menos fricción en el CTA primario mobile (el POST autenticado se mantiene solo con sesión; el login B2B $45.000 se dejó intacto, es necesario).
- **C4 (alto, conversión) — Quitado el gancho verde "probá gratis"** de `/upgrade` (`upgrade/page.tsx`): el elemento más llamativo de la página que cobra era un link de SALIDA a la versión gratis, antes del precio. **Objetivo:** una sola acción primaria → subir form_start→submit.
- **C5 (medio, a11y) — `AnimatedPrice` respeta `prefers-reduced-motion`**: usuarios con reduced-motion ven el valor final directo, sin el count-up. (El valor SSR ya era correcto — el "$0" del audit era un frame de animación, refutado.)

## [1.58.0] — 2026-06-25

### God commands en `/admin/overview` + fix del nombre "Colombo Y Maliagno2"

El god-panel pasa de read-only a **accionable**, y se corrige el dato sucio que lo motivó.

**God commands (panel accionable):**
- **Deep-link al editor** — `/admin/consignatarias` (que YA tenía formulario + PATCH) ahora abre el editor de una firma directo con `?slug=<canonical>` (auto-selecciona + scroll, soft-aviso si no existe; `useSearchParams` envuelto en `<Suspense>`).
- **Feed accionable** — en `LiveActivityFeed`, cada fila de consignataria suma un mini-link **"✎ editar"** → `/admin/consignatarias?slug=…`. Desde el panel: ves quién está activo → click → editás el nombre.
- **Launchpad `GodCommandsCard`** — card nuevo en el overview con accesos directos a todas las herramientas de gestión (editar consignatarias, claims, frigorífico-claims, reseñas, suscriptores, ops).

**Fix de dato "Colombo Y Maliagno2" (era el ejemplo del owner):**
- Era un **alias mal scrapeado** en `remates.json` (no un registro de la DB — la tabla ya tenía "Colombo y Magliano SA" bien, y el registro de slugs ya mapeaba la variante). Solo el `consignatariaName` crudo de los remates mostraba el typo.
- **Corregido el dato actual:** 13 remates en `remates.json` (`consignatariaName` + `consignatariaSlug`) → canónico "Colombo y Magliano SA" / `colombo-y-magliano` (mergean con la firma real).
- **Fix durable:** `scrape-auctions.mjs` suma un `CONSIG_SLUG_FIX` que normaliza ese alias al canónico antes de escribir, así no reaparece en el próximo scrape.

## [1.57.0] — 2026-06-24

### `/admin/overview` modo dios: 6 cards en vivo para administrar todo el sitio + widget de tráfico semanal

Ampliado el panel admin a un dashboard maestro: el feed en vivo arriba, y debajo un grid de 6 cards que cubren todo el sitio. Auto-refresh cada 45s (`AutoRefresh`, `router.refresh()`). Todo first-party/Supabase (en vivo sin depender de nadie), soft-fail por sección, read-only, mobile-friendly.

- **Tráfico semanal** (`WeeklyTrafficCard` + `src/lib/admin/ga4.ts`): el widget pedido. Listo para **GA4 real** vía service-account server-side (`getGa4Weekly()` lee `GA4_SA_KEY` + `GA4_PROPERTY_ID`; soft-fail a null sin credenciales, sin hardcodear nada). Mientras GA4 no esté conectado, muestra un aviso honesto + un **proxy first-party en vivo**: vistas de perfil 7d vs 7d previos + por día.
- **Conversión/Revenue** (`ConversionRevenueCard`): suscriptores activos (total + nuevos 7d + por source), firmas PRO (manual vs subscription), pitches de conversión (`outreach_log` 7d/30d + último), señal de pagos (`processed_webhook_events`).
- **Salud del dato** (`DataHealthCard`): frescura de `market-prices.json` (rojo si >36h), INMAG, remates (próximos/hoy/en-vivo/total), frigoríficos, última corrida del scraper.
- **Cola de moderación** (`ModerationQueueCard`): claims de consignataria/frigorífico pendientes, reviews por aprobar, arrepentimiento — con count + link directo ("al día ✓" en gris si 0).
- **Actividad de email** (`OutreachActivityCard`): últimos envíos (`outreach_log`), resumen por tipo 7d, bajas, y **estado on/off de los motores** warm/recordatorios (leyendo si su `.yml` está activo o en `disabled/`).
- **Salud del sistema** (`SystemHealthCard`): errores ops 24h, latencia media, estado de todos los crons (rojo si fallaron/atrasados), link a `/admin/ops`.

**Para encender el tráfico GA4 real:** setear en Vercel `GA4_SA_KEY` (JSON del service account con permiso Viewer en la propiedad + Analytics Data API habilitada) y `GA4_PROPERTY_ID` (el numeric, no el `G-…`). Sin eso, el card usa el proxy first-party.

## [1.56.0] — 2026-06-24

### Panel admin `/admin/overview`: overview de todo + comportamiento EN VIVO

Panel admin nuevo (gateado, read-only) con un overview del producto y, sobre todo, el **comportamiento en vivo de los usuarios** — sobre datos first-party, porque GA4 no es accesible desde el server (no hay credenciales en el env de prod).

- **Feed EN VIVO** (`LiveActivityFeed`, client): pollea `/api/admin/live` cada 10s sobre `profile_views` (cada fila = un usuario viendo un perfil ahora). Muestra las últimas ~30 vistas con "hace Xs/min", tipo, nombre/slug linkeado a la ficha, **host del referrer** (de dónde vino) y **dispositivo** (Mobile/Desktop del user-agent). Header con dot pulsante + "N activos · últimos 5 min"; filas nuevas flashean; soft-fail mantiene lo último. **Por qué:** es lo más cercano a "quién está navegando ahora" con dato propio y confiable.
- **KPIs** (`Stat`/`Delta`): vistas 5min/1h/24h, suscriptores newsletter (total + nuevos 7d + desglose por source), firmas PRO (`getFeaturedSlugs`), remates próximos, frigoríficos, errores ops 24h, última corrida de cada cron.
- **Comportamiento 24h:** top perfiles más vistos (linkeados), split consignataria vs frigorífico, y sparkline de vistas por hora.
- Endpoint `/api/admin/live` admin-gated (mismo patrón que `/api/admin/dashboard`), `no-store`, `force-dynamic`. Lógica compartida en `src/lib/admin/live.ts`. Tab "EN VIVO" primero en `AdminNav`.

## [1.55.0] — 2026-06-24

### Motores de email LISTOS Y ARMABLES: warm de conversión PRO + recordatorios (con dedup)

Los dos motores quedaron construidos, testeados (test-send al inbox del owner), dry-run'd y con dedup — **pero NO auto-armados**: el sistema de seguridad (correctamente) requiere que el humano dé el push final que activa envío saliente automático a consignatarias externas que no optaron-in. La config buena vive en `disabled/`, lista para mover y prender.

**Dedup en recordatorios — `remate-reminders/route.ts` (prerrequisito real)**
- El loop de envío **no tenía dedup**: con cron horario, un remate vive ~2h en la ventana T-24h → habría mandado **mails duplicados** al productor. Agregado dedup persistente sobre `outreach_log`: clave `remate_reminder:<id>:<timing>` + email, ventana 7 días (`loadSentReminderKeys` + `sendDeduped`). Ahora es seguro correr cada hora.

**Config armable (en `disabled/`, lista):**
- **`pro-consignataria-outreach.yml`** (warm): schedule **Lun-Vie 10:00 ART**, `min=10`, `dry=0`; el route capea a **1 envío/corrida**. Dry-run: 15 consignatarias elegibles (≥10 vistas/30d, no-PRO, no-baja); arrancaría por la de más tracción (Coop. Lehmann, 34 vistas). 1:1 `FROM_PERSONAL`, List-Unsubscribe + footer legal Memola Medios SAS, suppress, `outreach_log` (1/slug + cooldown 30d).
- **`remate-reminders.yml`** (productor opt-in): schedule **cada hora** (ventana T-1h; el dedup evita repetir). T-24h / T-1h ("en vivo" sólo con YouTube) a watchers + segmento subasta-por-firma.

**Para armar (lo hace el owner):** mover cada `.yml` de `.github/workflows/disabled/` a `.github/workflows/` y pushear — o agregar una regla de permiso. Para frenar: moverlo de vuelta a `disabled/`.

**Pendiente:** limpieza del flag `featured` (3 eventos) — write a prod bloqueado por el clasificador; el owner corre el SQL.

## [1.54.0] — 2026-06-24

### Overview mobile impecable + motores de email (warm PRO + recordatorios) listos y gated

Mobile del `/overview` rehecho + los dos motores de envío construidos con todas las salvaguardas, **sin prender ningún cron** (test-send + activación = decisión humana).

**`/overview` mobile (390px) — `OverviewClient.tsx` + `SinceLastVisit.tsx`** (desktop intacto vía `sm:`/`lg:`)
- "Mercado hoy" pasaba a `flex-wrap` apretado → en mobile ahora `grid grid-cols-2` con INMAG full-width como héroe (`text-4xl`) y Maíz/USD/Remates en 2 columnas. Jerarquía clara: el INMAG es lo primero.
- Padding exterior `px-2`→`px-3`. Filas de remates con touch target real (`min-h-[44px]`, antes ~22px) + feedback `active:`. Links de footer con hit-area extendida.
- Nombre de categoría era `text-xxs` (dato clave) → `text-data`; la tabla de categorías scrollea dentro de su `overflow-x-auto` en vez de romper los 390px.
- Spacing entre paneles `gap-px` (hairline) → `gap-2` en mobile. La barra `SinceLastVisit` ya no desborda: label corto ("Última visita") + `truncate` + `flex-shrink-0`.

**Fundación email — `src/lib/email.ts`**
- Helpers reusables: `listUnsubHeaders()` (RFC 8058 de dos URLs: one-click + fallback) y `legalIdentificationHtml()` (razón social **Memola Medios SAS**, "obtuvimos su email del registro público del MAG", opt-out destacado) — el requisito legal para outreach sin infringir.
- `sendConsignatariaViewsOutreach` (warm) ahora trae `List-Unsubscribe` + el bloque legal. `sendRemateReminder` ahora trae `List-Unsubscribe`. `sendRemateResultsToProducer` ya lo tenía.

**Motor WARM de conversión PRO — `pro-consignataria-outreach/route.ts`** (gated, cron en `disabled/`)
- Reescrito al patrón seguro: `authorizeCron` + `?test=<email>` + `?dry=1`. Selección: consignatarias con **≥10 vistas/30d** (`profile_views`), email no-null, que **NO** sean ya PRO (`getFeaturedSlugs`), que **NO** se hayan dado de baja (suppress vía `newsletter_subscribers status='unsubscribed'`), respetando `outreach_log` (1 vez por slug + cooldown 30d). **Goteo: cap duro 1/día.** Sin migraciones.

**Recordatorios de remate al productor — `remate-reminders/route.ts`** (gated, cron en `disabled/`)
- Secuencia T-24h / T-1h ("en vivo" SOLO si hay `youtubeUrl`, si no degrada a catálogo) / resultados (solo con promedios). 1 CTA + UTM + List-Unsubscribe por mail. `watchlist-notify` re-mapeado en `newsletter-segments.ts` a un segmento de subasta-por-firma (ahora que hay motor).

**Nota:** ningún cron prendido. El test-send (a tu inbox) y la activación los hacés vos. El flag `featured` (limpiar eventos) quedó pendiente de tu autorización del write a prod (el clasificador lo bloqueó).

## [1.53.0] — 2026-06-24

### Flujo "Consignataria PRO": ahora una firma que paga aparece destacada donde el productor busca

El email de bienvenida PRO promete *"aparecés con prioridad (destacado)"*, pero las 3 superficies de descubrimiento de mayor tráfico **ignoraban o tenían desactivada** la señal PRO — una firma de $45.000/mes no aparecía destacada en ningún lado salvo su propia ficha. Cerrar este gap es prerrequisito de cualquier venta. Cero email, cero cron, cero riesgo (estrategia completa en `docs/strategy/RESEND-STRATEGY-2026-06-24.md`, gitignored).

**Fuente unificada — `src/lib/featured.ts` (nuevo)**
- `getFeaturedSlugs(): Promise<Set<string>>` — devuelve los slugs PRO (`consignatarias.featured=true` **O** subscription activa), soft-fail a `Set` vacío. `/api/featured-slugs/route.ts` refactorizado para usarlo (mismo contrato `{slugs:[]}`). **Por qué:** una sola fuente de verdad para todas las superficies, en vez de reimplementar la lógica en cada una.

**Superficies reconectadas a la señal PRO:**
- **`/remates`** (`RematesClient.tsx`): el render dorado de fila PRO (ProBadge + barra ámbar + glow) ya existía pero estaba **muerto** — `useState(new Set())` sin setter y el fetch comentado *"DISABLED: no PRO subscribers yet"*. Re-habilitado el fetch + setter → la fila dorada se dispara para firmas PRO. **Por qué:** `/remates` es la página de mayor intención y la fila premium estaba apagada por una optimización de costo que ya no aplica.
- **`/consignatarias`** (`page.tsx` + `ConsignatariasDirectoryClient.tsx`): el directorio ahora ordena **PRO primero** (server + en todos los modos de sort del client) y renderiza `ProBadge` junto al nombre; el `ItemList` JSON-LD lista las PRO primero. **Por qué:** es la página que el welcome menciona literalmente ("buscar consignataria") — incumplir ahí era el mayor riesgo de churn/credibilidad. *(Se omitió `VerifiedBadge` en el directorio: las entries no traen el campo `verified`, solo la ficha — no afirmamos un dato que no tenemos.)*
- **Home wall** (`page.tsx` + `ConsignatariasShowcase.tsx`): reemplazado el hardcode `WALL_FEATURED=['hk-agro']` por `getFeaturedSlugs()` — las PRO se fuerzan al wall, se ordenan primero y muestran `ProBadge` en el tile. **Por qué:** una PRO nueva sin remates recientes no entraba al muro.
- **OG image** (`opengraph-image.tsx`): píldora dorada **PRO** en la preview que se ve al compartir el perfil por WhatsApp (canal natal del rubro). **Por qué:** superficie de prestigio desperdiciada — la preview no comunicaba el upgrade pagado.

**Nota:** esto es solo el carril *ship-now-safe* de la estrategia. El motor de conversión warm (N-vistas → PRO), los recordatorios de remate y el cold legal quedan **gated** para decisión del owner (ver doc). Cero envíos nuevos en esta tanda.

## [1.52.0] — 2026-06-23

### Estrategia de email: fix de segmentos, CTAs de captura, deliverability + digest más grande

Auditoría y mejora del sistema de email (captura, segmentos, templates, secuencias). Se commitea el **subset seguro**; los envíos nuevos quedaron diseñados pero **frenados** (ver "Frenado a propósito"). Detalle y porqué.

**Fix de segmentación — `src/lib/newsletter-segments.ts`**
- `alerta-inmag` y `alerta-arrendamiento` → mapeados a `monthlyClose`. **Por qué:** caían al weekly de remates por el fail-safe (peor destino: remates casi no tiene demanda GSC), cuando lo que prometen es el precio del novillo/INMAG — exactamente el contenido del cierre mensual. Arrendamiento es la demanda GSC #1 (4.718 impresiones).
- `watchlist-notify` → mapeado **explícito** a `weekly` (no por fail-safe silencioso). **Por qué:** los crons de aviso-por-firma siguen desactivados; hasta prenderlos, el weekly es lo único que cumple. Se re-mapeará a un segmento de subasta-por-firma cuando se activen.

**Mejoras de captura (CTAs/copy con intención GSC real)**
- `ValuationWidget.tsx`: el botón "🔔 Alertas de precio" prometía algo sin motor → ahora "Recibí el cierre mensual" + confirmación alineada a lo que realmente llega, y link de resultado a `/mercado/arrendamiento` (la landing que rankea para la demanda #1). *(Se corrigió además un `<a>` interno → `<Link>` que rompía el build.)*
- `NewsletterSignup.tsx`: default source `homepage`→`cierre-mensual` (homepage caía al weekly remates), copy declara la promesa ("El número del novillo para tu arrendamiento, cada mes"), y se arregló un `mt-14 absolute` que se solapaba en mobile.
- `CierreMensualSubscribe.tsx`: H3 ahora captura la query literal top de GSC ("Precio del novillo para arrendamiento — cada mes a tu mail").
- `PriceAlertSignup.tsx`: copy bajado a la promesa cumplible hoy (cierre mensual), con "arrendamiento/canon" explícito para esa variante.
- `WatchlistNotifyOptin.tsx`: copy suavizado a lo que el weekly cumple, manteniendo el argumento anti-ITP ("así no perdés lo guardado").

**Deliverability + atribución — `src/lib/email.ts`**
- Headers **List-Unsubscribe + List-Unsubscribe-Post (RFC 8058)** agregados a los emails de marketing/lifecycle de mayor volumen (antes solo el digest los tenía). **Por qué:** requisito 2024 de Gmail/Yahoo para bulk senders; sin esto los mails de más volumen caen a spam y arrastran la reputación del único dominio verificado (que también manda los transaccionales de pago).
- **UTM** en los links de los templates de alto volumen (`utm_source=email&utm_campaign=…`). **Por qué:** hoy GA4 no atribuye ninguna conversión a email salvo el digest — el cuello comercial es medir qué funciona.

**Digest más grande (tu feedback "está chico") — `digest-template.ts`**
- Ancho 520→**600px** (estándar de email), fuentes del cuerpo +30-40% (cuerpo 11-13px→14-16px), INMAG protagonista a **42px**, más padding/aire, CTA más grande. Misma lógica (UTM, headers, pixel) intacta.

**Ruta gated lista (dormida) — `remate-reminders/route.ts`**
- Mejorada con modo `?test=` y los mails de subasta al productor (opt-in real), pero **sigue en `disabled/`** — no se programó cron. Testeable, no auto-envía.

**Frenado a propósito (el swarm se pasó de las reglas; lo revertí):**
- **Outreach en frío a consignatarias** (confirmación de horario/YouTube): revertí el cambio en `post-remate-outreach` (cron horario **activo**, +263 líneas). Es cold outreach a emails institucionales → riesgo existencial con la AUP de Resend (una suspensión corta TODO el transaccional de pago). El copy quedó diseñado; se construye aparte, en goteo 1:1, con revisión explícita.
- **Migración de esquema** (`capture_context`) y su uso en `el-corredor`: revertidos (regla: sin migraciones; además rompería los inserts en prod).
- **2 `.yml` de cron** (`weekly-digest`, `onboarding-emails`): no se commitean — la programación de cualquier envío es decisión humana.

## [1.51.0] — 2026-06-23

### Digest sendable (3 endpoints) + arreglo de datos + página de baja que faltaba

Cierre de la infra del digest "qué cambió" para que pueda enviarse de forma responsable, fix del dato sucio detectado en el preview, y un bug de compliance pre-existente que apareció en el camino. Detalle por archivo y por qué.

**Envío del digest — como pipeline SEPARADO (no pisa el newsletter PRO)**
- `src/app/api/cron/weekly-digest/route.ts` (**nuevo**): `POST` gateado por `authorizeCron`. Construye el digest por destinatario (`buildDigestModel` + `buildDigestEmail`) y envía con `sendDigestEmail`. Reusa **exactamente** la lógica de destinatarios del cron PRO (`newsletter_subscribers status='active'` → `isWeeklyRecipient` → `capForFreePlan`). Modo TEST seguro: `?test=<email>` envía solo a ese email. **Por qué separado:** el cron del lunes (`/api/cron/weekly-newsletter`) envía los **remates destacados de consignatarias PRO** (monetización) — reemplazarlo lo habría borrado. El digest es retención, va por su cuenta; la programación del envío queda como decisión humana (no se agregó ningún `.yml` nuevo).
- `src/lib/email.ts`: nuevo `sendDigestEmail(email, {subject, html, headers})` — mismo FROM verificado y `getResend()` que el resto, reenvía los headers `List-Unsubscribe`/`List-Unsubscribe-Post` (RFC 8058). No se tocó `sendWeeklyNewsletter`.
- `src/lib/ops.ts`: `'weekly-digest': 168` en `EXPECTED_CRONS` para visibilidad en `/admin/ops`.

**Pixel de apertura + baja one-click**
- `src/app/api/newsletter/digest/open/route.ts` (**nuevo**): `GET` que devuelve un PNG 1×1 (`no-store`) y registra `digest_open` con `logEvent` fire-and-forget. **Por qué:** el `<img>` del template lo necesitaba; nunca debe fallar la imagen aunque falle el log.
- `src/app/api/newsletter/unsubscribe/route.ts` (**nuevo**): `POST` (one-click RFC 8058, lo dispara el cliente de correo) y `GET` (fallback). Marca `newsletter_subscribers.status='unsubscribed'` + `unsubscribed_at`. Idempotente, sin auth (es one-click), valida formato de email. **Por qué:** el header `List-Unsubscribe-Post` lo anunciaba pero el endpoint no existía → algunos clientes mostraban el botón nativo y fallaba el POST, ensuciando reputación del remitente.

**Página de baja `/unsubscribe` — bug de compliance pre-existente**
- `src/app/unsubscribe/page.tsx` + `UnsubscribeConfirm.tsx` (**nuevos**): la página a la que apuntan **todos** los emails (footer "Desuscribirme", líneas 387/481/732/873 de `email.ts`) y el redirect del one-click **no existía** → daba **404 en todos los envíos vivos**, no solo el digest. Creada y hecha **prefetch-safe**: NO da de baja en el GET (los escáneres de Gmail/Outlook prefetchean y desuscribirían a quien no clickeó); muestra un botón de confirmación que hace el POST. `noindex`. **Por qué:** un link de baja roto es un problema de CAN-SPAM/deliverability que afectaba a toda la base, no solo a esta feature.

**Arreglo de dato sucio (detectado en el preview del digest)**
- `scripts/scrape-auctions.mjs`: agregadas `"BAHIA BLANCA"` y `"BAHÍA BLANCA"` → `"BUENOS AIRES"` al *city-to-province correction map* para que el scraper no vuelva a etiquetar mal.
- `src/lib/data/remates.json`: corregido el patrón completo — **13 valores de `location`** que terminaban en `, CORRIENTES` siendo su `province` real `BUENOS AIRES` (Bahía Blanca, Ranchos, Bolívar ×2, Carmen de Areco, Tres Arroyos, Ituzaingó, General Lavalle, Junín ×2, Lobos, Navarro). **Por qué:** en un mail real "Bahía Blanca, Corrientes" quedaba pésimo; la corrección es auto-consistente (se alineó el token de `location` al `province` que la propia fila ya traía bien). Las 6 filas legítimas de Corrientes (Mercedes, Goya, etc.) no se tocaron.

**Pendiente (decisión humana):** elegir cuándo/cómo se difunde el digest (día, y si coexiste con el newsletter PRO o se alterna) — el envío está listo y testeable, pero no se programó un cron automático.

## [1.50.0] — 2026-06-23

### Wave 2 (desmuro del watchlist) + Wave 3 (vida en landings + digest "qué cambió" en preview)

Segunda y tercera ola del plan de retención validado. Detalle por archivo y el porqué de cada cambio.

**Gate de medición — `src/lib/analytics.ts`**
- Agregados 6 wrappers tipados (mismo patrón objeto-único + guard `PROD_HOSTS`): `trackWatchlistSave({item_type, auth_state})`, `trackWatchlistReturn({count})`, `trackWatchlistNotifyOptin({item_type})`, `trackWatchlistMerge({merged})`, `trackDigestOpen({campaign})`, `trackDigestClick({campaign, target})`. **Por qué:** cerrar el loop save→return→notify→merge y open/click del digest con eventos propios — el plan prohíbe iterar sin baseline, y no se puede confiar en `newVsReturning` de GA4 (Safari/ITP borra la cookie).

**Wave 2 — desmuro del watchlist/favoritos** *(W2 del plan, GO/med)*
- `src/hooks/useFavorites.ts`: nueva capa **localStorage** para anónimos (clave `cnsg_favorites`, helpers `readLocalFavorites`/`writeLocalFavorites` con soft-fail). `add/remove/isFavorite` operan contra localStorage si anónimo, contra Supabase si logueado. **Por qué:** el 99,5% del tráfico es anónimo y no podía guardar nada — el muro de login mataba el único hook de recurrencia ya construido.
- `useFavorites.ts` — **merge al loguear (client-side):** en `fetchFavorites`, si hay `user` + favoritos en localStorage, se insertan en `user_favorites` (dedup por el `23505` unique ya manejado), se limpia localStorage y se dispara `trackWatchlistMerge`. **Por qué:** que el productor no pierda lo guardado anónimo al crear cuenta; se hace sobre el listener `onAuthStateChange` existente para **no tocar** `auth/callback`.
- `useFavorites.ts` — `trackWatchlistReturn({count})` una vez por mount si hay favoritos y es visita recurrente (detectada por la clave `cnsg_last_visit` que ya escribe `SinceLastVisit`). **Por qué:** medir si guardar sube el retorno (la hipótesis del win).
- `src/components/ui/FollowButton.tsx`: **eliminado el redirect a `/login`** (antes L42-43). Guardar es instantáneo; dispara `trackWatchlistSave({item_type, auth_state})`. El dropdown ahora bifurca: anónimo ve el opt-in de email; logueado mantiene los toggles Supabase por favorito. **Por qué:** value-first — primero el valor (guardar), después el pedido de email.
- `src/components/ui/WatchlistNotifyOptin.tsx` (**nuevo**): opt-in de email compacto, **segundo paso** (no en el primer save). Postea a `/api/newsletter` con `source='watchlist-notify'` (misma infra que `PriceAlertSignup`), dispara `trackWatchlistNotifyOptin`. Copy ataca el pitfall ITP: el email es a la vez el canal de aviso y la forma de no perder lo guardado ("Así no perdés lo guardado", porque Safari borra localStorage a los 7 días de inactividad). **Por qué:** el kill-list prohíbe pedir email al primer save (reintroduce el muro) y prohíbe prometer "guardado permanente" sin email.

**Wave 3 (on-site) — vida en las landings de mayor tráfico**
- `SinceLastVisit` (ya instrumentado en v1.49.0) montado en **`/frigorificos`, `/mercado/inmag` y `/mercado/arrendamiento`** (antes solo en `/overview`). Cada server page arma su snapshot (`inmagDate`/`value`/`change` de market-prices, `rematesUpcoming` de remates.json), copiando el patrón de `/overview`. **Por qué:** el tráfico aterriza en esas landings, no en `/overview`; ahí es donde el recurrente debe ver "qué cambió desde tu última visita".
- `src/components/landing/FreshnessStamp.tsx` (**nuevo**): "Actualizado recién / hace X h / hace X días" (client, computa contra `Date.now()`, soft-hide si la fecha falta/es inválida/futura). Montado discreto en `/frigorificos` (banner SENASA) y `/mercado/inmag` (reemplaza el texto estático "Actualizado hoy" por la fecha real del dato). **Por qué:** señal de **confianza** (recency), explícitamente **no** vendida como palanca de retención — la evidencia (NN/g) dice que el lever de retorno es el email-digest, no el badge on-site.

**Wave 3 (digest) — "qué cambió esta semana", en modo PREVIEW, sin envío automático** *(W4 del plan, MAYBE/med)*
- `src/lib/newsletter/digest-content.ts` (**nuevo**): generador de deltas semanales — INMAG Δ%, categoría que más se movió, remates de los próximos 7 días — con **soft-fail por sección** (si una sección no tiene dato, se omite). **Por qué:** el contenido del digest tiene que ser real y degradar con gracia, no romper el mail.
- `src/lib/newsletter/digest-template.ts` (**nuevo**): plantilla HTML on-brand terminal, con links **UTM** (`utm_source=digest&utm_campaign=que-cambio`) para medir `digest_click`, pixel de apertura y headers **RFC 8058** (`List-Unsubscribe` one-click). **Por qué:** deliverability y medición desde el diseño (el kill-list exige one-click unsubscribe + UTM o el mail cae en spam y daña la reputación del dominio que manda los transaccionales de pago).
- `src/app/api/cron/weekly-newsletter/preview/route.ts` (**nuevo**): route **GET de preview/dry-run** protegido por `authorizeCron`. Renderiza el HTML del digest sin enviar (`?secret=…` → HTML; `&format=json` → modelo + headers; `&email=…` → destinatario de prueba). **Por qué:** el envío es **outward-facing** (mails reales a suscriptores) — se construye listo y revisable, pero **no** se repunta el cron del lunes ni se modifica el envío vivo (`../route.ts`) ni el `.yml`. Activarlo es una decisión humana tras revisar el preview.
- **Pendiente deliberado para activar el envío** (NO hecho, por seguridad): (a) handler de envío que consuma `buildDigestEmail`; (b) `GET /api/newsletter/digest/open` (pixel `digest_open`); (c) `POST /api/newsletter/unsubscribe` (one-click RFC 8058). Hasta crearlos, pixel y botón nativo de baja caen en soft-fail; el link `GET /unsubscribe` ya funciona como fallback.

## [1.49.0] — 2026-06-23

### Gate de medición + Wave 1 de retención (validado contra GA4 + GSC)

Tras testear las conclusiones del audit contra datos reales, el cuello resultó ser **conversión + retorno**, no surfacing ni freshness. Esta tanda construye el gate de medición y la primera ola accionable (plan en `docs/strategy/`, gitignored).

**Gate de medición** — `src/lib/analytics.ts` suma 4 eventos tipados (`since_last_visit_shown/click`, `alert_subscribe`, `internal_nav_click`) y el embudo PRO (`checkout_start`/`checkout_redirect`/`cta_click`) ahora acepta `context`+`variant`. Nada se itera sin baseline.

- **Embudo PRO instrumentado:** cada paso (paywall → CTA → checkout) ahora es segmentable por superficie y variante (logged-in vs email-first) en `/upgrade`, `/planes` y el sticky mobile. Es el cuello de los $0 (1.678 → 18 → 1) y por fin se puede ver dónde se pierde.
- **Alerta de precio email-first (Fase 0)** en `/mercado/inmag` y `/mercado/arrendamiento`: un input de email sin login (reusa Resend), con copy según la intención real de búsqueda (GSC: "precio novillo arrendamiento hoy/mensual", "inmag hoy"). Valida demanda antes de construir el motor de umbral.
- **`SinceLastVisit` instrumentado** (disparaba cero eventos) + ahora clickeable a `/overview`.
- **Surfacing provincial:** los hubs `/frigorificos` y `/consignatarias` ahora emiten una grilla de **`<a href>` SSG reales** a las páginas provinciales (antes solo filtro client, cero link crawleable), priorizadas por demanda GSC, con `internal_nav_click`.

## [1.48.0] — 2026-06-23

### Audit de retención (GA4 desde marzo) + primera ola de "vida" dinámica

Audit integral con tráfico real de GA4 (5.492 sesiones desde el 1-mar). Diagnóstico central: **retención casi nula — 87% del tráfico es 100% nuevo (4.046 nuevos vs 525 recurrentes), pero los recurrentes rinden 2× (367s vs 171s/sesión, 3,5 vs 2,2 páginas)**. La causa: dato congelado en build, contenido top mal surfaceado y cero "razón para volver". Primera ola de fixes:

- **USD blue en vivo** (`src/lib/markets/usd.ts`, dolarapi.com, server-side soft-fail) descongela la cinta del home, que pasa a **ISR (15 min)** para refrescar entre rebuilds. El delta del DeltaFlash ahora es real, no `change:0`.
- **"Desde tu última visita"** (`SinceLastVisit`, localStorage sin backend) en `/overview`: le muestra al recurrente qué cambió (INMAG + remates nuevos) desde que entró por última vez — el segmento que rinde 2×.
- **Countdown "Próximo remate en Xh Ym"** (`NextRemateCountdown`, client + `Date.now()`) en `/remates` (la página más pegajosa, bounce 5,8%).
- **Descongelado de páginas temporales**: `/remates` y derivados (`hoy`, `mañana`, `semana`, `en-vivo`, `fin-de-semana`) + `/overview` pasan de `revalidate=false` a ISR `3600` — su nombre prometía tiempo real y servían la fecha del build.
- **Surfacing del contenido top**: en el nav, **Frigoríficos** (página #1 con 1.447 pv) sube al primer lugar de DIRECTORIO; **Arrendamiento** (mayor tiempo/pv y demanda mal capturada) sube en MERCADO; se suma **Internacional** (Chicago) al dropdown.

## [1.47.1] — 2026-06-22

### Panel Chicago: decimales en formato es-AR

El panel de Chicago formateaba con punto (`5.46`) mientras el resto del sitio y la comparación local usan coma es-AR (`5,46`) — el mismo número aparecía en dos formatos en la misma página. Unificado a coma.

## [1.47.0] — 2026-06-22

### Comparable interanual en USD + subpágina de referencia internacional

**"Comparable mes a mes — últimos años" ahora en USD.** Graficaba INMAG en ARS/kg, donde la inflación hace que cada año "explote" hacia arriba y no se compara nada. Pasado a **USD/kg (INMAG ÷ dólar blue)**: medido en dólares la inflación se neutraliza, los años se superponen y recién ahí se lee la estacionalidad y el cambio real interanual.

**Nueva subpágina `/mercado/internacional`.** La referencia de Chicago (CME) ahora tiene su propia página: el panel en vivo (Live Cattle + Feeder Cattle en USD/kg), un bloque **"Novillo argentino vs. Chicago"** que muestra a qué % del valor del novillo de Chicago cotiza el gordo local (INMAG USD vs Live Cattle), y contenido explicativo de qué mide cada contrato + metodología/alcance. Enlazada desde el panel de `/mercado` y sumada al sitemap.

## [1.46.0] — 2026-06-22

### /mercado: referencia internacional — futuros de Chicago (CME)

Nuevo factor de mercado financiero en `/mercado`: panel **"Referencia internacional · Chicago (CME)"** con el **novillo gordo (Live Cattle, LE=F)** y la **invernada (Feeder Cattle, GF=F)**, convertidos de ¢/lb a **USD/kg vivo** — el benchmark global del mismo producto que cotiza el sitio, para leer el precio local contra el mundo.

Fuente: endpoint público de Yahoo Finance (sin API key), fetch server-side cacheado (`revalidate` 6 h), conversión `¢/lb ÷ 100 × 2,2046`. Falla suave: si el feed no responde, el panel no renderiza y `/mercado` no se rompe. Etiquetado como cotización diferida y referencia internacional (no precio local). Lib en `src/lib/markets/chicago.ts`, componente `ChicagoReference`.

## [1.45.1] — 2026-06-22

### Ficha de frigorífico: misma cabecera de identidad

Replicada la identidad-primero de las consignatarias en las fichas de frigorífico. La cabecera chiquita ("FICHA DEL ESTABLECIMIENTO" + nombre en `text-lg`) pasa a una cabecera de identidad: marca (monograma con el color de la etapa, ya que los frigoríficos no tienen logo) + **nombre en grande** + epígrafe ("Frigorífico · tipo") + fila de metadata con localidad/provincia, matrícula SENASA y estado de habilitación (vigente / sin registro). El resto de la ficha (datos registrales, habilitación SENASA, ciclo, relacionados) ya era panel-based y queda igual.

## [1.45.0] — 2026-06-22

### Ficha de consignataria: identidad primero (estilo ALYC / gestora)

Al entrar a una ficha (ej. Bressan) lo primero que aparecía era un bloque de prosa SEO — la identidad de la firma quedaba relegada más abajo. Reordenado: ahora **encabeza la ficha interactiva**, con una cabecera de identidad rediseñada —logo grande (80px) + nombre en grande (no en mayúsculas comprimidas) + epígrafe "Consignataria de hacienda" + provincias, total de remates y próximos— como un perfil de ALYC o de gestora de fondos. Debajo siguen las 3 tarjetas (próximo remate / precios / contacto) y el resto.

El resumen citable, las existencias bovinas (SENASA) y la lista de próximos remates se reagruparon en un panel **PERFIL** al pie, server-rendered para SEO, con el mismo lenguaje visual del resto (terminal-panel, tokens) en vez de prosa suelta en gris.

## [1.44.3] — 2026-06-22

### Ficha de consignataria: "Próximos remates" ahora se lee como título

En la ficha, el resumen, la línea de existencias bovinas y la lista de próximos remates fluían como un único bloque de prosa, así que "Próximos remates de …" no se distinguía como encabezado. Agregado un separador (línea superior + aire) y un guion de acento delante del título para marcarlo claramente como sección, antes del cronograma y el directorio.

## [1.44.2] — 2026-06-22

### INMAG en dólares: gráficos interactivos + carga como el resto de los mercados

La página `/mercado/inmag-dolares` usaba SVGs estáticos (sin interacción). Migrada a `PriceLineChart` —el mismo primitivo del sistema de diseño que el resto de los mercados— en sus tres vistas (reciente, 5 años, década completa PRO): al pasar el mouse sobre la curva ahora muestra **precio + fecha** en tooltip, con eje Y a escala completa. `ProChartGate` aprende a recibir un chart interactivo (`children`) además del SVG legacy, así el histórico PRO también es navegable.

**Frescura del dato:** verificado contra Supabase —serie INMAG y dólar blue al 2026-06-19 (último día de remate MAG; el INMAG se publica por jornada de remate, no a diario). La página es SSG con rebuild diario.

## [1.44.1] — 2026-06-22

### Nav: fuera el tag "SEO" de Arrendamiento

"SEO" era jerga interna (la razón por la que rescatamos esa página, no algo que le importe a un ganadero) filtrada a la UI. Eliminado el tag de Arrendamiento (desktop + mobile) y quitado del sistema de tags del nav. Quedan solo tags con sentido para el usuario: LIVE (dato en vivo) y PRO (función de pago).

## [1.44.0] — 2026-06-22

### Sistema de diseño — Fase 2 (datos) + Fase 3 (fluidez) + rediseño por página

Segunda ola sobre la fundación de v1.43.0. Tres fases en secuencia (spec `docs/strategy/DESIGN-SYSTEM.md`).

**Fase 2 — Lenguaje de datos:** nuevas primitivas en `src/components/ui/` — `DataTable` (tabla terminal con número consistente, tint por signo, fila navegable SEO-safe, skeleton de carga), `PriceCell` (valor + `Delta`, "—" para null) y `ChartCard`/`Series` (wrapper de `PriceLineChart` que recibe `tone` semántico y resuelve el color por token, rompiendo el acoplamiento al hex). Migradas las superficies de **mercado** (`/mercado`, `/mercado/inmag`, `/mercado/[categoria]`): tablas, stats y variaciones ad-hoc → primitivas + tokens.

**Fase 3 — Fluidez:** `PageTransition` (cross-fade en navegación client, SSR-safe, en el layout), `Skeleton` + variantes (texto/stat/tabla/card, CLS cero), y `DeltaFlash` (wash de color sutil cuando el dato vivo cambia, sin que el número salte). Todo con tokens de motion y `prefers-reduced-motion` respetado.

**Rediseño por página:** `/overview`, ficha de consignataria y `/remates` migrados a las primitivas (DataTable/PriceCell/Stat/Delta/Badge/ChartCard) — pasada de consistencia, manteniendo estructura y funcionalidad. Menos color crudo, un solo lenguaje de dato.

## [1.43.0] — 2026-06-22

### Sistema de diseño integrado — Fase 0 (fundación) + Fase 1 (discoverability)

Un swarm de 10 agentes analizó tráfico + discoverability y auditó el design system. Hallazgo central: **el sistema existía pero no se obedecía** (636 colores crudos, dos `tone-maps` en conflicto, sin tokens de motion, primitivas solo-CSS) y **la navegación no exponía el valor** — `/mercado/inmag`, el activo #1 por tráfico y tiempo, ni estaba en el nav. Spec completo en `docs/strategy/DESIGN-SYSTEM.md`.

**Fase 0 — Fundación:**
- **Color semántico con una sola fuente de verdad** (`src/lib/ui/tokens.ts`): resuelto el conflicto donde "neutral" valía `#f4f4f5` en un componente y `#a1a1aa` en otro para el mismo tono. `HeroNumber` y `StatPill` ahora importan el mapa canónico.
- **Tokens de motion** (duraciones fast/base/slow + easings) en `tailwind.config` + utilidades en `globals.css`.
- **Primitivas React tipadas** en `src/components/ui/`: `Delta` (variación de precio, color por token, nunca "0% verde"), `Stat`, `PageHeader`, `Badge`.

**Fase 1 — Discoverability / navegación:**
- **Nav reorganizado por modelo mental** (grupos desplegables accesibles, teclado + Escape + click-outside): MERCADO sube **INMAG hoy** y rescata **Arrendamiento**; HERRAMIENTAS saca la **Calculadora** del footer; DIRECTORIO une consignatarias + frigoríficos; REMATES con sus vistas temporales. El activo #1 deja de ser un callejón SEO.
- **Breadcrumb unificado** (visual + JSON-LD desde un solo array) en `/mercado/inmag`, `/frigorificos/[provincia]` y `/mercado/[categoria]`.
- **Footer** de ~28 links planos → sitemap de 4 columnas con jerarquía (Datos · Producto · Empresa · Legal), despriorizando las páginas trust frente a INMAG/Calculadora.

Las fases 2-3 (primitivas de dato, fluidez) y los rediseños por página (overview/consignatarias/remates) se construyen sobre esta base.

## [1.42.3] — 2026-06-21

### /overview: cero duplicación de categorías

La fila "Mercado hoy" mostraba Novillo/Ternero/Vaca y la tabla de categorías también (2×). Ahora la fila es solo macro (INMAG + maíz + USD + remates hoy) y las categorías viven una sola vez, en su tabla.

## [1.42.2] — 2026-06-21

### /overview rehecho de verdad + fix del gráfico

El rediseño anterior seguía siendo caótico. Reescrito desde cero:
- **Sin ticker**: duplicaba el snapshot (INMAG/novillo/maíz aparecían 2×). Ahora una sola fila "Mercado hoy" como fuente única.
- **Remates arriba y a la izquierda** (lo accionable), no enterrados; layout denso de 2 columnas centrado (`max-w`) en vez de paneles full-width desparramados.
- **Sección "Accesos" eliminada** (duplicaba el navbar → menos footers/links confusos).
- **Gráfico arreglado**: el punto de precio era un óvalo estirado (un `<circle>` SVG deformado por `preserveAspectRatio="none"`) → ahora es un punto HTML redondo; las labels del eje Y dejaron de pisar la línea y las fechas. Aplica a todos los gráficos (`PriceLineChart`).

## [1.42.1] — 2026-06-21

### Logo de Farming Salentein en el remate especial

Se cableó el logo real del expositor (`/logos/salentein-farms.svg`) en el destaque y en el badge de la card. Como el logo es de texto oscuro, los chips pasaron a fondo claro para que se lea sobre el tema oscuro.

## [1.42.0] — 2026-06-21

### Remates especiales (sistema reusable, sembrado con Farming Salentein)

Algunas consignatarias operan remates especiales de cabañas/expositores premium (reproductores, razas destacadas, streaming, pre-oferta). Nuevo sistema config-driven para destacarlos de forma sutil.

- **Data + helpers** (`remates-especiales.json` / `.ts`): una entrada por remate especial (consignataria operadora, expositor, razas, fecha, lugar, lotes, modalidad, pre-oferta, `brandLogo` opcional). Lookup por `consignatariaSlug + date`.
- **Componente `RemateEspecialDestaque`**: card premium y sutil (tag "REMATE ESPECIAL", badge del expositor, razas como chips, fecha/lugar/lotes, badge de streaming, pre-oferta como gancho).
- **Integración**: destaque debajo del hero en el perfil de la consignataria operadora + badge del expositor en la fila del remate en el cronograma.
- **Sembrado**: Farming Salentein → Etchevehere Rural · Braford & Angus Colorado · 20-ago-2026 · S. Rural Curuzú Cuatiá · ~60 toros + ~300 vientres · streaming · 5% OFF en pre-oferta. El remate ya existía en los datos (id 543); el sistema lo enriquece sin tocar el scraper.
- Reusable: sumar otro (ej. Reggi + Cabaña El Tigre) es una línea en el JSON. El logo del expositor se cablea solo al dejar el archivo en `/public/logos/` y setear `brandLogo`.

## [1.41.3] — 2026-06-21

### Mapa de cobertura: SVG completo de las 24 provincias

Corrige el recorte de v1.41.2 (se había perdido Jujuy y simplificado contornos). Se integró el SVG **autoritativo y completo** (24 jurisdicciones, contornos a precisión total). Las 13 nombradas + 11 de contexto se renderizan, ninguna se descarta: Jujuy y todo el país vuelven a verse. Heat por conteo real en las 10 cubiertas; hover (nombre + remates) y click → `/remates/[slug]` intactos.

## [1.41.2] — 2026-06-21

### Mapa de cobertura de la landing con trazados precisos de provincias

- Reemplazado el mapa esquemático (círculos sobre una silueta low-poly) por uno con **contornos reales de provincias** (SVG depurado del auto-trazado provisto: se descartaron los micro-paths de puntos repetidos que no dibujaban nada).
- **Heat data-driven**: cada provincia cubierta se pinta con intensidad ámbar **escalada por su conteo real de remates** (`sqrt(count)`), de Buenos Aires (242) a Santiago del Estero (1). Las no cubiertas quedan tenues como contexto.
- **Hover** muestra nombre + N remates; **click** en una cubierta navega a `/remates/[slug]`. Interfaz del componente intacta (la landing no cambió).
- Limitación conocida: San Luis (25 remates) no viene como path nombrado en el SVG de origen, así que por ahora no se pinta — su geometría no está individualizada.

## [1.41.1] — 2026-06-21

### /overview reorganizado + gráficos de mercado interactivos

- **Gráfico INMAG arreglado** (no mostraba nada): el "Tendencia 8 Semanas" renderizaba **356 puntos diarios como 356 barras `flex` sub-pixel** → una mancha verde sin forma (y el título "8 semanas" era falso). Reemplazado por un gráfico de línea interactivo con la serie completa.
- **/overview reorganizado**: del grid denso de 2-3 columnas a **4 secciones verticales con jerarquía clara** (snapshot de mercado · tendencia INMAG · remates · accesos). Mismo dato, sin caos, sin emojis.
- **Gráficos de mercado interactivos**: nuevo `PriceLineChart` reusable (SVG, sin dependencias de red) con **escala Y completa** y **tooltip al hover (precio + fecha)**. Aplicado a overview, `/mercado`, `/mercado/[categoria]` y el LongTermChart; `/mercado/inmag` y `/mercado/arrendamiento` ya eran interactivos.

## [1.41.0] — 2026-06-21

### Sistema interno de conteo de eventos de valor

Atribución propia, unificada y queryable de las acciones con **valor atribuible** del journey — lo que GA4 fragmenta y no expone por engine/entidad. Convierte la medición en un sistema.

- **Taxonomía con pesos** (`src/lib/value-events.ts`, fuente de verdad): 17 eventos en 7 grupos (recurrencia, lead, engagement, funnel, conversión, descubrimiento AI, B2B), cada uno con un peso = proximidad a la plata (ej. `subscription_paid` 100, `checkout_start` 30, `calendar_subscribe` 12, `contact_whatsapp` 10, `pro_prompt_view` 1).
- **Tabla `value_events`** + beacon `/api/track/event` (valida contra el registro y **deriva el peso server-side**, no confía en el cliente) + vistas de agregación ponderada (`value_events_daily`, `value_events_by_entity`).
- **`trackValueEvent`** (cliente): espeja a GA4 y manda el beacon con **atribución de fuente/engine/entidad** (deriva ai/organic/direct/referral del referrer + el engine que dejó el AiReferralTracker).
- **Instrumentado** en los eventos clave: `calendar_subscribe` (recurrencia), `contact_whatsapp`/`catalog_click`/`live_click` (lead+engagement), `claim_cta_click` (B2B).
- **Índice de valor** = Σ (eventos × peso), desglosable por grupo, evento, fuente, engine AI y entidad → mide qué canal y qué consignataria generan valor real, no solo pageviews.

## [1.40.3] — 2026-06-21

### Suscripción al calendario arreglada (era el bloqueante de la recurrencia)

El "agregar a Google" fallaba y el ICS pedía "Activá Enterprise" — para un usuario anónimo era imposible suscribirse, y sin eso no hay recurrencia (la palanca de monetización #1 según los datos).

- **Los feeds ICS (`/api/calendario/*`) salen del rate-limiter**: estaban capados a 1 req/min anónimo y devolvían el mensaje de Enterprise; un feed que las apps de calendario poletean no puede tener ese límite. Son públicos, livianos y cacheados 1h.
- **Los botones ahora suscriben con `webcal://` (host www canónico)**, no descargan un `.ics` estático. `webcal://` sincroniza y se actualiza solo = recurrencia real; el https no-www pegaba contra un 307 que rompía a Google.

### Ficha de consignataria: claim más chico + gráfico de precios por categoría

- **"Reclamá tu perfil" reducido a una línea** al pie (solo ~0,1% de los visitantes son la propia firma; la barra de completitud + el panel de beneficios se movieron al flujo de `/verificar`).
- **Módulo visual de historial de precio por categoría** en `/mercado/[categoria]`: línea $/kg vivo con selector de rango (3M/6M/12M/todo), último valor + variación. Ancla el último punto al precio real observado de la categoría (antes el gráfico dibujaba valores crudos de INMAG en todas) y declara la fuente con honestidad.

## [1.40.2] — 2026-06-21

### Página de remates reorganizada (feedback: "demasiados filtros, intro larga, por ciudad un caos")

El tope de `/remates` tenía una intro larga + **4 filas de chips** (tiempo, provincia, tipo, ciudad) que duplicaban la barra de filtros interactiva de abajo.

- **Intro recortada a una línea**: N remates de N consignatarias en N provincias, actualizado a diario.
- **Eliminada la fila "Por ciudad"** (5 ciudades arbitrarias = ruido) y la **fila de filtros de tiempo** (Hoy/Mañana/Esta semana), que duplicaba las pestañas de período de la barra.
- Quedan los links de exploración por **provincia** y **tipo** (páginas SEO dedicadas); el filtrado interactivo (período, provincia, tipo, en vivo, búsqueda) vive en la barra unificada, una sola.
- Sin emojis.

## [1.40.1] — 2026-06-21

### Ajustes UX en la ficha de consignataria (iteración sobre feedback)

- **Lista server de "Próximos remates" recortada de 10 a 3** (+ "N remates más en el calendario"): el bloque de arriba dejaba de competir con el hero por la atención.
- **Cronograma: los remates anteriores se colapsan** en un desplegable "Ver N remates anteriores"; por defecto solo se ven los próximos.
- **"También en la zona" muestra logos de marca** (vía `logo-map`) cuando la firma relacionada no subió el suyo, sobre su color.

## [1.40.0] — 2026-06-21

### Rediseño de la página de consignataria (UX: "mucha info, no sé dónde mirar")

Feedback de un productor real: la ficha apilaba 22 secciones sin jerarquía. Rediseño guiado por un swarm UX + design-engineering, en dos olas.

- **Hero "above the fold" (Wave 1):** 3 tarjetas que responden las preguntas del productor en segundos — **Próximo remate** (con **cuenta regresiva en vivo** días/horas/min, badge EN VIVO, botones Catálogo / En vivo / **Canal YouTube**), **Últimos precios** ($/kg por categoría del último remate), y **Seguir / contactar** (WhatsApp/tel/email/web + suscribir + compartir). Reemplaza el header + la stats-bar de 5 métricas.
- **Cuerpo colapsado (Wave 2):** las 22 secciones se reducen a hero + reseñas + **acordeones colapsables** (Quién opera, Historial, Calendario+tipos, Resultados, Red MAG, Último video, Galería, Recursos). Las 4 vistas dispersas de remates y las 2 de precios dejan de competir por la atención.
- **Logos de marca:** las consignatarias más importantes muestran su logo (vía `logo-map`) sobre su color de marca en el hero.
- **Barra sticky mobile:** próximo remate + WhatsApp siempre a mano; absorbe el FAB flotante que tapaba el cronograma.
- **Look minimal:** jerarquía por espacio y tipografía, monocromo + color solo para estado, sin emojis ni divisores redundantes.
- **SEO intacto:** el bloque server (resumen, próximos remates, precios observados, 6 schemas) y el único `<h1>` no se tocaron; acordeones nativos `<details>` mantienen el markup crawleable; `rel=nofollow` en los CTA de claim/PRO.

### Pasada de CTR sobre las plantillas de mayor tráfico

El tráfico crece por impresiones, no por CTR (CTR ponderado bajó 2,37%→1,84% con impresiones +186%). Optimización de títulos/meta anclada en el query-mix real de Search Console, en 8 familias de páginas: `/mercado/arrendamiento`, `/mercado/inmag`, `/mercado/[categoria]` (formato pregunta), `/mercado`, `/frigorificos`, `/frigorificos/[cuit]`, `/consignatarias/[slug]` y el home. Sistema de medición commit-por-commit (`ctr-snapshot.js` + `ctr-diff.js` + registro de cambios) para verificar qué copy funcionó.

### Instrumentación de atribución de tráfico AI

El tráfico desde motores de IA (ChatGPT #1, 6,7 pág/sesión) era ciego: GA4 lo fragmenta y no lo expone por engine. Nuevo beacon propio (`/api/track/ai-referral` → tabla `ai_referrals`), tracker ampliado de 6 a 13 engines + detección por `utm_source` + persistencia por sesión.

## [1.39.0] — 2026-06-20

### Landing minimalista + mapa de cobertura interactivo

Rediseño de la home a pedido (feedback de usuarios: sobredosis de información). La landing pasó de
~18 secciones a ~8, y el filtro por provincias + la cobertura se unificaron en un solo visual.

- **Mapa de cobertura interactivo ([`CoverageMap`](src/components/landing/CoverageMap.tsx)):** Argentina
  estilizada/esquemática; las 11 provincias con remates (las que tienen página `/remates/[provincia]`)
  brillan en ámbar, dimensionadas por actividad, y al click llevan a los remates de esa provincia — es
  el nuevo filtro por provincia. El resto del país queda como contexto tenue. Reemplaza la grilla de
  texto "consignatarios por región".
- **Recorte fuerte de la landing (~18 → ~8 secciones; 1507 → 591 líneas):** se mantuvo lo de mayor valor
  (hero+mapa, valuation widget, cómo funciona, showcase de consignatarias, El Corredor lead-magnet, FAQ,
  CTA, newsletter) y se quitaron las secciones redundantes/pesadas (quick-nav, "el problema", 3 features
  duplicados, watchlist, comparación, destacadas, herramientas, wall de PRO) + todo su dead code.
- **Bundled (cierre del debug del journey):** `PriceCTA` ahora en las 6 plantillas de precio (se sumaron
  comparar/calidad/origen); y guard en el scraper — un INMAG inválido/0 ya no sobreescribe el último
  valor bueno (evita commitear "$0" en una corrida fallida).

`tsc` 0, `pnpm build` limpio.

## [1.38.0] — 2026-06-20

### Correcciones de integridad del journey (P1s del debug): activación, billing y conversión

Tercera tanda del debug del customer journey — los P1 de integridad de datos y conversión.

- **DT-e: éxito honesto.** El uploader mostraba "¡Guía guardada!" aunque el insert fallara
  (era fire-and-forget). Ahora espera el resultado y solo muestra éxito si persistió.
- **DT-e: milestone correcto.** El "primer DT-e" se calculaba con un conteo de cliente que podía
  estar en `null`/desfasado (off-by-one). Ahora se re-lee el conteo autoritativo de la DB tras el
  insert, así `activation_first_dte`/milestones no se mis-disparan.
- **Billing: cancelar respeta el período pagado.** Al cancelar, el webhook ponía `tier='free'` al
  instante y `getCurrentSession` exigía `status='active'` → se perdía PRO en el acto pese a haber
  pagado el mes. Ahora se mantiene `tier='pro'` al cancelar y el acceso se honra hasta
  `current_period_end`.
- **Outreach post-remate en hora ART.** El cron usaba `getHours()` (UTC) contra horarios ART
  (UTC-3) → salía ~3 h corrido. Ahora deriva fecha y hora en `America/Argentina/Buenos_Aires`.
- **CTA de conversión en páginas SEO.** Las páginas de precio (`/precios/[categoria]`,
  `/precios/[categoria]/[provincia]`, `/mercado/[categoria]`) eran solo-datos y rebotaban al
  visitante; nuevo `PriceCTA` ("¿Vas a vender? → Calcular neto / Ver consignatarias").
- **`/precios/comparar` des-huérfano.** Bloque de comparaciones en `/precios/[categoria]` que enlaza
  a los pares de comparación (inbound links + drill-down).
- **Guard en comparador.** `/precios/comparar/[par]` ya no crashea si el scraper renombra/borra una
  categoría (notFound en vez de excepción en build).

`tsc` 0, `pnpm build` limpio. NOTA: el webhook de Rebill (P0-2) sigue siendo el desbloqueo de
ingresos pendiente — acción de ops.

## [1.37.0] — 2026-06-20

### Fix de activación + B2B: destrabar el wedge DT-e y el reclamo de perfil (Wave B del debug del journey)

Segunda tanda del debug del customer journey: los caminos por donde un usuario nuevo se activa
y una consignataria reclama su perfil tenían dead-ends duros.

- **CTA de DT-e arreglado:** el botón "Subir mis DT-e" en `/dte` (landing SEO de activación) iba a
  `/auth` (404). Ahora va a `/login?next=/mi-cuenta/guias`.
- **Guard de auth en `/mi-cuenta/guias`:** esa ruta vivía fuera del grupo `(terminal)` y no tenía
  protección — un anónimo hacía todo el OCR y recién al guardar chocaba con un alert. Ahora se
  redirige a login antes de empezar.
- **Reclamo de perfiles huérfanos:** ~18 perfiles canónicos no tienen fila en DB; el form de reclamo
  devolvía 404 "Consignataria no encontrada" para ellos. Ahora se siembra una fila mínima desde el
  registro estático (canonical_slug + display_name; el resto tiene defaults) y el reclamo procede.
- **Links de remate en páginas de precio provincial:** usaban el `id` numérico (`/remates/1`) contra
  una ruta con `dynamicParams=false` → 404 duro. Ahora usan el slug compuesto correcto.
- **Evento de signup:** `trackSignup` emite `sign_up` (el key event de GA4) en vez de `signup`, que
  dejaba ciego el primer paso del embudo de activación.

`tsc` 0, `pnpm build` limpio. NOTA: el webhook de Rebill (P0-2) sigue siendo acción de ops — ningún
pago activa PRO hasta verificar el secret/firma en prod.

## [1.36.0] — 2026-06-19

### Fix del money-path: el comprador PRO ahora ve la confirmación (Wave A del debug del journey)

Una auditoría del customer journey encontró que el embudo de pago no podía confirmar una venta:
distintas superficies leían tablas/columnas equivocadas. Esta release arregla la mitad
"después del webhook" (cuando el pago llega, el usuario lo ve bien). La verificación de la
firma/secret de Rebill (para que el webhook llegue) es ops, aparte.

- **PRO Usuario confirmable:** `/api/subscription-status` ahora consulta primero
  `user_subscriptions` (tier=pro, activo, período vigente) — antes solo miraba la tabla de
  entidad `subscriptions` y devolvía `no_entity` para un productor, así que la conversión
  nunca se confirmaba.
- **Estado "Activando tu PRO…":** nuevo componente que pollea la confirmación en `/cuenta`
  cuando el webhook se demora respecto del redirect, y refresca al confirmar. El cartel
  "Ya sos PRO / pago confirmado" ahora solo aparece cuando el tier es realmente PRO (antes
  aparecía optimista). Saca el momento "pagué pero dice FREE".
- **Columna muerta `consignatarias.subscription_tier`:** se eliminó de todas las queries
  (no existía → erroreaba y nulificaba la card de consignataria en `/cuenta` y el estado de
  `/planes`). El PRO de entidad ahora se deriva de la tabla `subscriptions` (server-side).
- **Reclamo de perfil honesto:** el éxito ya no promete "acceso en 2 minutos" (la aprobación
  es manual) — dice que revisamos a mano y avisamos por email; se quitó el número vanidad
  "47 consignatarias"; la notificación al admin ahora se espera y loguea fallas (la revisión
  manual no sirve si nadie se entera del reclamo).

`tsc` 0, `pnpm build` limpio.

## [1.35.0] — 2026-06-15

### "Owneá el INMAG": entidad + citabilidad sobre el término de mayor impresión

El término "inmag" es la consulta de mayor impresión del sitio (1.230 imp/28d) y rankea ~pos 7.
Esta release refuerza a consignatarias.com.ar como la ENTIDAD del INMAG, para ganar el snippet/
respuesta de IA aún sin estar #1 orgánico, y hace el valor diario citable con un click.

- **Entidad INMAG (`/mercado/inmag`):** el `Dataset` schema suma `@id` estable, `alternateName: "INMAG"`,
  nombre completo "Índice Novillo del Mercado Agroganadero" y una segunda `distribution` pública al
  snapshot `/precios.json` (CC-BY). Complementa el `DefinedTerm` "¿qué es el INMAG?" ya existente.
- **GEO/citabilidad:** `SpeakableSchema` + el lede de definición marcado `.speakable-content` (unidad
  citable por voz/IA) + `CitaBlock` (el valor del día se copia como cita con atribución).
- **Anclas internas:** refuerzo del ancla "INMAG" en links internos (p. ej. "Ver evolución del INMAG").

`tsc` 0, `pnpm build` limpio.

## [1.34.0] — 2026-06-15

### Nuevas familias de páginas programáticas: comparador, segmentos de calidad, origen + badge embebible

Cuarta tanda de la familia "answer-block": cuatro superficies de URL nuevas que convierten datos que ya
teníamos en páginas long-tail extractables, más un badge embebible para backlinks. Todo con dato honesto
(observado o aritmética sobre INMAG; nunca inventado).

- **`/precios/comparar/[par]` — comparador de categorías:** 15 páginas pareadas ("novillo vs vaquillona hoy")
  con veredicto extractable (spread aritmético sobre INMAG), tabla y FAQ. 308 de orden no-canónico vía middleware.
- **`/precios/[categoria]/calidad/[segmento]` — segmentos de calidad observados:** una página por subcategoría
  real del MAG (min/máx/promedio + cabezas, 100% observado). Segmentos de muestra reducida quedan noindex y fuera
  del sitemap.
- **`/mercado/origen/[provincia]` — procedencia de la hacienda:** de qué provincia/localidad provino la hacienda
  operada en el Mercado Agroganadero (agregado, sin remitente por privacidad), con `Dataset` schema.
- **Badge INMAG embebible (`/api/badge/[slug]`) + sección en `/indices`:** SVG en vivo con valor y fecha
  horneados, `X-Frame-Options ALLOWALL`; el snippet de embed enlaza de vuelta (backlink dofollow). Uso CC-BY.
- **Primitiva nueva:** [`quality-segments`](src/lib/data/quality-segments.ts) (slugs determinísticos compartidos
  por la ruta y el sitemap).
- **`sitemap.ts`:** suma los 15 comparadores + segmentos de calidad indexables + 6 páginas de origen.

`tsc` 0, `pnpm build` limpio.

## [1.33.0] — 2026-06-15

### Familia GEO/AEO "answer-block": respuestas extractables, feed machine-readable y superficie de precios observados

Tren de mejoras de citabilidad/AEO en el espíritu del `AnswerBlock` (1.32): primitivas reutilizables que
convierten datos reales en unidades extractables por motores de respuesta (AI Overviews, snippets, agentes),
con dato honesto siempre (observado o estimado etiquetado). Sin libs nuevas; build verificado.

- **Primitivas nuevas:** [`DataStamp`](src/components/seo/DataStamp.tsx) (`<time>` machine-readable de frescura,
  `.speakable-content`), [`CitaBlock`](src/components/seo/CitaBlock.tsx) (`<cite>` + "Copiar cita"),
  [`MethodologyMicroBlock`](src/components/seo/MethodologyMicroBlock.tsx) (`<details>` de procedencia crawleable),
  [`PriceWhatsAppShare`](src/components/share/PriceWhatsAppShare.tsx) (card de precio honesta para WhatsApp),
  [`PriceRangeTable`](src/components/market/PriceRangeTable.tsx) (subcategorías observadas del MAG).
- **`/precios/[categoria]` y `/precios/[categoria]/[provincia]` (~84 páginas):** segundo AnswerBlock + FAQ con el
  **promedio observado por subcategoría** (min/máx/prom/cabezas reales, fechado); DataStamp; CitaBlock; share de
  precio. La metodología del diferencial regional (Diez 2020 / Iriarte 2008) se colapsó en un `<details>` crawleable.
- **`/mercado/[categoria]`:** tabla de subcategorías observadas (`PriceRangeTable`) + schema ItemList/AggregateOffer.
- **`/precios.json`:** nuevo snapshot diario machine-readable (CC-BY), superficie de citación para agentes; linkeado
  desde `llms.txt` + `<link rel=alternate type=application/json>`. Aislado del feed Enterprise (sin serie histórica
  ni 16 subcategorías).
- **`/llms.txt`:** header `Last-Data-Date` + delta INMAG arriba de todo, para crawlers/LLMs.
- **`/glosario`:** los anchors de `DefinedTerm` y los selectores Speakable ahora resuelven a nodos reales del DOM.
- **Remates con YouTube:** schema `VideoObject` (con `BroadcastEvent` cuando es en vivo, gated a no-pasado).
- **`sitemap.ts`:** `lastModified` honesto por familia de URL (precio/remate/build/por-fila) en vez del "cambió hoy"
  uniforme; fechas futuras clampeadas a hoy (Google ignora lastmod futuro).

`tsc` 0, `pnpm build` limpio.

## [1.32.0] — 2026-06-15

### CTR + performance + accesibilidad + instrumentación de funnel + GEO answer-blocks

Tren nacido de la auditoría de tráfico (GSC: posiciones sanas 4-8, el cuello es **CTR, no ranking**)
y de un audit de performance/accesibilidad móvil (Lighthouse). Mejoras quirúrgicas, sin libs nuevas.

- **CTR sprint (títulos en páginas con muchas impresiones y bajo CTR):** el template de provincia de
  frigoríficos pasó a < ~60 chars para que Google no trunque el "(2026)" en la SERP; `/mercado/arrendamiento`
  lidera con "**Precio** Novillo Arrendamiento Hoy" para matchear la query real (antes "Índice").
- **Performance móvil:** el logo se sirve a 32px (`icon-32.png`, 1,4 KB) en vez del PNG 512px/106 KB
  (~105 KB menos por página); **gtag.js diferido a `lazyOnload`** (fuera del critical path, ~157 KB) con el
  stub inline temprano para que los eventos sigan encolando — **conversiones intactas** (verificado); `preconnect`
  a GTM/GA.
- **Accesibilidad:** labels asociados en los inputs de la calculadora (`ValuationWidget`); fix de
  `aria-hidden` con descendientes focuseables en `MarketTape` (la cinta duplicada va con `tabIndex=-1`);
  contraste subido (zinc-500 → zinc-400).
- **Instrumentación de analytics:** se cablearon superficies de funnel que no disparaban ningún evento —
  `ValuationWidget` (cálculo + lead), `/calculadora` (cálculo + lead + share), componentes de WhatsApp share,
  y los botones de referral/copiar/widget del dashboard.
- **Internal linking:** `getRelatedConsignatarias` ya no devuelve vacío para perfiles sin provincia y arma
  los relacionados desde el roster estático completo (rotado por hash del slug) → los perfiles huérfanos
  reciben links entrantes y entran al grafo de crawl.
- **GEO answer-blocks:** nuevo componente reutilizable [`AnswerBlock`](src/components/seo/AnswerBlock.tsx)
  con `SpeakableSchema` en `/precios/[categoria]` y `/precios/[categoria]/[provincia]` (~84 páginas): una
  respuesta concisa y extractable bajo el H1 para AI Overviews / featured snippets / answer engines.
- **OG dinámico de precio:** nueva `opengraph-image` en `/mercado/inmag` — el INMAG vivo horneado en cada
  preview de WhatsApp/social/prensa (se refresca con el commit diario de datos).

`tsc` 0, `pnpm build` limpio.

## [1.31.0] — 2026-06-13

### Precios de remate observados (fuente nombrada) + recuperación de answer-eligibility en /precios

Dos frentes nacidos de la auditoría de tráfico: una capa de datos nueva (precios
**observados**, no estimados) y la recuperación de las queries conversacionales que
`/precios` había perdido tras el honesty fix de 1.30.9.

- **Capa de precios observados por consignataria** — nueva fuente `src/lib/data/remate-promedios.json`
  (esquema genérico: fuente → remates[] → categorías min/max + plaza/provincia/fecha/cabezas) y
  componente server-rendered [`ObservedPricesSection`](src/components/consignataria/ObservedPricesSection.tsx)
  en el perfil de la consignataria. **No es un índice propio:** cada entrada es el rango $/kg vivo
  declarado por la firma para ese remate, con **fuente nombrada y atribuida**; el punto medio se muestra
  como referencia del rango (no como promedio ponderado). Primer dato real: **Etchevehere Rural SRL**,
  Feria María Dolores (General Ramírez, Entre Ríos), remate 09/06/2026 — 12 categorías, 483 cabezas.
  Citabilidad: `DatasetSchema` (creator = la firma) + `FAQPageSchema` con las preguntas que matchean
  queries reales ("¿A cuánto se vendió el ternero en General Ramírez?"). Cada planilla que entra del
  outreach se agrega como un objeto y aparece sola en el perfil de esa firma.
- **`/precios/[categoria]` — recuperación de answer-eligibility** — el FAQ usaba un template genérico
  que no matcheaba las frases reales de Search Console y tenía un **bug de género** (para `vacas`
  renderizaba "¿Cuánto sale *un vaca vivo*?"). Se agregaron las **frases exactas** que la gente busca,
  con respuesta **número-primero y honesta** (lidera el INMAG), y se corrigió el género por categoría
  (`articulo`/`vivoAdj`): "¿Cuánto sale una vaca viva en Argentina 2026?", "¿Cuánto cuesta una vaca
  adulta?", "¿Cuánto está el kilo de novillo en pie?", etc.
- **`/precios/hacienda-en-pie`** — sumada la frase exacta "¿Cuánto está el kilo de novillo en pie?"
  (era query perdida; la página decía "vivo", no "en pie").
- **Diseño honesto sostenido:** ninguna afirmación sin fuente (valor #1). El observado lleva fuente y
  fecha; el geo×categoría conserva su estimado etiquetado de 1.30.9–1.30.10 intacto (la arquitectura
  queda: query nacional → página nacional, query provincial → geo page honesto). El rewrite "observado
  lidera, estimado fallback" en `/precios/[cat]/[prov]` queda pendiente para cuando haya cobertura.

`tsc` 0, render verificado en dev (sección + Dataset/FAQ schema presentes en el HTML servido).

## [1.30.16] — 2026-06-09

### Rediseño de la landing — "cinta viva en broadsheet"

La home dejó el reflejo de categoría (fondo oscuro + grilla + tira de 5 cards iguales + botones blancos) por una identidad propia: **terminal de mercado vivo con rigor editorial**, donde el movimiento ES la data real, no fades decorativos.

- **`MarketTape`** — cinta de mercado en vivo (INMAG, categorías, USD blue, remates, en vivo, plantas) como latido de la página. Transform CSS (GPU), pausa en hover.
- **`LiveHero`** — hero "apertura de mercado": dateline con pulso, titular broadsheet, **readout del INMAG que cuenta al cargar** (reemplaza la grilla de cards), fila mono compacta del resto del mercado, CTAs jerarquizados.
- **`ScrollReveal`** — reveal-on-scroll en todas las `<section>` sin tocar su markup (IntersectionObserver, una sola vez). **SSR-safe** (sin JS, todo visible), saltea el hero y lo above-the-fold (sin flash).
- **`Reveal` / `CountUp`** — primitivas reutilizables (fade-up in-view, conteo in-view) para el resto del sistema.
- Movimiento **liviano**: sin libs nuevas (RAF propio + CSS), **respeta `prefers-reduced-motion`**, no anima layout. SSR/SEO intactos (componentes cliente render server-side; `<h1>` y data en el HTML). `pnpm build` limpio, `tsc` 0.

## [1.30.15] — 2026-06-09

### UX integral — showcase PRO, filtros de remates, calendario multi-localidad, bienvenida

Cuatro frentes bajo un brief de diseño común (terminal oscuro, accent sky = PRO, una acción primaria por vista, datos reales):

- **Showcase PRO** — los 5 tools PRO dejan de estar en cards tibias: sección de highlights en la home + nueva página **`/pro`** (tour con gancho real de cada tool + CTA), reutilizando `<ProReveal>`/`<HeroNumber>`. Componentes en `src/components/showcase/`.
- **Reorg de /remates** — barra de filtros **unificada** (período + En Vivo + buscar + Provincia + Tipo + FILTROS PRO) con **chips de filtros aplicados** removibles, en `src/components/remates/RematesFilterBar.tsx`. **Las rutas SEO siguen intactas** (filtra client-side el dataset ya cargado, no navega) — `/remates/[slug]`, `/ciudad`, `/tipo`, `/mes`, hoy/semana/en-vivo, etc.
- **Calendario multi-localidad** — `MultiSelectList` con **checkboxes por localidad agrupados por provincia + "seleccionar todas / toda la provincia"** (estado indeterminado), barra de selección con contador, y export `.ics` sobre **todas** las localidades tildadas. Antes: una sola.
- **Bienvenida ultra-PRO** — saludo/estado premium en el dashboard con datos reales de sesión, módulo de bienvenida al activar PRO ("esto desbloqueaste" + próximos pasos), y `WelcomeChecklist`/`ProfileProgressTracker` pulidos para guiar.

`/pro` agregada al sitemap. Sin datos inventados (regla #1). `pnpm build` limpio, `tsc` 0. Reporte: [`docs/REPORTE-ux-suite-2026-06-09.md`](docs/REPORTE-ux-suite-2026-06-09.md).

## [1.30.14] — 2026-06-09

### Fuentes de remate NEA/Corrientes — el scraper deja de estar sesgado al Pampa/Litoral

Diagnóstico: el scraper corría bien pero **todas sus fuentes eran consignatarias de BA/Santa Fe/Entre Ríos** → Corrientes tenía solo 4 remates a futuro (vs BA 151). Se sumó un **módulo aislado** [`scripts/scrapers/nea.mjs`](scripts/scrapers/nea.mjs) (export `scrapeNEA()`), wireado al runner con 1 import + 1 call + dedup consistente; cada fuente con `try/catch → []` para que una caída nunca rompa el pipeline.

Fuentes nuevas (self-test: **84 remates NEA, 13 de Corrientes** vs 4 previos):
- **Reggi & Cía** (Corrientes — Santo Tomé, Paso de los Libres, Curuzú, Bella Vista) · HTML server-rendered.
- **Aguerre SRL** (Mercedes, Corrientes) · Tribe Events REST API (carga tarde; endpoint OK).
- **HRE** (Entre Ríos) · Django REST.
- **Rosgan / RosganNet** (pantalla NEA) · JSON — fuente neutral atribuida (no se republica su índice).
- **ClicRural cartelera** (multi-provincia NEA) · HTML.
- Arzuaga: descartada por ahora (Wix JS-rendered, requiere headless).

Gap "en vivo": sólo 1 stream capturado — las fuentes no exponen YouTube por-evento de forma confiable; queda como problema aparte. La data de `remates.json` se puebla en la próxima corrida del cron `scrape-auctions.yml` (o `gh workflow run`). `node --check` 0, self-test verde, sin mutar data en este commit. Reporte: [`docs/REPORTE-fuentes-nea-2026-06-09.md`](docs/REPORTE-fuentes-nea-2026-06-09.md).

## [1.30.13] — 2026-06-09

### Suite PRO Usuario — gating unificado + vistoso + útil

Trabajo integral sobre los 5 productos PRO Usuario bajo un estándar único
([`docs/PRO-PRODUCT-STANDARD.md`](docs/PRO-PRODUCT-STANDARD.md)): **gancho gratis de
data pública → la decisión (premium) detrás de un soft-gate**, nunca muro duro ni
redirect. Componentes compartidos nuevos en `src/components/pro/`:

- **`<ProReveal>`** — gate reusable: muestra el contenido PRO verbatim al suscriptor;
  al free/anónimo lo muestra borroso + inerte con overlay (beneficio + CTA
  "Desbloquear con PRO — ARS $7.900/mes"). Honra la regla #1: el blur es render real
  tapado o skeleton no-real, jamás cifras fabricadas. Analytics `pro_prompt` variante `reveal`.
- **`<HeroNumber>`** / **`<StatPill>`** — número-hero pre-formateado + barra/percentil con color semántico (verde ≥70 / ámbar ≥40 / rojo).

Por producto:
- **¿Vendo ahora?** — gating migrado a `<ProReveal>`; bloque-**veredicto** ("Vender hoy / Aguantar / Zona neutra") sobre los números; percentiles en **USD real** (de v1.30.12); **fix honesto del proxy de categoría**: `precision: preciso|indicativo` — para novillo es directo, para el resto banner ámbar aclara que el percentil es **direccional** (no hay serie propia por categoría; no se fabricó ninguna).
- **Comparador** — candados 🔒 unificados a `<ProReveal>`; ranking que ayuda a decidir "a quién venderle" + pagador más rápido; tabla más vistosa.
- **Neto en mano** — desglose bruto→neto vistoso; comisión/gastos/flete **editables** (defaults honestos 3%/2%/0, no inventados).
- **Spread** — **ahora gateado** (estaba abierto): gancho gratis + detalle premium en `<ProReveal>`.
- **Histórico / Estacionalidad** — CSV y detalle de la década gateados consistente; estacionalidad como decisión (heatmap mes×año).

Reporte: [`docs/REPORTE-suite-pro-2026-06-09.md`](docs/REPORTE-suite-pro-2026-06-09.md).
`pnpm build` limpio, `tsc` 0.

## [1.30.12] — 2026-06-08

### Geo CTR sprint — titles/meta + FAQ schema en páginas-provincia

Diagnóstico GSC (28d): orgánico +93% clicks / +91% impresiones, pero **CTR clavado en 2,3% con pos media 6,4** → el cuello de botella es el CTR, no el ranking. Las páginas-provincia de frigoríficos concentran volumen con CTR pobre (buenos-aires 2.397 impr @1,1%); las de remates convierten 7-10% pero con pocas impresiones. Se aplicó la fórmula probada (geo + número real + actualidad + intención al frente) donde estaba el volumen desperdiciado, todo con datos reales en scope (sin inventar):

- **`/frigorificos/[provincia]`** — title `Frigoríficos en X: N Plantas Habilitadas SENASA/MAGYP (2026)`, description con intención al frente, H1 con conteo, + `FAQPageSchema` (conteo, ciclo I/II/III vía STAGE_LABELS, dónde faenar).
- **`/remates/[provincia]`** — title con `N en calendario · Novillo $X/kg (INMAG)` (precio vivo de market-prices.json + fecha), description con remates+consignatarias+precio, + `FAQPageSchema`.
- **`/consignatarias/[provincia]`** — title `Consignatarias en X: N Activas con Remates 2026`, + `FAQPageSchema`.
- **`/consignatarias/[slug]`** — fallback de title con geo (`… Consignataria de Hacienda en {Provincia}`) solo en la rama sin customSEO (perfiles curados intactos).
- **`ProvinceCluster`** — link geo de precio (`/precios/novillos/{prov}`) solo en las 13 provincias donde `/precios` es estático (guard anti-404); cierra el loop precio↔remate↔frigorífico↔consignataria.

Reporte completo + metas de KPI: [`docs/REPORTE-geo-organic-sprint-2026-06-08.md`](docs/REPORTE-geo-organic-sprint-2026-06-08.md). Roadmap geo (backlog): expandir `/precios` 13→22 provincias (requiere verificar existencias-bovinas + km), hubs geo. `pnpm build` limpio (2.717 páginas), `tsc` 0.

## [1.30.11] — 2026-06-08

### El Corredor: landing al día con la edición de Mayo + copy sin jerga

- **Landing + `/el-corredor` apuntan a la edición Mayo 2026 (05/26)**: CTA ("Recibir Edición 05/26"),
  cover y OG (`cover-mayo-2026.png` / `og-mayo-2026.png`), etiqueta "Última edición · Mayo 2026" y
  fecha de próxima edición ("en julio" / "cierre de junio · primer día hábil de julio"). Estaban
  hardcodeadas en Abril (04/26) aunque la edición de mayo ya estaba publicada (`manifest.json`).
- **KPI interanual actualizado a `+24,4% USD interanual real`** (cifra de la edición de mayo, tomada
  del PDF `mayo-2026.pdf`, p.1 resumen ejecutivo) — antes `+24,9%` (abril). Sin inventar el dato.
- **Se eliminó la jerga "buckets del MAG" → "categorías de hacienda del MAG"** en landing,
  `/el-corredor` y el card `ElCorredorCTA` (nadie fuera de la mesa entiende "bucket").
- `package.json` realineado (estaba en 1.30.7 por drift; el tag real era 1.30.10).

Typecheck OK (`npx tsc --noEmit` → 0).

## [1.30.10] — 2026-06-05

### Estimated regional basis on geo×category price pages

Builds on 1.30.9: `/precios/[categoria]/[provincia]` now shows a **"Diferencial regional estimado"** —
an estimated in-origin price per province, clearly labeled as an estimate (not observed). The producer
in Formosa now sees ~$3.840/kg for the ternero (−14,4%) instead of the misleading national $4.488.

- Model: linear discount by road-distance to Cañuelas, calibrated to **Diez 2020** (Liniers +8,63% over
  Sudoeste Bonaerense @ 660 km) and **Iriarte 2008** (*precio interior = Liniers − flete − costos*).
  `BASIS_DISCOUNT_PER_KM ≈ 0,012 pts%/km`, defensive cap 25%. Per-province `km` added to the PROVINCES map.
- UI: estimate line under the H1, a dedicated amber panel (referencia nacional · estimado en origen ·
  diferencial % · km) with the **method + sources visible** and an honest "estimación, no precio
  observado" caveat, linking the local remates as where the real price forms.
- A 4th FAQ ("¿Cuánto se paga el {cat} en origen en {prov}?") carries the labeled estimate into the
  FAQ schema, so the AI-cited answer is both useful and honest.

Honors brand values #1 (no claim without source) + #5 (declare the method). `pnpm build` clean.

## [1.30.9] — 2026-06-05

### Honesty fix: geo×category pages no longer claim the price is provincial-flat

`/precios/[categoria]/[provincia]` stated *"el precio del ternero no se fija por provincia… lo que
cambia es la plaza"* and presented the national INMAG number as the province's price. That contradicts
our own bibliography: **Iriarte 2008 (p.103-104)** — *Precio interior = Precio Liniers − flete − costos
de comercialización* — and **Diez 2020** (+8,63% Liniers vs Sudoeste Bonaerense @ 660 km). Confirmed in
data: Formosa's MAG-entry share ≈ 0 — far cría provinces don't sell at Cañuelas; their price forms at the
**remates en origen** and trades below the national reference (freight + distance to consumption/export hubs).

Minimal copy patch (no fabricated local number): the misleading sentence + the FAQ #1 answer (the one the
AI Overview cites) now say the INMAG is the **national reference**, that the price realized in the province
**differs** (freight, costs, distance — typically below in far provinces), and that the **local price forms
at the remates en origen**. Makes the AI-cited answer accurate. `pnpm build` clean.

## [1.30.8] — 2026-06-05

### Pillar 2 pivot: no data license — institutional access to the *service*

Decision (owner): we will **not license/sell data at all**. The institutional offering is reframed one
notch down — the buyer **pays for access + service + tooling, not for a license of the datum**. Grounded
in a legal review (Ley 11.723 art. 1, reformed by Ley 25.036, protects *compilations*; reproducing/
redistributing a third party's compiled series can infringe copyright — even criminally, art. 72 — and
the unfair-competition regime, Decreto 274/2019; CSJN *Directv* 2022). The MAG publishes no terms we
could find, so we default to the conservative position.

- `/enterprise`: section **"Licencia de datos institucional" → "Acceso institucional"** (`id`
  `licencia-datos` → `acceso-institucional`). All "licencia/licenciar" copy removed. New framing: *"El
  INMAG es público (lo publica el MAG) — no lo vendemos ni lo redistribuimos. Pagás el acceso, el
  mantenimiento y las herramientas. Pagás por el servicio, no por una licencia del dato."* "Qué
  licenciás" → "Qué incluye el acceso"; rights line "uso interno y valuación" → "soporte + SLA +
  actualización mantenida"; CTA "Solicitar licencia de datos" → "Solicitar acceso institucional".
- Discovery updated everywhere: footer (`layout.tsx`), `/metodologia` chip, `/mercado/inmag` line,
  `/indices` citation note — all now say **"acceso institucional al servicio"** and point to the new anchor.
- `/terminos` unchanged (it already *restricts the API user* from reselling/redistributing — that protects us).
- Legal memo saved to research (`~/Downloads/cnsg-vision/DATA-LICENSING-LEGAL-MEMO.md`): facts/prices are
  free to publish with attribution; our value-add/service is defensible; redistributing MAG's raw series
  needs a MAG agreement + lawyer review.
- ROADMAP: Pillar 2 renamed "Data-Licensing" → "Institutional Access" throughout.

No data sold or licensed anywhere on the site. `pnpm build` clean.

## [1.30.7] — 2026-06-05

### Legal de-risk: data-licensing copy reframed to value-add + service (drop "redistribución")

The institutional data-licensing offering (1.30.0) over-claimed: it framed the deal as licensing "la
serie de referencia" / "serie propietaria" with a **"redistribución (según contrato)"** right — but we
do NOT own MAG's INMAG (we scrape/mirror it) and have no confirmed authorization to resell/redistribute
it. Reframed to what is actually defensible:
- We license **our value-add + the access service** — our archived (2015→), normalized, USD-overlaid
  series, our derived indices (our calculations), structured lote-level, and the bulk-access service —
  explicitly stating the INMAG is a **public** index published by the MAG (the raw third-party datum is
  not ours to sell).
- **Removed "redistribución"** from the offering, the rights line ("uso interno y valuación"), and the
  contact mailto. Pricing "según alcance de uso" (was "...y redistribución").
- Methodology ref bumped to v1.3.

Lowers legal exposure immediately. Still pending (owner/legal): confirm MAG's terms of use + whether a
data agreement is warranted before any redistribution claim. pnpm build clean.

## [1.30.6] — 2026-06-04

### AI-referral detection — first-class `ai_referral` GA4 event

Verified via the GA4 API that AI traffic IS arriving (ChatGPT ~166 sessions/30d, the #1 AI referrer;
Copilot/Gemini/Claude trailing) but was **neither unified nor queryable**: chatgpt.com splits across
Referral/Unassigned, no custom AI event existed, and GA4 custom channel groups aren't exposed by the
Data API. Added an `AiReferralTracker` in `AnalyticsProvider` that fires a first-class `ai_referral`
event (with `ai_engine` + `landing_page`) when `document.referrer` matches an AI engine
(chatgpt/perplexity/copilot/gemini/claude/you.com), once per session. Makes "traffic from AI"
measurable + attributable — the thesis metric (are we the source AI cites?).

Note: the `ai_referral` event count is queryable immediately; to break it down by `ai_engine` in GA4,
register `ai_engine` as a custom dimension. Referrer-stripping engines land as Direct (undetectable
client-side) — an inherent limit. pnpm build clean.

## [1.30.5] — 2026-06-04

### Fix: /metodologia described an abandoned weighted index (it's observed prices per category)

The methodology page (the data-licensing credibility gate) still described a **synthetic composite
with category weightings** (Novillo 35% / Ternero 25% / …) and an "Índice de Precios Consignatarias
(IPC)". That model was abandoned: we have a **direct source per category**, so each price is observed,
not a ratio. The page contradicted the site's own stance ("precios observados, no ratios sintéticos").
- Removed the ponderaciones table + the synthetic-composite framing. Section 2 now states: **observed
  price per category** (fuente MAG), **INMAG is published by the MAG itself** (we replicate/archive/USD-
  overlay it — we don't recompute or re-weight it), and **VWAP is intra-category** (between a day's
  operations, when volume exists — not between categories).
- Reframed the title/intro/metadata/TechArticle schema off the synthetic "IPC" onto "precios e índices
  observados". Version 1.2 → 1.3.

`pnpm build` clean.

## [1.30.4] — 2026-06-04

### Docs: ROADMAP rewritten around the positioning thesis (3 pillars × 3 horizons)

The ROADMAP was stale (header at v1.29.0, structured around the obsolete v1.13→v1.20 revenue-milestone
plan). Rewrote it to current state: header at v1.30.3, a "Where we are now" snapshot of the
v1.29→v1.30 train (conversion unblocked, Pillar 2 launched, citability hardened, reliability fixes),
the thesis framing (Pillar 1 Index family / Pillar 2 Data-licensing / Pillar 3 Auction flywheel with
done-vs-next per pillar), a prioritized post-v1.30 next list (test payment E, sales enablement,
conversion measurement, indicators, API), a Pillar-mapped backlog (carrying the still-relevant v1.16/
1.17/1.18/1.19 items), and the historical journey/pivot preserved as record. CHANGELOG confirmed
complete (1.28.0→1.30.4, no gaps).

## [1.30.3] — 2026-06-04

### HOTFIX: production build broken since 1.29.14 — nothing was deploying

`next build` failed on an ESLint `react/no-unescaped-entities` error: a literal `"restos"` in the
`/metodologia` honesty section (added in 1.29.14). Because the build failed, **every push since
1.29.14 never deployed** — the institutional data-licensing section, the generated llms.txt, the
methodology audit, the discovery links, and the email-first B2C + Enterprise checkout (incl. the
"Cargando…" stall fix) were all stuck behind a red build. That is why the Enterprise button still
showed loading: production was running 1.29.13 code.

Fix: `"restos"` → `«restos»`. `pnpm build` now exits 0; the accumulated 1.29.14→1.30.2 work deploys.

Process note: dev (`next dev`) does not run the production ESLint gate, so the error didn't surface in
dev verification. Run `pnpm build` before pushing JSX changes.

## [1.30.2] — 2026-06-04

### Hotfix: Enterprise checkout stalled on "Cargando…" + login wall (couldn't pay)

Reported: "/enterprise se stallea cargando y nunca te deja pagar." Two failures:
- **The stall:** `EnterpriseTierCTA` gated the whole button behind a disabled "Cargando…" until an
  async auth-check (`/api/me` + `/api/account`) resolved. A slow network, a **stale JS bundle** (after
  the day's many deploys), or a failed hydration left it frozen there forever — same class as the
  INMAG-$0 bug (critical UX depending entirely on client JS). Fixed: the button now renders an
  **actionable CTA from first paint** (treats unknown auth as 'none'); the auth-check only *enhances*
  it into current-plan / upgrade / downgrade states once it resolves. Verified actionable at 300ms.
- **The login wall:** even past the spinner, an anonymous Starter buyer was sent to `/login` — they
  couldn't pay (same bottleneck the B2C fix removed). Added **email-first Enterprise Starter checkout**:
  new `POST /api/enterprise/checkout-public` (creates/recovers the user server-side first, then the
  Rebill link), and the anon Starter CTA now collects an email inline instead of bouncing to login.

Verified on dev: no "Cargando…" at first paint, 1 email field, "Contratar Starter · USD 99/mes →",
0 pageerrors. Typecheck clean. (Higher tiers stay sales-led via mailto.)

## [1.30.1] — 2026-06-04

### Discovery for the institutional data-licensing offering

The data-license offering (1.30.0) lived only on /enterprise where institutions wouldn't find it.
Added a deep-linkable anchor (`/enterprise#licencia-datos`) and entry points from the high-intent
institutional surfaces:
- **`/metodologia`** — "Licencia institucional" in the access block (methodology readers are evaluating the data).
- **`/mercado/inmag`** — a line under source attribution targeting banks/frigoríficos/exchanges/fintech (the reference-series page).
- **Footer (site-wide)** — "Licencia de datos" in the explore row, present on every terminal page.

Verified all four surfaces serve the link/anchor. Typecheck clean.

## [1.30.0] — 2026-06-04

### Pillar 2 — Institutional data-licensing offering (the revenue engine)

Per POSITIONING-THESIS Pillar 2: the moat/revenue is **licensing the series**, not per-request API.
`/enterprise` only sold per-request dev tiers (Starter/Growth/Scale). Added a distinct **"Licencia de
datos institucional"** section — the higher-ACV, sales-led offering (CEPEA/Bloomberg model):
- **What you license:** full INMAG series (2015→, 11 yrs) + USD overlay, lote-level transactional data,
  the proprietary index family, bulk/scheduled delivery, internal-use/valuation/redistribution rights.
- **For whom:** banks (cattle-collateral valuation), export frigoríficos (pricing/hedging),
  exchanges/MATBA-ROFEX (settlement reference), fintech/agtech, research/press.
- **Gated by credibility:** links the now-published methodology (v1.2) + honest coverage declaration —
  exactly the gate the thesis requires before institutional sales (resolves El Oráculo #14).
- Bespoke annual pricing via a structured "Solicitar licencia de datos" contact. Emerald accent to
  differentiate from the sky-accented per-request tiers.

This is the surface where institutional demand lands — the first concrete build of the revenue engine
that both the positioning thesis and the conversion swarm flag as the real money (vs. squeezing B2C).

Typecheck clean; /enterprise serves 200 with the section.

## [1.29.14] — 2026-06-04

### Citability hardening (thesis Pillar 1): generated llms.txt + methodology audit

**1) `/llms.txt` is now generated from live data** (route handler, replaces the static `public/llms.txt`
that silently drifted — it said "74 consignatarias" while canonical was 104). It now interpolates the
real counts (`getAllProfiles().length`, frigoríficos), the **current INMAG reading**, the **current El
Corredor edition**, and a freshness stamp — and fixes the coverage narrative to be thesis-consistent
(was three contradictory figures "88% formal / 71% off-screen / dark 78%"; now: INMAG observes the
formal MAG channel ~12% of the national herd, ~71% trades off-screen). The number ChatGPT/Perplexity
(#1 referrer) reads to cite the site can no longer go stale.

**2) `/metodologia` audited** (the credibility gate for institutional data-licensing — Pillar 2):
- Fixed fabricated/stale figures: "5 provincias" → 12, "86+ consignatarias" → 104, "365 días" → the
  real **2015→ (11-year) archive** (that depth IS the moat), "5 categorías" → 6.
- **Removed the fabricated per-province coverage table** (Corrientes 25 / Santa Fe 18 / … — invented,
  contradicted reality) on a page whose whole pitch is "transparencia total".
- **Added the honesty-as-moat section**: what the INMAG *does and does not* observe (~12% national
  herd; FCV-UBA ~71% dark pool). This is the credibility differentiator for licensing the series.
- Version bumped 1.1 → 1.2.

Typecheck clean. Verified both routes serve 200 with the corrected, live content.

## [1.29.13] — 2026-06-04

### Citability (positioning thesis, Pillar 1) — fresh + correct reference signals

Acting on POSITIONING-THESIS Horizon 1 ("become the citable reference"). Most of the GEO foundation
was already shipped; closed two freshness/accuracy gaps that directly affect how AI engines (ChatGPT
is the #1 referrer) and Google cite the site:
- **`llms.txt` said "74 consignatarias"** (×2) — the number LLMs read to cite us — while the canonical
  count is 104. Updated to 104 (matches the unified count from 1.29.7).
- **INMAG `Dataset` schema gained freshness + structured value**: `dateModified` (latest data date),
  `variableMeasured` (current INMAG value + unit), `measurementTechnique` (→ /metodologia),
  `distribution` (→ /api/market/history), and `publisher` (consignatarias as the reference layer).
  A daily reference price must signal it's *today's* and expose the value structurally so AI/Google
  cite it as a live source — the core of "el precio de referencia del ganado argentino".

Typecheck clean. Note: llms.txt is static and will drift again — a generated llms.txt is the durable fix.

## [1.29.12] — 2026-06-04

### Conversion #1 — email-first checkout (remove the login wall from the payment path)

The confirmed root cause of $0-ever: paying required creating an account (magic-link), a wall only ~10
people crossed in 3 months — so the money was physically unreachable for cold organic traffic.
- **New `POST /api/subscribe/checkout-public`** — takes an email, creates OR recovers the auth user
  **server-side first** (the Rebill webhook activates PRO by `userId`, so the link must be bound to a
  real user — never charge without one), then returns the Rebill checkout URL. Rate-limited. Fail-safe
  ordering: if user creation fails, no link is created and no card is charged.
- **`/upgrade` no longer redirects anonymous users to `/login`** — it renders an email-first form.
  `UpgradeButton` gains a `loggedIn` prop: logged-in → `/api/subscribe/checkout` (current session);
  anonymous → email input → the public endpoint.
- Post-payment access uses the existing magic-link login (same email → same user → PRO already active
  by userId), so no webhook change was needed.

Verified: `/upgrade` anonymous returns 200 with the email form (was a 307 to /login). Typecheck clean.

**⚠️ Requires a real test payment to confirm end-to-end** (the only valid verification — see plan item E):
confirm Rebill env (`REBILL_SECRET_KEY`, `REBILL_USER_PRO_AMOUNT`) + webhook signing secret in Vercel,
then pay ARS 7.900 with a real card from a logged-out browser and verify a `user_subscriptions` row with
`tier='pro'` AND `rebill_subscription_id` appears; refund after.

## [1.29.11] — 2026-06-04

### Conversion swarm — quick wins (prompt copy + B2B unlock + kill fake social proof)

First batch from the conversion diagnosis (traffic but $0 ever — verified: 0 real payments in DB).
- **PRO prompt CTA reveals the price**: default ctaText "Ver cómo funciona →" → "Activar PRO · ARS
  $7.900/mes →" (no more vague click-through).
- **INMAG prompt copy fixed**: it sold *PRO Consignataria* ("Que vean tus remates") to *producers*.
  Now producer-facing value: "...con PRO sabés cuánto te queda NETO a este precio y si está caro o
  barato vs. los últimos 365 días."
- **B2B $45k CTA un-deadcoded**: was gated `profile.verified && tier==='free'` — 0 profiles are
  verified so it never rendered. Now also shows on **unclaimed** profiles (where claim_cta_click has
  pulse — the consignataria looking at her own listing).
- **Killed fake social proof**: "47 ya lo hicieron" on profile claim block (DB has 2 claims, both the
  founder) → "Gratis · 5 minutos". Removes a Ley 24.240 false-claim risk.

Next: the structural #1 — email-first checkout (remove the login wall from the payment path).

## [1.29.10] — 2026-06-04

### Hotfix: INMAG price frozen at $0 (SSR + hydration)

`/mercado/inmag` (and `/mercado/arrendamiento`) showed the hero price **frozen at $0**. Root cause:
`AnimatedPrice` initialized `useState(0)` and only reached the real value via a client-side count-up —
so SSR/no-JS/failed-hydration/stale-bundle rendered "$0". It also threw a **React #418 hydration
mismatch** (Node vs browser `toLocaleString('es-AR')`), which could halt the animation, leaving $0.
- `useState(value)` → SSR and the no-JS fallback now render the **real price**; the effect resets to 0
  and animates up only when client JS runs. The price is never $0 again, even if JS breaks.
- `suppressHydrationWarning` on the value span → clears the #418 number-format mismatch.

Verified: SSR HTML contains `$4.079,69` (was `$0`); with JS the value animates to the real number with
**0 pageerrors** (was 1). Typecheck clean.

## [1.29.9] — 2026-06-04

### Post-payment success state on /cuenta?upgraded=true (close the conversion loop)

After a successful Rebill payment the user lands on `/cuenta?upgraded=true` (see `rebill.ts`). The page
already read the flag but only showed a small "Listo. Sos PRO." banner — the conversion moment was
under-celebrated and gave no first-use guidance (a refund/abandonment risk and a missed activation).
Upgraded it to a proper success panel:
- Prominent confirmation ("¡Listo! Ya sos PRO.") + checkmark + "comprobante enviado a {email}".
- **"Lo que acabás de desbloquear"** grid linking straight to the PRO features so the user uses one
  immediately (calculadora ¿Vendo ahora?, histórico INMAG + descargas, medios de pago, SENASA expandida)
  — first-use drives retention.
- Primary CTA to the dashboard + renewal/cancel note. The redundant standalone dashboard link is hidden
  when `justUpgraded`.

Note: a second checkout flow redirects to `/dashboard?upgraded=true` (`rebill.ts:26`), already handled
by `DashboardClient`. Typecheck clean.

## [1.29.8] — 2026-06-04

### Lead-magnet audit — El Corredor CTA now converts inline (was link-only + stale)

Audited why the El Corredor lead magnet captured **0 subscribers** despite CTAs across the site.
Backend verified healthy (POST `/api/el-corredor/subscribe` → `ok: true, delivered: true`, end-to-end
test inserted + delivered + cleaned up). The `/el-corredor` landing form is also fine. **The CTAs were
the bottleneck:**
- **Link-only, no inline capture** — every `ElCorredorCTA` just linked to `/el-corredor`, an extra
  navigation step before any email field. Added `ElCorredorInlineForm` (email + button, POSTs to the
  verified endpoint) embedded directly in the card variant → subscribe without leaving the page.
- **Stale hardcoded edition** — the CTA advertised "Edición Abril 2026" + showed the *April* cover even
  after Mayo shipped. Now reads `manifest.current` (edition label + cover) → always the live edition.
  (Same hardcoded-drift class as the consignatarias count.)
- **Placement** — added the CTA (inline capture) to `/mercado`, the high-traffic hub that lacked it.

The rewrite upgrades every existing placement (homepage, `/mercado/inmag`, planes, etc.) to inline
capture + the current edition at once. Verified: card renders the email field + "Recibir Mayo →" +
the Mayo cover; `/mercado` mobile `scrollWidth == 390` (no overflow). Typecheck clean.

## [1.29.7] — 2026-06-04

### Fix: desktop "/kg" overflow + unify the consignatarias count to one source

**Desktop "/kg" overflow** — on `/mercado/inmag` and `/mercado/arrendamiento` the hero price was
`lg:text-6xl` (60px); after the count-up settled, `$4.079,69 /kg` pushed the `/kg` **78px past the
card** at 1280–1440px (1.29.4 only fixed mobile). Capped the number at `text-5xl` and widened the
card to `lg:min-w-[400px]`. Verified with desktop emulation after the animation: `/kg` margin now
**+41px @1440/1280** (was −78px), mobile still +82px.

**Consignatarias count unified → 104.** The number was inconsistent everywhere: header **82**,
landing **104**, README **80**, email **74**, TECHNICAL **86/80**, `/api/stats/platform` **56** (five
different sources). Canonical source of truth = `getAllProfiles().length` (the deduplicated registry
that drives the profile pages — variants live in `allSlugs`, not as separate entries) = **104**.
- `/api/stats/platform` now counts via `getAllProfiles()` (was `consignatarias.json`, 56).
- Header (`layout.tsx`) and `PlatformStats` static values → 104.
- README, `email.ts`, `docs/TECHNICAL.md`, `CLAUDE.md`, and the registry comment → 104.
- The landing and `/consignatarias` already used `getAllProfiles().length`, so they were the right
  number all along. (`consignatarias` DB table still has 86 rows — a separate store; noted in TECHNICAL.)

## [1.29.6] — 2026-06-04

### El Corredor blast — audience broadened to market segments

The blast targeted only the `corredor` segment, which has 0 active subscribers (so it reached nobody
even once fixed). Broadened the audience to all market-interested active subscribers — `el-corredor`,
`cierre-mensual`, `reporte-semanal`, `remates`, `frigorificos`, `valuation_widget` (excludes
product-only `exportar-datos`). The monthly market close is exactly the content these subscribers
asked for. As the corredor segment grows via the lead-magnet CTAs it becomes the core; this is the
bridge so the edition reaches its natural audience now.

## [1.29.5] — 2026-06-04

### Fix: El Corredor pipeline was broken in 3 places (PDF 404 + blast never sent)

The Mayo 2026 edition published on schedule (1/6) but the report was unreachable and no email
ever went out. Three independent failures:
1. **PDF 404** — `.gitignore` has `*.pdf`, so `git add public/el-corredor/` silently dropped each
   edition's PDF; only the cover/og PNGs + manifest committed → the manifest pointed at a missing
   file. Fixed with a `!public/el-corredor/*.pdf` exception so editions deploy. (Abril survived only
   because it was force-added manually.)
2. **Blast never sent** — the route + workflow required `EL_CORREDOR_BLAST_TOKEN`, which was never
   set in GitHub or Vercel → the blast step skipped with a `::warning::` and a green check, every
   month. Switched the route to `authorizeCron()` (CRON_SECRET, the one secret set everywhere) and
   the workflow to send CRON_SECRET and **fail loud** on any non-2xx (same fix as 1.28.1).
3. Workflow gained a `force_blast` input to re-send the current edition without a new commit.

**Known follow-up (not code):** the `corredor` subscriber segment has **0 active subscribers**, so a
blast currently reaches nobody — the lead-magnet CTAs aren't converting. Audience + CTA work tracked
separately.

## [1.29.4] — 2026-06-04

### Fix: "/kg" overflow in the INMAG/arrendamiento hero price card (post-animation)

Pinpointed by the user: "after it loads, the word kg overflows" on `/mercado/inmag`. The hero price
animates (`AnimatedPrice`, 2800ms) — earlier measurements at 1.5s caught it mid-count (narrower
number) and missed it. At the **final** value, `$4.079,69` rendered at `text-5xl` (48px) left the
`/kg` jammed against the card edge: it fit on a 390px iPhone by ~15px but **overflowed on narrower
phones (360px Android) and would break with 5-digit prices** (Argentine inflation).

- Hero price number → responsive `text-4xl sm:text-5xl lg:text-6xl` (smaller on mobile), `tabular-nums`,
  `gap-2 sm:gap-3`, and `/kg` made `shrink-0`. Applied to `/mercado/inmag` and `/mercado/arrendamiento`.

Verified with device emulation **after the animation settles** (3.5s): `/kg` margin to the card edge
is now **+52px @360px, +82px @390px** (was overflowing), and still fits at 320px. Typecheck clean,
CSS-only.

## [1.29.3] — 2026-06-03

### Fix: mobile horizontal overflow on the market/index pages

Reported "kg overflow + other errors" on the index pages. Diagnosed with real device emulation
(Playwright, iPhone 12 @ 390px) measuring `document.documentElement.scrollWidth` per page — desktop
was clean, the bug was mobile-only. `/mercado` overflowed the viewport by **+39px**; the rest were OK.
Fixes for elements that didn't fit/wrap at 390px:
- **`CategoryComparison`** 6-column table → hide the 3 non-essential columns (vs 2Y, Máx Hist., vs Máx)
  on mobile with `hidden sm:table-cell`; keep Categoría / Actual / vs YoY.
- **`LongTermChart`** + **`MercadoClient`** panel headers (`justify-between`) → `flex-wrap` so the
  range selector / timestamp drop below the title instead of pushing the row past the edge.
- **`MercadoClient`** category table → narrower CATEGORIA column on mobile + BARRA hidden below `sm`.
- **`/mercado/inmag` + `/mercado/arrendamiento`** hero price cards → `min-w-[320px]` gated to `lg`
  so they never force overflow on sub-352px phones.

Verified: every market page (`/mercado`, `/mercado/inmag`, `/mercado/inmag-dolares`,
`/mercado/arrendamiento`, `/mercado/spread`, category + year pages) now measures `scrollWidth == 390`
on mobile — zero horizontal overflow. Typecheck clean. CSS-only, no API/behavior change.

## [1.29.2] — 2026-06-03

### Conversion & retention surfaces on the top traffic pages

Acting on the weekly funnel data (data-layer pages pull the traffic, but the highest-traffic ones
had no conversion surface):
- **PRO upsell on `/mercado/arrendamiento`** — the #2 page by traffic had **no** `ProUpgradePrompt`
  at all. Added the tracked card (`context="arrendamiento"`) so it enters the `pro_prompt_view/click`
  funnel like the other data pages.
- **"Mi Ganado" CTAs on `/mercado/inmag` and `/mercado/arrendamiento`** — surface the
  libreta-del-campo retention feature (valuá tu rodeo al INMAG) to exactly the price-looking
  audience. `/mi-ganado` is `noindex` (personal page), so it was invisible to organic visitors;
  these CTAs are its discovery path. Feeds recurrence (record-high 16.6% this week).

Note: `/mercado/inmag` on-page SEO audited and confirmed already at top standard (title with live
price, FAQ + Dataset + DefinedTerm schema, definition lede) — the remaining lever for the "inmag"
query (pos ~6.7) is off-page authority, not code. No fake edits made there.

## [1.29.1] — 2026-05-31

### Full cron observability — data crons now report to /admin/ops

Wired the `cron-hook` (start/finish → `/api/internal/cron-hook`) into the 9 remaining active
data/ops workflows: mag-detailed-prices, mag-lots-pipeline, mag-lots-discover, backfill-inmag,
backfill-usd, scrape-senasa-habilitados, quota-alerts, trial-nudges, post-remate-outreach. Each
opens a `cron_runs` row on start and closes it (ok/error from `job.status`) on `if: always()`.
Combined with the 4 self-logging email crons + scrape-auctions (done in 1.29.0), **every active
cron now shows in `/admin/ops`.** Added the missing cadences to `EXPECTED_CRONS` (trial-nudges,
monthly-close, faena-newsletter, scrape-senasa-habilitados). Observability-only — no behavior/API change.

## [1.29.0] — 2026-05-31

### Maturity pass — docs, versioning and operations at the level of the product

The product became market-intelligence infrastructure; this raises the wrapper to match.
No app behavior / API contract change — hence a minor, **not** a 2.0 (the major is reserved for
the first break of the API/data contract, per the new policy).

**Operations**
- `.env.example` documenting every secret/var, grouped, with the **CRON_SECRET-is-the-one** rule
  and the `ADMIN_SECRET` deprecation (the silent-401 that took emails down).
- `docs/RUNBOOK.md`: platform map, secrets golden rule, full cron inventory, email pipeline +
  segmentation + fail-safe, `/admin/ops` observability, and incident playbooks.
- `scrape-auctions` now reports to `/api/internal/cron-hook` → the flagship daily data cron shows
  in `/admin/ops`; RUNBOOK has the paste-ready snippet for the rest.

**Documentation**
- README + CLAUDE.md repositioned from "directorio de remates" to "infraestructura de inteligencia
  del mercado ganadero" — the directory/calendar are surfaces on the data+index spine.
- `docs/README.md` index (Strategy / Engineering & Ops / Methodology / Brand / Archive); strategy
  docs moved into `docs/strategy/`; dated/session/launch docs archived into `docs/archive/`.

**Versioning**
- `docs/VERSIONING.md`: SemVer policy with the **Enterprise API contract as the MAJOR boundary**.
  Daily data updates and editorial content are not versioned. Git tagging starts at **v1.29.0**.

## [1.28.2] — 2026-05-31

### Fail-safe segmentation — no new subscriber gets silently dropped

Audited every signup `source` against the segment map and found orphans: `rebill`
(paying customers!), `fab`, `manual`, `web`, and the El Corredor subscribe default
`el-corredor-landing` — none were mapped, so subscribers from those points received
**nothing**.

- `isWeeklyRecipient(source)` in `newsletter-segments.ts`: any UNMAPPED source now falls
  into the weekly digest (the general newsletter), instead of being dropped. Excludes only
  test sources, product-update-only sources, and subscribers who opted into a specific
  segment (faena / cierre / corredor — they get their own content).
- `weekly-newsletter` now fetches all active subscribers and filters with `isWeeklyRecipient`,
  so future signup points are covered automatically without a code change.
- Fixed the El Corredor subscribe endpoint to record `source: 'el-corredor'` (was
  `el-corredor-landing`), so landing subscribers enter the monthly blast — not just the
  immediate one-time delivery.

Verified live: triggered weekly-newsletter → **HTTP 200, sent 4/4, 0 errors**, run logged to
`cron_runs` (visible in /admin/ops). 4 test addresses cleaned to `unsubscribed` beforehand.

## [1.28.1] — 2026-05-31

### Fix: email crons never sent — wrong auth secret (silent 401)

Root cause of "subscribers aren't getting their newsletters": the email crons
(weekly-newsletter, faena-newsletter, monthly-close) authenticated against
`ADMIN_SECRET`, while every **working** data cron uses `CRON_SECRET`. With
`ADMIN_SECRET` unset/mismatched, those routes returned **401 and sent nothing** — and
because the workflow `curl -sL` ignored the HTTP status, the GitHub Action stayed green,
so the failure was invisible. (Confirmed against the Resend export: no weekly/faena/cierre
ever reached subscribers — only welcome + outreach + manual tests.)

- New `authorizeCron(req)` helper (`src/lib/cron-auth.ts`): accepts the secret via
  `Authorization: Bearer`, `x-cron-secret`, or `?secret=`, matched against `CRON_SECRET`
  (the proven secret) **or** legacy `ADMIN_SECRET`. Applied to weekly-newsletter,
  faena-newsletter and monthly-close.
- The three workflows now send `secrets.CRON_SECRET` (same secret the working data crons use)
  and **fail loudly**: the curl checks the HTTP status and the job goes red (with the
  response body) on any non-2xx, so a future failure can't hide behind a green check.
- Combined with the cron_runs self-logging added in 1.28.0, each run is now both visible in
  /admin/ops and surfaced in GitHub Actions.

After deploy, the email crons authenticate and send on schedule (or via workflow_dispatch).

## [1.28.0] — 2026-05-31

### Cron observability — email crons now self-log to /admin/ops

`cron_runs` was empty because no workflow ever reported a run (the cron-hook bridge was
"not wired yet"), leaving the ops panel blind to whether subscriber emails actually went out.

- New `trackCron(workflowName, fn)` helper in `src/lib/ops.ts`: wraps a cron handler so each
  run records a `cron_runs` row (running → ok/error) with run metadata, never breaking the cron.
- Wired the four subscriber-email crons to self-log **with their sent counts**: `weekly-newsletter`,
  `faena-newsletter`, `monthly-close`, and the El Corredor blast (`el-corredor-publish`). The
  /admin/ops cron-health table + sent counts now populate on each run; API `ops_events` (api_call)
  were already being captured.

**Email-delivery audit (verified, no code change needed):** the newsletter segmentation
(`newsletter-segments.ts`) is correct and every current subscriber source maps to an active cron —
weekly digest (remates/reporte-semanal/homepage), monthly close (cierre-mensual/valuation_widget),
faena (frigorificos), El Corredor (el-corredor); `exportar-datos` opted into product-updates only
(no market email, by design). The `alertas` table is empty, so the disabled remate-alert crons leave
no one unserved. Conclusion: no subscriber is structurally missing what they requested — the gap was
visibility, now fixed.

## [1.27.0] — 2026-05-31

### Botón de Arrepentimiento (Res. 424/2020) — functional

Implemented the visible, functional right-of-withdrawal button required for e-commerce by
Resolución 424/2020 SCI (art. 34 Ley 24.240, art. 1110 CCCN) — the operational piece the legal
docs committed to.

- New page **`/arrepentimiento`**: explains the right (10 días corridos, sin costo), three ways
  to exercise it (cancel from account, the form, or email), and a working form.
- New endpoint **`/api/arrepentimiento`**: validates and routes the request — notifies the team
  (agro@ + legales@memola.com.ar) and emails the user an acknowledgement, via `sendArrepentimientoRequest`.
  No account required, per the resolution.
- Prominent **footer link** "Botón de Arrepentimiento" (amber) on the homepage, as the resolution
  requires it visible; linked from the Términos subscription clause and in the sitemap.

## [1.26.1] — 2026-05-31

### Legal compliance hardening (enforceability pass)

Verified the legal documents against the Argentine adhesion/consumer-contract enforceability
framework and tightened the clauses that, as drafted, risked being read as abusive/void:

- **Limitation of liability** (Términos + Aviso Legal) now explicitly carves out **dolo y culpa
  grave** (art. 1743 CCCN) — a liability cap that purports to cover those is void.
- **Unilateral modification** of paid subscriptions now requires prior notice + the right to
  rescind without penalty (arts. 985-989 CCCN, art. 37 LDC) — a bare "we can change anytime"
  clause is abusive against consumers.
- **Right of withdrawal** spelled out with article cites (art. 34 LDC, art. 1110 CCCN) + the
  Botón de Arrepentimiento / baja mechanism (Res. 424/2020 SCI).
- **Consumer jurisdiction** carve-out now cites the nullity of any prorogation against the
  consumer (art. 36 LDC, art. 2654 CCCN).
- **Privacy**: added the consent legal basis (arts. 5-6 Ley 25.326).

Law set confirmed current (Ley 25.326, 24.240, 11.723, 27.275, CCCN, Res. 424/2020).

## [1.26.0] — 2026-05-31

### Legal layer — Términos, Privacidad y Aviso Legal (liability shield)

Rebuilt the legal documents into a coherent, defensible set grounded in Memola's
incorporation document and the Argentine statutes that protect public-data access and
legitimate use. No code/runtime changes beyond the three pages + footer links.

- **Términos y Condiciones** (`/terminos`) — full rewrite: company identity (Memola Medios
  S.A.S., CUIT 30-71863222-2, sede Córdoba), nature of the service (a directory/observatory,
  **not** a consignataria/broker/ALyC and not a party to operations), legal basis for accessing
  public data (Ley 27.275 de acceso a la información pública + art. 28 Ley 11.723 — facts/data
  not copyrightable), information "as is" without warranty, no guarantee of site permanence,
  right to change the terms, IP/database protection (Ley 11.723), subscriptions with consumer
  rights (Ley 24.240, derecho de arrepentimiento), takedown procedure, limitation of liability,
  and governing law/jurisdiction.
- **Política de Privacidad** (`/privacidad`) — Ley 25.326: responsable, datos recolectados,
  finalidad, derechos de acceso/rectificación/supresión (con plazos legales), AAIP as control
  authority, encargados y transferencias internacionales, conservación, seguridad.
- **Aviso Legal y Descargo de Responsabilidad** (`/aviso-legal`, new) — the consolidated shield:
  information "as is" from public/third-party sources without warranty, no guarantee of
  permanence/continuity, limitation of liability, and a detailed **takedown/correction
  procedure** routed to **legales@memola.com.ar**.
- Footer now links Términos · Privacidad · Aviso legal + the © Memola Medios S.A.S. line; the
  three pages cross-link and are in the sitemap. `legales@memola.com.ar` is the single contact
  for removals and data-rights requests.

## [1.25.0] — 2026-05-31

### INMAG historical-by-year pages — peso-vs-USD overlay (the compounding moat)

**`/mercado/inmag/[anio]`** — one page per year (2015 → today, 12 pages) answering
"¿cuánto valía el novillo en [año]?" with the annual INMAG **in pesos AND in dollars** —
the peso-vs-USD overlay no competitor publishes and the platform's most defensible,
compounding long-tail asset. Each page computes avg/min/max in ARS and USD plus the USD
year-over-year change directly from the paginated `mag_inmag_history` + `usd_blue_history`
series at build time, with an honest "lectura" (e.g. 2018: novillo up in pesos but −21% in
USD — the devaluation the peso figure hides), year-to-year navigation, an all-years index,
and `Dataset` + FAQ schema. Linked from the INMAG page ("el novillo año por año") and added
to the sitemap.

Closes this SEO/GEO build cycle: the citation audit's gaps + the top SEO opportunities
(province mesh, geo×category, named index family, historical years) are all shipped. Site now
generates **2.654 static pages** (was 2.552 at the start of the cycle).

## [1.24.0] — 2026-05-31

### Geo × category long-tail (78 pages) + named index family (positioning Pillar 1)

**Geo × category programmatic pages — `/precios/[categoria]/[provincia]`** (6 categories ×
13 provinces = 78 pages, the #2 SEO opportunity). Built HONESTLY: the reference price is
**national** (INMAG, formed at Cañuelas — the page says so), and each page earns its keep with
real province-specific context: provincial cattle stock (SENASA existencias), the province's
supply share at the MAG, the relevant local remates (filtered by the sale-types that map to the
category, so the 6 category pages of a province aren't duplicates), and the consignatarias that
operate there — plus the province internal-link mesh. Answers "precio del novillo en [provincia]"
without fabricating a per-province price competitors invent. Added to sitemap (priority 0.6).

**Named index family — `/indices`** (positioning thesis Pillar 1: "el precio de referencia del
ganado argentino"). A hub that packages the market-intelligence layer as a documented, citable
family — **INMAG**, **INMAG en dólares**, **panel de categorías**, **índice de arrendamiento**,
**spread maíz-novillo** — each with tagline, what-it-measures, methodology, cadence and its own
`Dataset` schema, so the indices get referenced by name (the move that turns answer-first SEO into
a price-reference moat). Linked from `llms-full.txt`; methodology + citation format published.

The site now generates **2.642 static pages** (was 2.552).

## [1.23.0] — 2026-05-31

### SEO province internal mesh + positioning thesis

Acts on the #1 SEO-opportunity finding (highest impact-per-hour, zero new pages):
a **province internal-link mesh** that cross-links the four per-province silos into one
authority cluster.

- New `ProvinceCluster` component (`src/components/seo/ProvinceCluster.tsx`) rendered on
  every province page — `/remates/[prov]`, `/consignatarias/[prov]`, `/frigorificos/[prov]` —
  linking the sibling silos (remates ↔ consignatarias ↔ frigoríficos ↔ mercado) with
  descriptive anchor text, excluding the page you're on. Null-guards provinces without a
  full silo set, so no broken links.
- Turns four isolated directory silos into a connected per-province cluster (×13 provinces) —
  diversified internal anchors + crawl-depth reduction toward the long-tail.

**Strategy docs** (in `geo-audit-2026-05-30/`): added `POSITIONING-THESIS.md` — a
world-innovation-grounded positioning thesis (CEPEA/B3, USDA MPR/Cattlefax/DTN, MLA/AuctionsPlus,
Bloomberg data-licensing). Core: own **"el precio de referencia del ganado argentino"** — the
price-discovery layer for the ~71% opaque market — via a named proprietary index family,
data-licensing, and an online-auction data flywheel. Ties the SEO/GEO work into the 3-horizon play.
Joins the existing `CITATION-AUDIT.md` and `SEO-OPPORTUNITIES.md`.

## [1.22.0] — 2026-05-31

### GEO (Generative Engine Optimization) — Phase 0 audit + Phase 1 strengthening

Kicked off the project to make the site the **cited source** in AI answer engines
(ChatGPT, Perplexity, Gemini/AI Overviews, Claude). A web-grounded citation audit
mapped where the site owns the answer-space vs the gaps; this release ships the
Phase-1 fixes the audit prioritized. No migrations; no Enterprise API changes. Audit
+ SEO-opportunity docs live in `geo-audit-2026-05-30/`.

**Closed the "Cañuelas/Liniers" terminology gap (audit ❌ → page).** The site spoke
"INMAG" while producers and AI engines search "precio Cañuelas/Liniers hoy" — the site
didn't surface at all there. New answer-first page **`/mercado/canuelas`** (current
market = Mercado Agroganadero, ex Liniers) with a self-contained lede bridging
Cañuelas → MAG → INMAG, live prices, FAQ, freshness stamp and TechArticle + FAQ schema.
Also corrected the existing `/mercado/liniers` page, which framed Liniers as the
operating market (it closed in 2018 → moved to Cañuelas) and cross-linked the two.

**New guide `/como-elegir-consignataria`** — the audit found "cómo elegir consignataria"
had no owner and AI engines noted the gap explicitly. Answer-first guide (7 criteria,
HowTo + FAQ schema) that also funnels to the PRO comparador (medios de pago + días de cobro).

**Entity / citability markup (lock-in of the data moat):**
- Glossary `DefinedTermSet` upgraded with stable per-term `@id` and canonical `url`
  per term; the standalone INMAG `DefinedTerm` now shares `@id .../glosario#inmag` so the
  glossary and the INMAG page reinforce one entity in the graph.
- `TechArticleSchema` extended with named author (editorial byline) + `citation` (sources:
  MAG, MAGYP, INDEC, SENASA, FCV-UBA…). Applied to **El Oráculo** (real datePublished +
  bibliography) and **El Corredor** (which had no structured data at all → now TechArticle +
  breadcrumb).
- `Dataset` schema on the INMAG and INMAG-USD series — the peso-vs-USD historical overlay is
  the site's defensible, citable edge (validated independently by the SEO-opportunities pass).

**AI-ingestion + freshness:** added **`/llms-full.txt`** (extended, citable definitional dump:
INMAG definition, market structure, categories, how-to, sources, citation format) linked from
`llms.txt`; added visible "Actualizado [fecha]" stamps + `dateModified` on daily-refreshed pages.

## [1.21.0] — 2026-05-30

### PRO Usuario — value build-out + merchandising (conversion)

Analytics showed traffic engaging the PRO surface (`pro_badge`) without converting: the
problem was merchandising + thin demand-side value, not demand. This release builds four
decision-grade PRO features and surfaces the value (with the price anchor) on `/planes`, the
landing, and at each point of use. No Enterprise API contract changes; no migrations.

**New / reworked PRO features**

- **Calculadora «neto en mano»** (`/calculadora`) — below the gross INMAG value, a PRO panel
  takes gross → take-home: editable commission %, marketing % and freight $/head, with the
  result in ARS, USD and $/kg. IVA (10.5% on hacienda) is shown as info, **not** subtracted —
  for a responsable inscripto it is collected and remitted, neutral to take-home. Free users get
  a teaser with the price anchor.
- **Full INMAG history + CSV** (`/mercado/inmag`) — the recent 30-day table stays free and
  indexable; the complete daily series **2015→** is a PRO CSV export via the new PRO-gated
  `/api/market/inmag-export` (pulls the full series from `mag_inmag_history`). Fixes a latent
  gap: the old download link silently returned JSON and only one year.
- **Comparador PRO** (`/comparar`) — adds *medios de pago* and *días de cobro* columns. To keep
  the page static without leaking PRO data into the HTML, these are fetched on demand for PRO
  users from the new PRO-gated `/api/consignatarias/medios-pago`; free users see a locked row + upsell.
- **Estacionalidad «show, don't blur»** (`/mercado`) — the heatmap used to be fully blurred
  (free users saw nothing → no desire). Now free users see the **last 3 years** in full and an
  upsell to unlock the full decade; PRO users get 2015→.
- **INMAG-en-dólares decade chart now PRO** (`/mercado/inmag-dolares`) — the "desde 2015" chart
  was free, giving away the marquee "la década completa" pitch. Free users keep the recent
  12-month and 5-year charts; the full decade is now a PRO gate (same recent-free/decade-PRO
  pattern as the CSV and seasonality).

**Audit corrections (truth-in-advertising + correctness)**

- Removed two PRO-Usuario bullets that didn't hold up: **"Alertas de precio"** (the `/api/alertas`
  quota keys off a `users.plan`/api-key model the PRO-Usuario subscription never sets, and there's
  no alerts UI) and **"Verificación SENASA"** (the registry data — propietario/actividades/ciclos —
  is public and shown free; only an unbuilt teaser was behind the gate). Selling either eroded
  trust at the decision moment.
- `ProUpgradePrompt` is now tier-aware: it renders nothing and fires **no** `pro_prompt_view` for
  PRO users (or before tier resolves), so the conversion-funnel denominator is no longer inflated
  or contaminated — critical since the whole point is measuring conversion.
- Net-back calculator: guarded the USD divisor (a missing/zero blue rate produced `USD ∞`) and the
  PRO/free panel no longer flashes the wrong state while the session loads.
- Removed the dead "Sistema de Puntos / Ganá PRO sin pagar" card from the landing (the points
  system was killed; the copy cannibalized paid conversion) and deleted unused `ProOverlay`.

**Merchandising**

- `/planes` — PRO Usuario card + "Por qué PRO Usuario" panel rewritten to lead with the
  money-decision tools (neto en mano, ¿vendo ahora?, comparador con plata, la década completa).
- **Landing** — added a dedicated **PRO Usuario** section ("Las herramientas del que vende
  hacienda", ARS $7.900/mes). The landing previously merchandised only PRO Consignataria — the
  demand-side plan had no home on the homepage, a likely cause of the non-conversion.
- Contextual upsells with the price anchor at each feature (calculadora, INMAG CSV, comparador,
  estacionalidad), all wired to the existing PRO-prompt analytics (`trackProPromptView/Click`).

## [1.20.0] — 2026-05-30

### Market data fix (was silently 5 years stale) + "INMAG en dólares" recent view + build hygiene

A correctness release. The headline bug: **every chart fed by the daily market series had been showing 2016–2020 data labelled as "hoy"**, because the Supabase fetchers hit PostgREST's default 1000-row cap. No API contract changes; no migrations.

**Data layer — page through the 1000-row cap (the real bug)**

- `fetchInmagSeries` / `fetchUsdSeries` (`src/lib/charts/data.ts`) had no `limit` and ordered ascending, so PostgREST returned only the **oldest 1000 rows**. A 10-year daily series is ~1.9k (INMAG) / ~3.6k (USD blue) rows, so the joined series silently ended at **2020-12-02** — the "hoy" value, the 5y/10y charts, and the percentiles were all frozen ~5 years in the past.
- Fix: both fetchers now **paginate via `.range()`** in 1000-row pages until drained. Verified against the live anon client: 1927 INMAG rows through 2026-05-29 (was 1000 through 2020).
- Corrects four consumers at once: `/mercado/inmag-dolares`, `/api/vender-ahora` (sell-timing percentiles), `YearOverYearBlock`, and `SeasonalityHeatmap`.

**`/mercado/inmag-dolares` — recent, month-to-month view (primary)**

The page was all long-term (10y stats + 5y monthly + since-2015), every chart zeroed on the Y axis, which flattens recent movement. Added a recent layer on top:

- **"Últimos 12 meses" stats strip**: today's USD/kg, change vs 30 days and vs 12 months (green up / red down), and the 12-month range.
- **"Últimos 12 meses — día por día" chart**: daily series scaled to the recent range (`yZero: false`) so month-to-month movement is actually visible.
- The historical charts (10y stats, 5y monthly, full history) moved below under a "Contexto histórico" heading. The "hoy" figure (H1 + FAQ + stats) now reflects the true latest trading day instead of the last monthly average.

**Build / deploy hygiene**

- `/api/top-followed` declared `revalidate` while reading `request.url` → a `DYNAMIC_SERVER_USAGE` error on every build. Switched to `export const dynamic = 'force-dynamic'` (CDN caching still via the response `Cache-Control` header).
- `vercel.json`: removed the per-function `memory` keys (ignored on Active CPU billing) and the `opengraph-image`/`twitter-image` function globs (only set the ignored memory + a `maxDuration` Vercel couldn't map to the hashed image routes). `maxDuration` for API/cron/webhook functions retained.
- Cleared all 17 ESLint warnings (unused vars/imports across 13 files; `useMemo` dependency fixes in `MiGanadoClient` and `InteractivePriceChart`). Production build is now warning- and error-free.

## [1.19.0] — 2026-05-29

### Detail-page enrichment + trial-end nudges + scraper accuracy

A SEO-depth + retention release driven by the v1.18.0 GSC pull (search lives in the frigorífico/market surfaces, not remates). No Enterprise API contract changes.

**Remate, consignataria & frigorífico detail enrichment**

- **Remate detail** (`remates/[slug]`): related-remates modules (same consignataria / same province), per-category reference price, and a breed reference block — turning a thin auction page into a navigable hub.
- **Consignataria & frigorífico detail**: added SENASA cattle-existence context **by province** (`existencias-bovinas.json`), plus richer profile copy on both surfaces.

**SEO indexing corrections**

- `noindex` applied to **thin consignataria profiles** (0–1 remates, no enhancement) so crawl budget concentrates on pages with real content.
- Dropped the bare-establishment `noindex` on frigoríficos — **all frigoríficos are now indexed** (the directory is the proven search entry point).

**Retention — trial-end nudges**

- New cron `trial-nudges` (`route.ts` + `trial-nudges.yml` + migration `20260529_trial_nudges.sql`): emails at **7 days and 3 days before trial end** (two new templates in `email.ts`).
- Home live counter fixed to show estimated streams instead of a misleading literal count.

**Scraper accuracy + brand wall**

- Added **HK Agro SRL** as a scraper source + logo (brand wall + auction coverage).
- Fixed **Colombo y Colombo** remates mislabelled CHUBUT → Buenos Aires (locality-province map + scraper guard).

## [1.18.0] — 2026-05-20

### "Mi Ganado" — herd-value tracker + nav simplification + SEO rank-lift

A regresabilidad (return-rate) release driven by a fresh read of the analytics. **No Enterprise API contract changes.** The new `user_ganado` table was applied to production via migration; everything else is metadata, content, and one new authenticated page.

**The evidence that drove this release**

Reconnected Google Search Console + GA4 (OAuth re-authorized, Search Console + Analytics Data/Admin APIs enabled) and pulled the real picture for the first time in months:

- Search traffic is **not** coming from remates (the architectural bet) — it comes from market data (`/mercado/inmag`, the query "inmag" = 992 impr at pos 7.4) and the frigorífico directory (province pages + by-CUIT + "habilitados senasa"). Remates barely register in search.
- Returning users are only ~10% of users but engage **2×** (346s vs 166s, 3.9 vs 2.3 pageviews). They are desktop professionals who **search** (88% of all on-site searches come from returning users) and monitor `/frigorificos` (418s, the #1 internal hub) + weekly prices.
- The leak: returning users **re-Google** the term (Organic returning 225 vs Direct 55 in 90d) — there was no product-native reason to come back on their own.

**"Mi Ganado" — the producer's herd, valued daily (free, login-gated)**

A return loop built on intrinsic value, not notifications: the producer sets his herd once and comes back to see what it's worth as the INMAG moves — *his* number, changing on its own.

- Migration `20260520_user_ganado.sql`: table `public.user_ganado`, one row per user (`UNIQUE(user_id)`), `items` JSONB (`[{categoria, cabezas, peso}]`), plus `last_seen_at` + `last_seen_value_ars` to compute "Δ desde tu última visita". RLS scoped to `auth.uid()` with the four own-row policies (select/insert/update/delete).
- `src/hooks/useGanado.ts`: load/save via the browser Supabase client + RLS — **no API route** (mirrors `useFavorites`). `saveGanado` upserts on `user_id`; `markSeen` stamps the value being viewed so the next visit can show the delta.
- `/mi-ganado` (`page.tsx` + `MiGanadoClient.tsx`): live valuation in ARS + USD (blue) at the per-category INMAG price, editable herd line-items (reuses the calculator's category model), and the **Δ-since-last-visit** badge color-coded green/red. Logged-out state is an invitation to sign in (free) with a fallback link to the public `/calculadora`; the page is `noindex` (personal/auth surface).
- Data lock-in by design: the herd composition is persisted server-side per user — a switching cost and a first-party dataset, not an email blast.

**Aha-moment flow + value history — "la libreta del campo"**

A second layer turns Mi Ganado from a flat form into a return loop with a payoff on every visit, around the single concept of the field ledger:

- **Reveal:** the herd value runs an animated count-up (`easeOutCubic`) on each visit, with an INMAG ticker and a pulsing live dot — the number *performs* the change instead of just printing it.
- **Welcome flow:** a first-time user (no herd yet) gets large category buttons and reaches the first valuation in a single tap — no empty form to fill.
- **30-day sparkline** derived from the real INMAG history (reuses `PriceSparkline`).
- **Value register:** a per-producer daily snapshot (new table `ganado_value_snapshots`, own RLS) builds the evolution curve of *his* herd over time — with one data point it shows explanatory copy, with two or more it draws the curve.
- **Weekly-alert opt-in:** new `alerts_opt_in` column on `user_ganado` (the Monday email send + the consignar/permission step are deferred to later phases).
- Additive migration `20260520_user_ganado_value_history.sql` (`CREATE TABLE` + `ADD COLUMN IF NOT EXISTS` + RLS), applied to production; security advisor clean.

**Navigation simplified — 8 → 6 items**

The top nav had grown overloaded. Trimmed to the core surfaces a producer actually needs, and surfaced the new tool:

- Removed: **DASHBOARD** (already reachable as "Mi Panel" in `AuthButton`), **MIS GUÍAS** (niche DT-e archive, reached from `/dte`), **PLANES** (lives in the footer).
- Added: **MI GANADO**, visible to everyone (not auth-gated in the nav) so anonymous users discover it and convert to a free account.
- Result: `INICIO · REMATES · CONSIGNATARIAS · FRIGORIFICOS · MERCADO · MI GANADO`.

**SEO — own "habilitados senasa", capture the INMAG featured snippet, lift CTR**

Grounded in the GSC pull; all on-page, all reversible:

- **`/frigorificos`** — title + H1 rewritten to exact-match the money query "listado de frigoríficos habilitados por senasa" (was pos ~6 with high impressions): H1 is now "Listado de Frigoríficos Habilitados por SENASA en Argentina".
- **`/mercado/inmag`** — added a `DefinedTerm` schema (entity-level definition, more precise than `Dataset` for "qué es el inmag") and moved a concise, self-contained definition lede high in the DOM, so the page can win the featured snippet (position 0) even while the organic listing sits at pos ~7.
- **`/mercado/arrendamiento`** — baked the live INMAG price into the title (CTR was ~0.9% at pos 8.7: page-1 impressions, almost no clicks), matching the self-answering pattern already used on `/mercado`.
- **Frigorífico province pages** — "Habilitados" + "SENASA" front-loaded in the title (e.g. "Frigoríficos Habilitados en Santa Fe · 124 Plantas SENASA/MAGYP") to lift CTR on province queries at pos 7-9.

**Tooling / hygiene**

- GSC + GA4 pull scripts run from the repo against the live OAuth token; the credential and token files under `scripts/archive/` are now covered by `.gitignore` (`scripts/**/oauth-*.json`, `client_secret_*`) so secrets can never be committed.

**Mi Ganado — progressive onboarding (wizard)**

The herd setup moved from "pick a category" (instant prefill) to a one-question-per-screen wizard, so a producer who has never used the page reaches a value with almost no friction:

- ¿Qué hacienda tenés? (category) → ¿Cuántas cabezas? (stepper + input) → ¿De qué peso aproximado? (input + ±kg chips, prefilled per category) → "Calculando…" → the value of *that* lot + "guardamos este valor en tu cuenta automáticamente".
- Each completed lot is appended and **auto-saved** (`saveGanado` + `markSeen` + snapshot) — the value shows instantly and persists. "Agregar otra categoría" loops the wizard; "Listo, ver mi hacienda" exits to the dashboard.
- The dashboard keeps **"+ Agregar (guiado)"** (reopens the wizard) and **"+ manual"** (direct per-row edit). Frontend-only; no schema change.
- The **sell flow** (partial lot → consignataria search/checklist → a request stored as a lead + emailed to the consignatarias.com.ar team) is deferred to a follow-up.

**Remates — province by event locality (georef) + new source (Entre Surcos)**

Fixes a real data-quality bug a power user surfaced: the `/remates/[provincia]` filter listed Buenos Aires auctions (Coronel Dorrego, Tres Lomas, Tornquist, Pehuajó…) under **"Corrientes"**, because province was derived from the feed/consignataria and `CITY_PROVINCE_MAP` only covered ~50 towns — every unmapped locality fell back to the wrong feed province.

- **`enrichProvinces()`** resolves province by the *event locality*, not the feed: `VENUE_FIX` → `CITY_PROVINCE_MAP` (curated, handles ambiguous names like Mercedes→Corrientes) → local cache → **georef API** (`apis.datos.gob.ar`) → feed fallback. Replaces the per-city `correctProvince`. Committed cache `scripts/data/locality-province.json` (124 localities pre-resolved) so CI doesn't hammer the API.
- **`VENUE_FIX` for La Rural:** CACG sends `building_name "PALERMO"` with `state_id=2` (Catamarca) → it was showing "PALERMO, CATAMARCA"; now "La Rural, Palermo / CAPITAL FEDERAL". Existing records corrected in `remates.json`.
- **New source — Entre Surcos y Corrales (source 9):** static-HTML cartelera with per-event province/locality/heads/time/logo. 94 remates parsed, 88 with consignataria resolved from the logo (manual `ENTRESURCOS_LOGO` map + heuristic). Dedups against CACG by `date + slug + locality`, filling head/time gaps. The data correction lands on the next scrape run.

**Remates — SSR of the listing (citability)**

`/remates` was serving only "Cargando remates…" to crawlers/bots: `RematesClient` used `useSearchParams()` (to read `?q=`), forcing a CSR bailout so the served HTML was the `<Suspense>` fallback — the calendar was invisible to search and LLMs.

- `?q=` is now read client-side from `window.location.search` in a `useEffect` (no `useSearchParams`), and the now-pointless `<Suspense>` wrapper + import are removed. The list renders SSR — verified: served HTML went from the fallback to **176 remates** with province/consignataria embedded. The page stays static (`revalidate = false`).

**What's next on the regresabilidad loop ("El Rodeo")**

Mi Ganado is move #1 of three. Still to ship: #2 an INMAG header that leads with the % delta vs ayer/7d/30d (color-coded, the dólar pattern), and #3 the watchlist (`FollowButton`) placed on the `/frigorificos/[slug]`, `/consignatarias/[slug]` and `/remates/[slug]` profiles where returning users actually live, with a "nuevo desde tu última visita" badge.

## [1.17.0] — 2026-05-19

### Productor reviews + home repositioning + top-20 persona seed

User-facing rollout of the consignatario-as-protagonist arc. **No Enterprise API contract changes.**

**Productor reviews on every consignataria profile**
- New table `public.consignataria_reviews` with check constraints (rating 1-5, body 30-2000 chars, status pending|approved|rejected) and unique `(slug, email)` so one reviewer = one review per consignataria; re-submits update the existing row.
- RLS policy: public reads only `status='approved'` rows. Writes go through service-role DAL — no anon insert path, avoids email-enumeration leaks via duplicate-key errors.
- Anti-abuse: `ip_hash` = SHA-256(ip + REVIEW_IP_PEPPER), never reversible; existing per-IP middleware rate-limit is the first guard.
- `POST /api/reviews/submit` — anonymous endpoint, logs every outcome (success / validation / server error) to `ops_events`.
- `<ReviewsPanel>` on every `/consignatarias/[slug]`: header with avg rating + count, list of approved reviews, inline form (name + email + role + provincia + 1-5 stars + comment). Empty state copy invites the first reviewer.
- `/admin/reviews` (RESEÑAS tab in admin nav): moderation queue with approve / reject buttons. Reject modal captures a reason for audit. All admin actions hit `POST /api/admin/reviews/[id]/{approve,reject}` behind `requireAdmin`.
- Email verification (magic link) deferred to a follow-up; admin moderation is the credibility filter for v1.

**Home repositioned around consignatarios**
- Hero rewritten: "Los consignatarios que mueven el mercado argentino" replaces the prior calendar-led headline.
- Primary CTA order: directorio completo → 🔴 en vivo → calendario.
- New regional grid between the stats strip and the conversion block: seven cattle-industry regions (Pampa Húmeda · Centro · Mesopotamia · NEA · NOA · Cuyo · Patagonia), each card listing the top 3 consignatarios for that region by upcoming-remate count then total. Region inferred from each consignataria's most-frequent province; falls back gracefully where `region_operativa` isn't populated yet.
- Price stats strip preserved as a secondary band — visible, no longer the protagonist.

**Top-20 persona seed (research session)**
- 20 consignatarias by remate volume filled with `referente_nombre`, `referente_cargo`, `especialidad`, `region_operativa`, `bio_referente`, plus `anos_oficio` where a primary source confirms it.
- Every entry carries `_source_urls` in `consignataria-persona-seed.json` as the editorial audit trail.
- 4 entries shipped without `referente_nombre` (sources don't attribute a single referente to the firm) — omission preferred over guess.
- Seed script extended to silently ignore underscore-prefixed metadata keys.

**Referente photos**
- 9 of 16 candidate referentes shipped with `foto_referente_url` (7 high-confidence + 2 low-confidence). All URLs verified `HTTP 200 + image/*` content-type at commit time.
- 7 candidates withheld where the photo could plausibly be a different family member, sibling, or unrelated person — wrong photo treated as the worse outcome than no photo.
- Hot-link strategy: photos point to the original publisher. Long-term: mirror to Supabase Storage with explicit per-consignataria permission.

**Coverage of the persona schema after this release**
- `referente_nombre`: 17 / 86 rows
- `bio_referente`: 20 / 86 rows
- `especialidad` + `region_operativa`: 21 / 86 rows each
- `anos_oficio`: 11 / 86 rows
- `foto_referente_url`: 9 / 86 rows

## [1.16.0] — 2026-05-19

### Consignatario protagonism (foundations) + SENASA verification + audit triplet

Three threads in one release: positioning shift toward the consignatario as the unit of value, three operational data-loop closures (GSC indexability triage, broken-link audit, SENASA cross-reference), and three reusable internal audits plus a daily-pipeline recovery. **No Enterprise API contract changes.** `/api/lots` begins returning real data on the first Tue/Wed/Fri after this release once the recovered pipeline first fires.

**Persona schema + profile page rewire (Sprint 1 + 2)**
- Migration `20260518_consignataria_persona_fields.sql`: 7 optional columns on `public.consignatarias` (`region_operativa`, `especialidad`, `anos_oficio`, `bio_referente`, `referente_nombre`, `referente_cargo`, `foto_referente_url`) + partial indexes on `especialidad` and `region_operativa` for the regional grid.
- `EnrichedProfile` extended; `getConsignatariaProfile` returns the new fields.
- Idempotent seed pipeline: `consignataria-persona-seed.json` + `scripts/seed-consignataria-persona.mjs` with strict `especialidad` vocabulary validation.
- `QUIÉN OPERA` panel on every profile: rich card when populated (photo + referente + especialidad / región / años + bio); discreet "Reclamar perfil →" prompt otherwise.
- `HISTORIAL VERIFICABLE` panel: 4-column grid (remates 90d + monthly rate · próximos confirmados · tipo dominante · plazas) + top-5 cities chip row. Computed client-side from existing auctions data; works for every consignataria today.

**MAG lots pipeline recovery**
- Root cause for empty `mag_consignataria_sales_lots`: the upstream `mag-lots-discover` workflow was manual-only and had never run, so the master table `mag_consignatarias` was empty → every `enqueue` returned 0 jobs → every `process` silently exited on iteration 1.
- Fix: triggered discover (max=200) → 64 active consignatarias upserted. Then wired discover as the first step of `mag-lots-pipeline.yml` so the master refreshes idempotently every scheduled run. Verified end-to-end: queue went from 0 → 128 pending in a single dispatch.

**SENASA habilitados verification**
- `scripts/scrape-senasa-habilitados.mjs` hits the public JSF registry at `aps2.senasa.gov.ar`, captures the JSF ViewState + JSESSIONID, POSTs `Exportar TODO` for each Ciclo (I matarife/frigorífico · II elaborador · III dador de frío), parses the XLS, normalizes CUIT to 11 digits, writes `senasa-habilitados.json` (~600 KB, ~860 distinct CUITs).
- `HABILITACION SENASA` panel on every `/frigorificos/[cuit]`: `VIGENTE` badge + snapshot date for free users; PRO Usuario sees the full registry detail (propietario, partido, localidad, Nº oficial, ciclos habilitados, full Actividades autorizadas list). `NO ENCONTRADA` rows carry a careful disclaimer.
- `scripts/merge-senasa-into-frigorificos.mjs`: stamps `senasaActive` + `senasaLastSeen` on every existing row, appends 728 SENASA-only CUITs absent from our static list. Directory grew from 364 → 1092 rows (860 SENASA-verified active + 232 unverified).
- `/frigorificos` banner: live counts ("860 habilitados activos · 232 sin verificación") + snapshot date. Each row renders a dim "sin SENASA" chip when `senasaActive === false`.
- Monthly cron `scrape-senasa-habilitados.yml` (1st of each month, 04:23 ART) regenerates the snapshot; commit message includes resulting counts.
- `/planes` aligned: new PRO Usuario bullet "Verificación SENASA del frigorífico (propietario, actividades, ciclos)".

**Audit triplet (3 reusable internal scripts)**
- `scripts/audit-data-integrity.mjs` — scraper drift + data sanity (no DB). Catches canonical-slug duplicates, unresolvable slugs, duplicate frigorifico CUITs, orphaned youtube-channel keys, market-prices staleness, zombie consignatarias. Exits non-zero on P0.
- `scripts/audit-api-health.mjs` — Supabase rollup of `ops_events` + `api_keys`: per-route P50/P95/P99 latency last 7d vs prior 7d (flags ≥2× regressions), error rates (≥5% triggers alert), zombie routes, top consumers vs plan quota.
- `scripts/audit-link-graph.mjs` — crawls the sitemap, builds the directed graph from `<main>` content (skips nav/footer), 25 iterations of PageRank, flags orphans / weak nodes / broken targets / anchor-text monocultures / outbound spam.
- `scripts/audit-content-quality.mjs` — full sitemap crawl, per-route boilerplate detection via 3-gram shingles, near-duplicate clustering via 5-shingle Jaccard ≥ 0.85. Used to triage the GSC "Discovered/Crawled, not indexed" bucket.

**6 link-graph fixes (audit findings)**
- New `consignatariaProfilePath()` helper resolves variant slugs to canonical and handles null gracefully. Applied across 6 calendar pages + remate detail + province/type aggregator. Eliminated 53 variant-slug links to `bressan-y-cia-srl`, 21 to `ivan-l-ofarrell-srl`, and 11 to `/consignatarias/null`.
- 18 external `href` occurrences rewrapped in `normalizeUrl()` so raw `www.x.com` strings no longer render as relative paths (80 inbound broken refs across 12 hosts → 0).
- `/precios` commercial-orphan fix: footer link + content-area teaser in `/mercado`.
- `/frigorificos/verificar` (noindex claim form) marked `rel="nofollow"` on the 3 CTA call-sites → Google stops wasting crawl budget on 363 inbound links.
- 9 duplicate auctions in `remates.json` collapsed: variant slug mappings added to `SLUG_DEDUP_MAP` in the scraper + one-shot cleanup of existing dupes (356 → 347 rows).
- Net: total broken targets 363 → 128 (−65%).

**Archived-remate 301 redirects**
- `scripts/audit-404-candidates.mjs` audit found 703 historical remate slugs that shipped at some point but have since been archived. With `dynamicParams = false` on `/remates/[slug]`, all of those 404 today.
- Middleware extended to intercept `/remates/<slug-YYYY-MM-DD>` when the slug matches the detail shape but isn't in the current set; parses the consignataria portion, resolves to canonical, 301s to `/consignatarias/<canonical>`. Sibling routes (`/en-vivo`, `/hoy`, `/ciudad/*`, `/mes/*`, `/tipo/*`) pass through unchanged.

**YouTube channel coverage (53% → 85% upcoming-stream matches)**
- `youtube-channels.json` rewritten to use canonical slugs (previous file mixed long descriptive keys that silently failed canonical matching).
- 5 channels added: `pedro-noel-irey`, `jauregui-lorda`, `hasenkamp`, `mondino`, `monasterio-tattersall`.
- `ivan-l-ofarrell-srl` and `ivan-l-o-farrell-s-r-l` added as aliases of canonical `ofarrell`.
- `scripts/check-missing-channels.mjs` audit script.

**Cron schedule corrections**
- `mag-detailed-prices`: `30 18 * * 1-5` → `37 22 * * 1-5` (15:30 → 19:37 ART). Captures same-day MAG closing data; non-round minute avoids GitHub Actions schedule-throttling.
- `mag-lots-pipeline`: `0 19 * * 2,3,5` → `42 22 * * 2,3,5` (16:00 → 19:42 ART, 5 min offset from mag-detailed-prices).

**Misc**
- Sitemap count corrected in `CLAUDE.md` (1554 → 1062). Shrink is by design — scraper archives old remates.
- `xlsx@^0.18.5` added as devDependency (SENASA scraper).

## [1.15.0] — 2026-05-17

### SEO sprint — title fix + foundations + structured data + programmatic OG

A full audit + 8-commit sprint focused on the biggest SERP/CTR levers and on
closing gaps the prior sessions had not noticed.

- **Title bug fixed across 45 files.** The root layout already appends
  `| Consignatarias.com.ar` via `title.template`, but most pages also included
  the brand suffix manually — so production was emitting it twice. The fix
  strips the manual suffix from 63 title fields and lets the template do its
  job once.
- **Live transmissions now actually populate.** `/remates/en-vivo` had always
  shown zero because the scraper only attaches a YouTube URL after the
  auction airs. A new `youtube-live` helper resolves any upcoming auction to
  the right channel `/streams` URL via canonical-slug matching against
  `youtube-channels.json` — ~80 upcoming auctions surface as probable streams,
  separately badged from the confirmed ones.
- **llms.txt** for AI crawlers (`robots.ts` already opted them in; this gives
  them structured context to cite from).
- **Footer site map** with 16 internal hub links — distributes PageRank from
  every page view to long-tail destinations.
- **Hub `/precios`** consolidating the six livestock categories into one
  navigable index with FAQ and breadcrumb schema.
- **Programmatic OG** for every individual remate (date hero, consignataria,
  type pill, estimated heads), plus a root-level OG image that any route can
  inherit by default. Fixes the empty `og:image` that several core pages
  were emitting.
- **Schema depth** improved: `BreadcrumbSchema` on `/remates/[slug]` now goes
  four levels deep instead of two; `SpeakableSchema` added to FAQ and
  Glosario for voice search.
- **H1 hygiene**: `/mercado` had none, `/consignatarias` had two. Both fixed.
- **Sitemap completeness**: `/remates/en-vivo` and `/precios` added.
- **Internal documentation**: full audit + roadmap at
  `docs/SEO-AUDIT-2026-05-17.md`. Internal-only PDF report produced via
  `scripts/seo-report/` (gitignored).

## [1.14.8] — 2026-05-15

### Repository hygiene — Batch 3 of consistency audit

- Removed orphaned components after verifying zero references across the codebase.
- Reconciled `reports.json` with the files actually shipped; one download surface, not four.

## [1.14.7] — 2026-05-15

### Repository hygiene — Batch 2 of consistency audit

- Archived stale pre-pivot documentation, one-shot bootstrap scripts, and cost-disabled workflows under dedicated `archive/` and `disabled/` paths.
- Fixed a 404 on a static asset that lived at the repo root instead of `public/`.

## [1.14.6] — 2026-05-14

### Repository hygiene — Batch 1 of consistency audit

- Rewrote `CLAUDE.md` as a one-screen briefing aligned with the current product state.
- Bumped `package.json` to match the shipped version.
- Merged a divergent migrations folder into the canonical Supabase location.
- Flagged superseded strategy docs and updated cross-references.

## [1.14.5] — 2026-05-14

### Observability — instrumentation reliability fix

- API request events now persist reliably across serverless function teardown.
- `/admin/ops` surfaces real data going forward on every authenticated request.

## [1.14.4] — 2026-05-13

### Security hardening — high-priority items

- Closed multiple high-severity items from the platform's integral security audit. No customer data was at risk.

## [1.14.3] — 2026-05-13

### Security hardening — critical items

- Closed all critical items from the platform's integral security audit. No customer data was at risk.

## [1.14.2] — 2026-05-13

### Email sender configuration

- Standardized the outbound sender domain across the codebase.

## [1.14.1] — 2026-05-13

### Outreach refinement

- Rebuilt outreach templates and added per-recipient rate-limiting.

## [1.14.0] — 2026-05-13

### Observability foundation

- New `ops_events` + `cron_runs` tables, plus a server-rendered `/admin/ops` dashboard for cron health, API activity, and recent errors.
- Request-level instrumentation on the public API endpoints with `X-Request-Id` response headers.

## [1.13.3] — 2026-05-13

### Performance — eliminated unnecessary SSR invocations

- Slug variants now redirect to canonical pages at the edge.
- Past-auction URLs return 404 at the edge without invoking server functions.

## [1.13.2] — 2026-05-13

### Public API behind authentication

- All public API endpoints now require an authenticated key.
- Conservative compute resource floors per route family.

## [1.13.1] — 2026-05-13

### Routing fix

- Resolved a Next.js dynamic-segment naming conflict that was preventing profile pages from rendering in production.

## [1.13.0] — 2026-05-13

### Billing-aligned quotas + self-serve upgrades + dev invite system + bugfixes

Multiple cycles of correctness work on the Enterprise stack. Quotas now align with Rebill billing periods (28-day cliff, not calendar month), aggregate per-user across all keys (closes a real revenue-leak bug), expose a self-serve Starter→Growth upgrade flow, and a pre-invite mechanism lets us elevate beta dev users on signup.

#### Quota system rework

- New `getUserCurrentPeriodUsage(userId)` aggregates `request_count` across ALL of a user's active keys within the current 28-day window anchored to `api_tier_activated_at`. Replaces per-key calendar-month counters. Closes a real bug: a user with 5 keys had 5×50K capacity, not 50K.
- `currentPeriod(activatedAt)` computes the active period deterministically without needing Rebill renewal webhooks: `[anchor + N×28d, anchor + (N+1)×28d)`.
- `authenticate()` uses the user-level count; 429 quota_exceeded response now includes `period_start`, `period_end`, `days_until_reset`, and `upgrade_url`.
- Response headers extended: `X-RateLimit-Period-End`, `X-RateLimit-Days-Until-Reset`.
- `/api/account` exposes period info instead of calendar-month resets_on. Includes `upgrade_url` when usage ≥ 80%.
- Cron `/api/cron/quota-alerts` switched to per-USER iteration (one alert per user per period, not per key). Dedup key is the period start ISO date.

#### Self-serve upgrade flow

- `createEnterpriseGrowthLink()` in `lib/rebill.ts` — generic factory for Enterprise plan payment links. Default Growth = ARS 700.000 (~USD 500 al blue), override via `REBILL_ENTERPRISE_GROWTH_AMOUNT`.
- New endpoint `POST /api/enterprise/upgrade?target=growth` — session-gated, returns Rebill checkout URL for Starter→Growth upgrade. Scale stays sales-led (mailto).
- New `UpgradeNudge` component on `/cuenta/api-keys`, visible when usage ≥ 80%. Shimmering gradient CTA (matches Enterprise tier card upgrade buttons), urgency indicator (medio/alto/crítico), days remaining. Self-serve checkout button for Growth; mailto for Scale.
- `EnterpriseTierCTA` component on `/enterprise` renders 5 states per tier: loading, current plan (glowy + pulse animation + "Tu plan actual · Dashboard"), upgrade target (shimmer + "Upgradearme a {Tier}"), downgrade (muted "Plan menor — ya tenés X"), default (existing CTA). One detection per page load, all three tier cards aware.

#### Dev invite system

- New `pending_api_invites` table — pre-approves `api_tier` by email before signup.
- Trigger `zz_redeem_api_invite_on_signup` fires AFTER `handle_new_user_subscription` on `auth.users` insert. Looks up unredeemed invite by email, applies `api_tier`, marks invite redeemed.
- Pre-loaded an external developer for first Starter validation.

#### Bug fixes + ops cleanups

- **Project clone bypass.** The local repo was linked to the wrong Vercel project (`consignatarias` clone) when env vars were initially set. Production serves from `consignatarias-next`. Re-linked + added `API_KEY_PEPPER` to the correct project. Clone is being archived (git disconnected) since it was duplicating builds.
- **`increment_api_usage` RPC** was missing from remote DB despite the original migration declaring it (cause unclear — possibly an MCP apply_migration race condition that dropped the function definition). Re-applied via `api_keys_increment_rpc_fix` migration.
- **Quota math inflation.** `authenticate()` was double-counting today's RPC return value plus the monthly aggregate. Fixed to `usedAfter = used + 1`.
- **Middleware Bearer detection.** Rate-limit middleware was looking for `sk_live_` prefix in `api_key`/`x-api-key` headers, but our Enterprise keys are `cnsg_live_` in the `Authorization: Bearer` header. Result: Enterprise calls were being throttled as anonymous (1 req/min) instead of getting their per-plan quota. Now: if `Authorization: Bearer cnsg_*` is present, middleware bypasses IP rate-limit and the route handler's `authenticate()` takes over with real quota enforcement.
- **Rate-limit message** updated from stale "Actualiza a PRO para 100 req/min" to reflect actual Enterprise tier matrix.
- **API keys client** now surfaces real server errors (HTTP code + body preview) instead of swallowing them as "Error de red".
- **Confidential testimonial removed** from `/enterprise` page (had used anonymized content from a private email, even with anonymization that was inappropriate).
- **Upgrade nudge button** Growth→Scale switched from mailto (didn't always open mail client) to deep-link `/enterprise?upgrade=scale&from=growth#calculadora`.

#### Sitemap additions

- `/el-corredor`, `/el-oraculo` (public landings, monthly priority)
- `/mercado/inmag-dolares` (priority 0.95, daily — the new INMAG-in-USD landing was missing from sitemap)
- `/mercado/arrendamiento`
- `/terminos`, `/privacidad` (priority 0.2, yearly)

#### Schema additions

- `pending_api_invites` (email PK, api_tier, note, redeemed_at, redeemed_user_id)
- `api_tier_activated_at` already existed, now used as the period anchor
- New RPC `redeem_api_invite_on_signup()` + trigger `zz_redeem_api_invite` on auth.users INSERT

#### Known issues — `/consignatarias/[slug]` profile pages hang (still open)

Profile slug pages (`/consignatarias/bressan-y-cia` etc.) hang 25+ seconds in production with no response. Province slugs (`/consignatarias/buenos-aires`), directory page, and all other routes work fine. **Discovered + partially mitigated this release; root cause not fully identified.**

What we tried:
- Merged `[provincia]` + `[slug]` sibling dynamic routes into a single `[slug]` (Next.js doesn't support two dynamic param names at the same path level, evidence in routes-manifest.json showing identical regex). Move correct architecturally but did NOT solve the hang.
- Aligned generateStaticParams across sibling files (page.tsx, opengraph-image.tsx, twitter-image.tsx, verificar/page.tsx) via shared `mergedSlugStaticParams` helper. Next was silently deduping mismatched lists.
- Added `dynamicParams = true` for safety fallback.
- Wrapped every Supabase fetch in the page handler with `Promise.race` timeout (3.5–4.5s each).
- Static-profile fallback when `getConsignatariaProfile` returns null so notFound() can't drop slugs from manifest.

What we did NOT identify yet:
- Why the build only materializes 13 prerendered HTML files for `/consignatarias/[slug]` despite generateStaticParams returning 93 entries (13 provinces + 80 profiles). Province slugs are the 13 that make it through.
- Why the function hangs at request time even after timeouts on every Supabase call. Possible: Supabase client connection deadlock, function maxDuration not enforcing, or Next.js render-pipeline issue with the page's heavy component tree (ConsignatariaProfileClient + MediosPagoSection + VideoGallery client components).

Production impact: 80 consignataria profile URLs return no response. SEO at risk if Google retries multiple times and marks pages dead. **High priority for next session.**

Next debug steps:
1. Reproduce locally with `next start` (production build, not dev) and curl against localhost. If it hangs locally → bug is in our code. If it works locally but breaks on Vercel → infra/edge issue.
2. Strip the page to bare minimum (just `getProfile + display name`) and verify it serves fast. Then re-add features one by one to isolate.
3. If supabase is the culprit, inspect the actual network call (Supabase logs, Vercel function logs with NODE_INSPECTOR).

## [1.12.0] — 2026-05-12

### Lote-level transactional pipeline + Self-serve Enterprise Starter via Rebill

Two features that together close the loop on Enterprise: (1) we now ingest the deepest publicly-available MAG data (per-pesada lote-level transactions across 44 consignatarias × FAENA/INVERNADA), and (2) a brand-new user can self-serve their way to an active Enterprise plan in under 5 minutes — no email back-and-forth.

#### Lote-level scraper pipeline (haciinfo000007)

Each pesada × remitente × categoría within a consignataria's day at MAG. ~88 jobs per remate day (44 consignatarias × 2 tipos), processed at MAG's agreed 1-req/min rate from the GH Actions runner. ~90 minutes per day, idempotent.

- **Schema** (applied to remote):
  - `mag_consignatarias` — master list (mag_id PK, name, slug, active, first/last_seen)
  - `mag_consignataria_sales_lots` — granular rows (pesada, remitente, localidad, provincia, head_count, category, total_kgs, kg_avg, price). Unique key `(date, consig, tipo, pesada, remitente, category)` for idempotent re-runs.
  - `mag_scrape_queue` — job queue with `(date, consig_id, tipo)` unique, status `pending|running|done|failed`, attempts counter, last_error

- **Worker route** `/api/cron/mag-lots-worker` with three actions:
  - `?action=discover&start=N&count=M` — scans an ID window (≤30 at a time to stay under Vercel's maxDuration), extracts name from "CONSIGNATARIO: ID NAME" header, upserts master.
  - `?action=enqueue&date=YYYY-MM-DD` — creates pending jobs for the date × all active consignatarias × {FAENA, INVERNADA}.
  - `?action=process` — pulls ONE pending job, fetches haciinfo000007 with the right params, parses the row table (skipping headers + totals), batch-upserts into `mag_consignataria_sales_lots`, marks the job done.

- **Orchestration via GH Actions** (the runner does the 1-req/min throttling):
  - `mag-lots-discover.yml` — workflow_dispatch, loops 20-ID windows with 5s sleep. ~3 min for IDs 1-200.
  - `mag-lots-pipeline.yml` — Mar/Mié/Vie 16:00 ART, calls enqueue then loops process with 65s sleep until queue empty. Hard cap 200 iterations safety.

- **Public API** `GET /api/lots` — date/range/consignataria/category/tipo/provincia filters, pagination up to 1000 rows/page, max 90-day window. Returns aggregates over the page (cabezas, kgs, weighted avg price). Enterprise-tracked when called with Bearer key.

#### Self-serve Enterprise Starter via Rebill

Cierra el gap de autonomía. Cualquier logged-in user clickea "Contratar Starter ahora" en `/enterprise` → Rebill checkout en ARS (default 139.900, equivalente USD 99 al blue) → webhook flips `api_tier='starter'` automáticamente → welcome email branded → user va a `/cuenta/api-keys` y empieza a operar. Cero intervención humana.

- **`createEnterpriseStarterLink()`** en `lib/rebill.ts` — sigue el patrón de `createUserSubscriptionLink`, metadata.kind=`enterprise_starter_subscription` + api_tier para que el webhook lo rutee correctamente.
- **Webhook handler extendido** (`/api/webhooks/rebill`): branch nueva detecta `kind === 'enterprise_starter_subscription'`, upsertea `api_tier` + `rebill_enterprise_subscription_id`, dispara welcome email. **Preserva el tier de PRO Usuario** si ya existía — un user puede tener PRO Usuario + Enterprise simultáneamente. Branches de cancellation/failure también separadas: cancelar Enterprise solo toca api_tier, no rompe PRO Usuario coexistente.
- **Schema** (applied to remote):
  - `user_subscriptions.rebill_enterprise_subscription_id TEXT` — separado del `rebill_subscription_id` (PRO Usuario), porque un user puede tener ambos
  - `user_subscriptions.api_tier_activated_at / api_tier_cancelled_at` — auditoría
- **POST `/api/enterprise/checkout`** — session-gated, devuelve Rebill payment URL. 401 si no logged-in. 502 si Rebill no responde URL.
- **`EnterpriseStarterButton` component** — auth-aware: anon → "Iniciar sesión para contratar", logged-in sin Enterprise → "Contratar Starter ahora", logged-in con Enterprise → "Ya sos Enterprise · Ir al dashboard". Reads `/api/me` y `/api/account` para discriminar.
- **`/enterprise` page Starter card** — reemplaza mailto por el self-serve button. Growth (USD 500) y Scale (USD 700+) **siguen sales-led** vía mailto, porque cada contrato grande requiere NDA + plan custom.
- **`sendEnterpriseWelcome(to, plan)`** en `lib/email.ts` — HTML brandeado con 3 next-steps: generar key en `/cuenta/api-keys`, guardar en `.env`, primer curl con Bearer. Link directo a docs.

#### Env vars

Opcional override del precio: `REBILL_ENTERPRISE_STARTER_AMOUNT` (default 139900 ARS). Rebill secret key + webhook secret ya estaban configurados desde el flujo PRO Usuario.

#### Pricing alignment

ARS 139.900 ≈ USD 99 al blue $1.413 (mediados may 2026). Si el blue se mueve mucho, ajustás la env. Para Growth y Scale, los pagos cross-border siguen vía transferencia/USDT/Stripe (sales-led, cero cambio en el flow).

**Impact:** la primera línea Enterprise (Starter USD 99) es ahora completamente self-serve. Desde que un desarrollador entra al sitio hasta que tiene su primera API key generada y un curl funcionando, son 4-5 clicks y 3-5 minutos. Antes era 24-48h de email + setup manual. Acompañado por el pipeline lote-level que arranca a llenar la tabla con la data más granular publicada por MAG, este release nos pone al frente del mercado en transparencia + speed-to-value.

## [1.11.0] — 2026-05-12

### Sprint 1+2+3: USD-deflactado, year-over-year, heatmap, calculator, MEMOLA Index

Three sprints in one push. The thesis: MAG publishes the day, we publish the series and the derivatives. This release turns 11 years of raw INMAG into visual + decision tools that MAG itself never builds.

#### Sprint 1 — Marketing pieces (public, SEO bait)

- `/mercado/inmag-dolares` — full-screen landing showing INMAG deflactado por dólar blue. Server-rendered SVG line chart (last 5 years + full history since 2015), big-number panel (hoy, promedio 10y, mínimo, máximo). Title interpolates today's USD value: *"Precio Kilo Vivo Novillo en Dólares Hoy: USD 3.03 | INMAG Histórico"*. FAQ verbatim long-tail: `cuanto vale el novillo en dolares`, `precio kilo vivo en dolares`, `carne en dolares argentina`. SSG with daily revalidate.
- `YearOverYearBlock` — embedded on `/mercado`, overlays last 6 years on the same Jan-Dec axis. Reveals seasonal patterns the daily INMAG hides.
- New table `usd_blue_history` (5.608 días desde 2011, source argentinadatos.com) backfilled via `/api/cron/backfill-usd` (workflow_dispatch `backfill-usd.yml`).
- `/api/cron/scrape-mag-detailed` extended to also fetch today's USD blue from dolarapi → keeps `usd_blue_history` current going forward.

#### Sprint 2 — PRO Usuario decision tools (gated)

- `SeasonalityHeatmap` on `/mercado` — mes × año grid colored by z-score per year (azul = sobre promedio anual, rosa = bajo). Strips inflation noise, reveals the real cycle. PRO-gated via client-side `ProOverlay` (reads `/api/me` to show/hide blur+CTA). Data is still in HTML for SEO.
- `/mercado/vender-ahora` — full calculator page. Server-redirect to `/upgrade` if non-PRO. Client form with 6 categorías + peso vivo input → `/api/vender-ahora` returns: valor cabeza ARS, valor cabeza USD blue, percentil últimos 30 días, percentil último año, mín/máx/promedio 5 años, statistically-reasoned recommendation in plain Spanish.
- The recommendation engine isn't ML — it's rule-based on the joint distribution of `pct30` and `pct365`. Honest tool: "percentil 80+ últimos 30 días con 60+ anual = momento de salida". Disclaimer obligatorio.

#### Sprint 3 — Enterprise differentiation (API)

- `GET /api/index/memola` — composite ponderado por kgs operados sobre las 16 sub-categorías MAG. Fórmula: `Σ(price_avg_i × total_kgs_i) / Σ(total_kgs_i)`. Pondera por mix real de faena, no novillos solos como el INMAG oficial. Params `?days=N` o `?from=&to=`. Devuelve serie + stats (latest/min/max/avg). Hoy responde vacío hasta que `mag_prices_detailed` acumule data (cron Mar/Mié/Vie comenzando esta semana).
- Honors Enterprise auth + quota tracking when called with `Authorization: Bearer`.

#### Infra: chart rendering

- `src/lib/charts/svg.ts` — server-rendered SVG primitives: `lineChartSvg`, `sparklineSvg`, `heatmapSvg`. Zero client JS. Inline content indexable por Google. Estética terminal (zinc-500/sky-400, monospaced labels).
- `src/lib/charts/data.ts` — data helpers (`fetchInmagSeries`, `fetchUsdSeries`, `fetchInmagUsdJoined` con forward-fill, `aggregateMonthly`, `withYearZScores`, `percentileOf`). Usa anon client (RLS public-read), funciona en SSG sin service key.

#### Schema additions

- `usd_blue_history` (date PK, compra, venta, source_url) — public read RLS

#### Migration / data ops applied to remote

- Migration `usd_blue_history` applied via MCP
- Backfill workflow `backfill-usd.yml` ready (workflow_dispatch) — disparalo una vez desde GH Actions UI para sembrar 5.608 días

#### New routes summary

| URL | Tipo | Acceso |
|---|---|---|
| `/mercado/inmag-dolares` | SSG | Público (SEO) |
| `/mercado/vender-ahora` | Dynamic | PRO Usuario only (redirect) |
| `/api/vender-ahora` | API | PRO Usuario (session) |
| `/api/index/memola` | API | Public + Enterprise tracked |
| `/api/cron/backfill-usd` | Cron | CRON_SECRET |

**Impact:** the platform now ships derivatives, not just the wrapper. INMAG en dólares es bait orgánico para Google. Heatmap + calculator son las dos features que justifican PRO Usuario $7.900 (antes el pitch era "medios de pago + descargas", débil). MEMOLA Index es la primera marca propia del data product Enterprise.

## [1.10.1] — 2026-05-12

### MAG Data Deepening — 16 sub-categories + 11 years of INMAG history

The headline INMAG number our existing scraper has been pulling is the tip of what MAG Cañuelas actually publishes. This release ingests the full detail: 16 official sub-categories with weight thresholds (Esp.Joven +430, Regular h430, Conserva Buena/Inferior, MEJ, etc.) and the complete daily INMAG series going back to 2015.

#### New persistent tables (RLS public-read, service-role write)

- `mag_inmag_history` — daily INMAG index series. **2.236 days backfilled** (2015-01-02 → 2026-05-12), **1.690 days with calculated INMAG** (the rest are days where novillo count <300, marked `inmag_calculated=false` per MAG methodology). Average INMAG by year: $18 (2015) → $642 (2023, hyperinflation) → $4.324 (2026 YTD).
- `mag_prices_detailed` — primary key `(date, subcategory)`. Carries `category_group`, `weight_threshold`, `price_{min,max,avg,median}`, `head_count`, `total_amount`, `total_kgs`, `kg_avg` per sub-category per day.

#### Scraping pipeline (additive, not replacing the existing daily scraper)

- `/api/cron/scrape-mag-detailed` — fetches both `haciinfo000502` (16 sub-cat) and `haciinfo000011` (headline INMAG) for today's date, upserts both tables in one invocation. Closes the gap where the JSON-driven scraper kept `market-prices.json` current but never wrote to DB.
- `/api/cron/backfill-inmag` — one-shot endpoint with `from`/`to`/`months` params. Fetches MAG in 6-month windows, throttles 2.5s between windows, upserts. `maxDuration=300s` covers ~12 years.
- GH Actions: `mag-detailed-prices.yml` runs Lun-Vie 15:30 ART (after MAG closes ~14:30 ART). No-op on non-trading days. `backfill-inmag.yml` is `workflow_dispatch`-only — manually triggered when expanding history range.

#### API surfaces

- `GET /api/precios?detallado=true` — returns the 16 sub-categories of the latest scraped date with full breakdown + source attribution to MAG haciinfo000502.
- `GET /api/precios?historico=N` — returns N days of INMAG history (7–3650) + aggregate stats (min/max/avg/count). Source: MAG haciinfo000011.
- Both endpoints honor the existing Enterprise auth + quota tracking when an `Authorization: Bearer` header is present.

#### /api-docs page rewrite

- Authentication section: removed stale `x-api-key` header doc, replaced with `Authorization: Bearer cnsg_live_...` matching the actual Enterprise key format. Links updated to `/cuenta/api-keys` for self-serve.
- Rate limits table replaced: was generic "100 req/min público / 1000 PRO" → now shows actual 4-tier matrix (Público / Starter 30/min / Growth 300/min / Scale 5000/min) with SLA per tier.
- New sections: "Precios detallados (16 sub-categorías)" and "Histórico INMAG (desde 2015)" with literal `curl` examples and sample JSON responses.

#### /enterprise page

- Coverage strip swaps `Fuentes scrapeadas: 8` and `Histórico INMAG: 2022→hoy` for `Sub-categorías MAG: 16` and `Histórico INMAG: 2015→hoy` — more honest about what's actually queryable.
- Starter tier feature list now leads with "INMAG diario + serie histórica completa (desde 2015)" and "16 sub-categorías oficiales MAG con corte por peso".
- Growth tier adds "Lote-level transactional data (próximamente)" — flags the next ingestion target (haciinfo000007).

#### Cron audit map

Six active workflows, no overlap with the new MAG layer:

| ART | Workflow | Scope |
|---|---|---|
| 10:00 Lun | `weekly-newsletter`, `quota-alerts` | Email, alerts |
| 11-19 hourly | `post-remate-outreach` | Auto-email post-remate |
| 14:00 daily | `scrape-auctions` | 8 fuentes → JSON → SSG rebuild |
| 15:30 Lun-Vie | `mag-detailed-prices` (new) | DB persistence MAG |
| 14:00 1º del mes | `el-corredor-publish` | PDF mensual |

The old `scrape-auctions.yml` keeps writing `market-prices.json` (which drives SSG pages like `/mercado`, `/precios/*`). The new `mag-detailed-prices.yml` writes to DB only (which drives the API endpoints). Two distinct write paths, zero duplication.

**Impact:** the API can now answer questions our old "6 generic ratios" couldn't: *"¿Cuánto vale el novillo Esp.Joven +430 hoy vs hace un año?"*, *"¿Qué peso promedio se está faenando este mes?"*, *"Dame el INMAG mes a mes desde 2018"*. Real differentiator vs any competitor that just republishes the headline number.

## [1.10.0] — 2026-05-12

### Three-Product Pricing + Enterprise API + SEO Pivot to Answer-First Snippets

Major release. Three concurrent shifts: (1) disambiguates the two consumer PRO tiers and adds a third Enterprise API product line, (2) rebuilds `/planes` with an audience toggle so productores and consignatarias see only their own pitch, (3) attacks the #1-rank-but-0-CTR SEO problem by making page titles and meta descriptions answer the user's query in the SERP itself — with seven new daily-rebuilt landing pages anchored on live INMAG prices.

#### New product: Enterprise API

Three tiers, billed in USD, gated by a new `user_subscriptions.api_tier` column (independent from `tier` so a user can be both PRO Usuario and Enterprise):

- **Starter** — USD 99/mes — 1.000 req/mes, 1 webhook, full endpoints, SLA 99.5%
- **Growth** — USD 500/mes — 50.000 req/mes, webhooks ilimitados, exports CSV/JSON, reportes semanales PDF+JSON, dashboards, analyst access, SLA 99.8%
- **Scale** — USD 700–7.500/mes via volume slider — 100K → 5M req/mes, multi-seat, ERP/BI integration, white-label opcional, CSM desde 500K req/mes, SLA 99.9%

Pricing anchored on real infra cost (~USD 50/mes at 1M req/mes, mostly Vercel Pro + Supabase Pro), not on speculative competitive value. Calculator at `/enterprise` interpolates price from anchor points with decreasing $/1K req as volume grows.

#### Authentication infrastructure for the API

- `api_keys` table — HMAC-SHA256 hash with server pepper, prefix-only display (`cnsg_live_a1b2…`), per-key environment (`live`/`test`), optional IP whitelist
- `api_usage_daily` table — atomic increment via `increment_api_usage` RPC, monthly quota enforced in `authenticate()` middleware
- `/cuenta/api-keys` dashboard — generate (one-time secret modal with copy + Escape close + focus management + `role="dialog"`), list with usage per key, revoke. Gated to `api_tier !== 'none'`
- `/api/internal/keys` — POST/GET/DELETE, session-authed, max 5 active keys per user
- `/api/precios` — opt-in auth: header present → must be valid + quota OK + tracked; no header → public legacy access. Sets `X-RateLimit-{Plan,Limit,Remaining}` headers
- Weekly cron `/api/cron/quota-alerts` (Mondays 10:00 ART) — sends 80% threshold email once per month per key, tracked via `api_keys.quota_alert_month`. Branded HTML in `sendQuotaAlert()`

#### Audience toggle on `/planes`

Single source of truth replaces the previous consignataria-only pitch. Toggle state lives in URL (`?audience=productor|consignataria`) so links from across the site can deep-link the right audience and `MobileStickyCTA` can read the same state.

- **Productor view (default)** — Free + PRO Usuario ARS $7.900/mes + Enterprise card. CTA → `/upgrade` (Rebill). Pitch focused on observatorio access.
- **Consignataria view** — Free directorio + PRO Consignataria ARS $45.000/mes + Enterprise card. Existing flow with `pln_f644261ffe68462497eeb78d4363f377`. Newsletter preview + "Why PRO" benefits only shown in this view.
- `MobileStickyCTA` is audience-aware — productor (sky #38bdf8, $7.900, `/api/subscribe/checkout`) vs consignataria (amber #fbbf24, $45.000, `/api/subscribe`). Hides automatically if the user already has the corresponding tier.

#### SEO: answer-first titles + 7 new landing pages

Audit found multiple high-volume queries ranking #1 with **0 CTR** because titles/descriptions didn't carry the answer. Examples: `kilo de novillo`, `precio kilo vivo novillo`, `cuanto esta el kilo vivo de novillo`, `hacienda en pie`, `carnes pampeanas cuit`.

- `/mercado` title and description now interpolate live INMAG + category prices at build time: `Precio Kilo Vivo Novillo Hoy: $4.428 (INMAG 2026-05-10) | Consignatarias.com.ar`. FAQ uses verbatim Google Search Console query strings.
- `/overview` title carries INMAG + change percentage
- `/frigorificos/[cuit]` title and description lead with CUIT and SENASA matrícula so brand+CUIT queries become self-answering snippets
- **New** `/precios/[categoria]` — six daily-rebuilt SSG pages (novillos, novillitos, vaquillonas, vacas, toros, terneros) with Product schema (`Offer.price` in ARS), Article schema (`datePublished`/`dateModified` for "Updated DD/MM" SERP badge), FAQ schema with verbatim GSC queries, big-number panels and per-cabeza calculations
- **New** `/precios/hacienda-en-pie` — hub page with all categories in one table, INMAG anchor, FAQ targeting `hacienda en pie` / `kg novillo` / `kilo de novillo` queries
- Sitemap: 7 new URLs with `priority: 0.9–0.95`, `changeFrequency: daily`

#### New product: Reports for PRO Usuario (and Enterprise)

PRO Usuario was promising "descargas premium" but had no actual reports page. Built it.

- `user_report_downloads` table — granular tracking, RLS owner-read, RPCs `get_user_report_stats` and `record_report_download`
- `/cuenta/reportes` — catalog from `src/lib/data/reports.json`, per-user stats (download count, last downloaded), CTA flips to "Descargar de nuevo" once consumed
- `/api/reportes/[slug]/download` — auth + tier gate (PRO Usuario OR any Enterprise tier), atomic count increment, 302 to file
- 4 placeholder reports shipped in `public/reports/` (El Corredor abr+mar, Oráculo Q1, archivo INMAG zip) — replace with real PDFs without code changes

#### Coherence fixes across the site

Audit found 23 incoherencies after the product split. Critical fixes:

- All consignataria-facing CTAs append `?audience=consignataria` (ConsignatariaProfileClient, DashboardClient ×2, homepage PRO section)
- Login redirects normalized to `?next=` everywhere (was a mix of `?redirect=` and `?next=`) and URL-encoded (was breaking when target contained `?`)
- `/auth/login` broken refs in FollowButton + mi-cuenta/favoritos rewritten to `/login`
- `/newsletter` href in RematesClient → `/alertas`
- FeatureGate default fallback rewritten to be audience-agnostic (was consignataria-only copy)
- Founder-pricing theatre stripped — `$65.000 luego` references removed from FounderSpotsRemaining + DashboardClient (the escalation was never going to ship)
- `analytics.trackCheckoutStart` differentiates `PRO_USER` (7900) from `PRO_CONSIGNATARIA` (45000)
- `/cuenta` now shows a Consignataria card when user has claimed an entity, with its current subscription_tier

#### Tech + UX polish

- `src/lib/platform-stats.ts` — single source of truth for headline counts (remates / consignatarias / frigoríficos / provincias) derived from JSON at import time. Eliminates the prior 82/74/392/366/12/14 drift across `/layout`, `/enterprise`, `PlatformStats`, FAQ strings.
- `PlanesToggle` mobile labels shortened (`Productor` / `Consignataria` instead of full phrases) below sm breakpoint, with `flex-wrap` so they don't overflow on <375px screens
- `.safe-area-inset-bottom` CSS utility added to `globals.css` (was referenced but undefined)
- Modal a11y in `ApiKeysClient`: `role="dialog"`, `aria-modal`, `aria-labelledby`, `<label htmlFor>`, Escape closes
- New legal stubs `/terminos` + `/privacidad` (login screen was 404-ing on these)
- `text-zinc-600 text-xxs` → `text-zinc-500 text-xxs` in new files for WCAG AA contrast

#### Database migrations

Applied to remote in this release:

- `20260511_user_subscriptions.sql` — was in repo but never applied; required by the entire PRO Usuario flow. Triggers backfill all existing `auth.users`
- `20260512_api_keys.sql` — keys + usage table + `increment_api_usage` RPC + RLS
- `20260512_api_tier_entitlement.sql` — adds `api_tier` column with CHECK constraint
- `20260512_user_report_downloads.sql` — tracking table + 2 RPCs
- `20260512_api_keys_quota_alert.sql` — adds `quota_alert_month` for cron dedup

#### Env

- `API_KEY_PEPPER` — required for HMAC-SHA256 of API key secrets. Provisioned in Vercel Production + Development. Preview env had to be set via dashboard (CLI 50.39.0 bug with non-interactive `vercel env add NAME preview`)

**Impact:** the pricing page no longer presents a single confusing PRO to all visitors; SEO surfaces should start converting #1 rankings into clicks once Google recrawls (typically 1–2 weeks); Enterprise can be sold with a real product page, real API, real onboarding, and real billing — not just a contact form.

## [1.9.13] — 2026-05-08

### Fix: Daily Rebuild Guarantee + Scraper Hardening

The auction calendar and INMAG page silently went stale for ~28 days. Two root causes compounded: (1) `scrape-auctions.yml` had been switched to **weekly** + the `Check for changes` step skipped the commit when the scraper produced no diff, so quiet days (no MAG publish, weekends, holidays) yielded no rebuild; (2) ~13 pages snapshot `new Date()` at SSG build time, so without rebuilds every "today/tomorrow" filter froze. `/remates/manana` was showing **26-Apr** instead of today+1.

#### Scraper workflow (`.github/workflows/scrape-auctions.yml`)
- **Cron:** weekly Monday → daily 7-days at 17:00 UTC (14:00 ART, MAG closing time)
- **Build trigger file:** every run writes `src/lib/data/last-build-trigger.json` with timestamp + GitHub run id. Guarantees a commit even on quiet days, which guarantees a daily Vercel rebuild
- **Honest commit messages:** `data: update auctions (N) + match videos` for real data updates, `ci: daily rebuild trigger` when only the trigger file changed — keeps the git log readable
- `actions/checkout@v4` → `@v5`; `setup-node` pinned to `@v4` (TODO: bump after closing pnpm-lock vs npm; Node 20 deprecation deadline 2026-06-02)

#### INMAG backfill (11/04 → 06/05)
9 trading days missing from `market-prices.json` (last point was 10/04 = $4,247.31). Series now extends through 06/05 = $4,242.23 (336 points total).
- **Period average:** $4,255/kg vivo
- **Range:** $4,067 (15/04) → $4,419 (24/04)
- **Net change:** ~flat (-0.12%)
- **Volume:** 76,036 cabezas across 9 trading days (~8.4k/day)

#### API
- `/api/health`: removed `runtime = 'edge'`. Vercel is deprecating Edge Functions in favor of Fluid Compute (same regions, same price, full Node.js APIs, fewer compatibility issues)

#### Cleanup (no functional change)
- Deleted `scripts/fetch-inmag-{daily,complete}.mjs`. Both pointed at `haciinfo000013` with deprecated form params (`txtFechaDesde/Hasta` — MAG renamed to `txtFechaIni/Fin`) and the endpoint actually returns "Índice Arrendamiento", not the canonical INMAG. The production scraper (`scripts/scrape-auctions.mjs`) uses `haciinfo000011` correctly and was never affected

**Impact:** date-sensitive static pages (`/remates/manana`, `/remates/hoy`, every `>= today` filter in directories, profile "upcoming" counts) refresh daily. The 26-Apr-style staleness cannot recur as long as the daily cron runs successfully.

## [1.9.12] — 2026-04-11

### YouTube Channel Expansion + Improved Video Matching

Major expansion of live streaming coverage with 9 new YouTube channels mapped and improved slug matching algorithm.

#### New YouTube Channels (24 total, was 15)
- **Canal Rural** — Aggregator channel (150K subs) that streams many consignatarias
- **Ganadera Salliquelo SA** — Direct channel
- **Casa Usandizaga S.A** — Direct channel
- **HK AGRO SRL** — Direct channel
- **Idercor Remates** — Corrientes region
- **Ildarraz Hnos. S.A.** — Direct channel
- **Carlos J. Lanser S.A.** — Direct channel
- **Néstor Hugo Fuentes S.A.** — La Pampa region
- **HRE Consignaciones S.R.L** — Direct channel

#### Improved Video Matching (`match-youtube-videos.ts`)
- **Slug aliases** — Manual mappings for common mismatches (AFA, UMC, Ferias Rauch)
- **Enhanced normalization** — Handles `-srl`, `-sa`, `-scl`, `-ltda`, `-soc-coop-lt` suffixes
- **Fuzzy matching** — Partial slug matches for edge cases
- **Result:** 3x more channels matched on daily scrape runs

#### Data Update
- **386 remates** across 14 provinces
- **81 consignatarias** in directory
- **INMAG:** $4,247.31/kg (April 10 data)

**Impact:** More live auctions will be automatically linked when consignatarias schedule YouTube streams. The `/remates/en-vivo` page now has broader coverage.

## [1.9.11] — 2026-04-10

### En Vivo Focus + Market Decision Infrastructure

Strong focus on live streaming auctions across the entire platform, plus strategic architecture for evolving into a market decision infrastructure.

#### Homepage En Vivo Integration
- **En Vivo in navbar** — Red pulsing indicator with live count, always visible
- **En Vivo stat card** — First position in stats strip with gradient red styling
- **En Vivo CTA button** — Hero section shows "🔴 X en vivo" when streams available
- **En Vivo quick nav** — Prominent red button with count badge in navigation

#### Remates Page Enhancement
- **EN VIVO toggle filter** — Red button next to period tabs (HOY/PROXIMOS/PASADOS)
- **LIVE NOW banner** — Appears when streams happening today, shows consignataria names and times
- **En Vivo in stats strip** — Clickable count that toggles the filter
- **Filter pill display** — Shows active "En Vivo" filter with pulsing indicator

#### New Pages
- **`/remates/en-vivo`** — Dedicated page for auctions with YouTube streaming
  - YouTube thumbnails with play button overlay
  - Live badges (🔴 EN VIVO) for today's remates
  - Grouped by date with prominent visual hierarchy
  - Stats bar showing stream count
  - Mobile responsive card layout
  - SEO optimized for "remates ganaderos en vivo", "remates online"

- **`/mercado/arrendamiento`** — Land lease index page
  - Current INMAG value prominently displayed ($4,329.89/kg)
  - Live calculation example (500 ha × 8 kg/ha = ~$17.3M/month)
  - 90-day interactive price chart
  - 12-month averages table
  - FAQ with FAQPage schema
  - SEO optimized for "índice novillo arrendamiento"

#### Strategic Documentation
- **`docs/MARKET-DECISION-INFRASTRUCTURE.md`** — Complete architecture for evolving from data platform to decision infrastructure:
  - Phase 1: Statefulness (follows, personalized feed, history)
  - Phase 2: Intelligent alerts (multi-channel, granular triggers)
  - Phase 3: Dynamic rankings (leaderboards, competition metrics)
  - Phase 4: Comparatives (consignatarias, remates side-by-side)
  - Phase 5: Direct actions (structured contact, lead tracking)
  - Phase 6: Watchlists & portfolios (persistent user state)
  - Phase 7: Network effects (data gravity, feedback loops)
  - Phase 8: Operational standard (API, embeds, ecosystem lock-in)

#### Technical
- Analytics tracking for `en_vivo` filter usage
- Build optimized: 0 lint errors, 0 type errors

**Thesis:** The platform is transitioning from information provider to decision infrastructure — users don't just access information, they make decisions inside the platform.

## [1.9.10] — 2026-04-07

### Frigorífico Monetization (Movement 4)

The `/frigorificos` directory is the #1 traffic page (241 views Q1) but generated $0. This release adds monetization hooks.

#### Claim CTA Enhancement
- **Prominent claim box** on unclaimed frigorífico pages with amber styling
- Clear value proposition: "Reclamá gratis y actualizá tu información"
- Benefit list: verified badge, contact info visible, receive buyer inquiries

#### Lead Generation
- **"Consultar este frigorífico"** email form for unclaimed profiles without contact info
- Routes inquiries to agro@memola.com.ar for manual forwarding
- Creates lead pipeline for outreach

#### PRO Upsell for Verified
- **"Frigorífico Destacado"** tier at $30.000/mes shown to verified frigoríficos
- Benefits: Priority in province search, gold badge, newsletter promotion
- Contact CTA for enterprise sales

**Revenue model:**
- Free: Claim profile, add contact info
- Destacado ($30K/mes): Priority placement, newsletter, badge

## [1.9.9] — 2026-04-07

### Pricing Page Reframe (Movement 6)

Psychological pricing optimization to reduce sticker shock and improve conversion.

#### Price Reframe
- **Primary display:** "$1.500/día" instead of "$45.000/mes" (feels 30x cheaper)
- **Secondary:** Monthly price shown in smaller text with "Sin permanencia"

#### Price Anchoring
- Added comparison box: "Aviso diario: $200.000 · Cartel ruta: $150.000/mes"
- Reframe: "Tu remate llega a +500 productores por menos que un café por día"

#### ROI Enhancement
- Stronger FAQ answer: "Un solo comprador nuevo te devuelve la inversión del año entero"
- Added: "Un novillo vendido a mejor precio paga 10 años de PRO"

**Psychology applied:**
- Daily pricing reduces perceived commitment
- Anchoring against expensive alternatives makes PRO feel like a bargain
- Concrete ROI examples make value tangible

## [1.9.8] — 2026-04-07

### Points System Completion (Movement 2)

The gamification system is now fully operational. Users can earn points by completing profile actions and redeem 4,500 points for 1 month of PRO free.

#### Database Schema
- `point_redemptions` table — tracks user redemptions (one per user)
- `point_transactions` table — audit trail of point changes
- RLS policies for user-owned data access

#### API Endpoint
- `POST /api/redeem-points` — validates points, checks eligibility, activates PRO
- Creates subscription record with 1-month expiration
- Logs transaction for audit trail

#### Dashboard Integration
- `ProfileProgressTracker` now has functional "Canjear mes PRO gratis" button
- Error handling for insufficient points or already-redeemed state
- Loading state during redemption process
- Automatic page refresh on successful redemption

#### Point Values (unchanged)
| Action | Points |
|--------|--------|
| CUIT verificado | 300 |
| Teléfono | 200 |
| Email | 200 |
| WhatsApp | 200 |
| Sitio web | 200 |
| Descripción | 300 |
| Logo | 400 |
| DT-e subida (×3 max) | 500 each |
| Primer remate | 800 |
| Resultado de remate | 500 |
| Bonus: perfil completo | 300 |
| **Total possible** | **5,500** |
| **PRO threshold** | **4,500** |

**SQL Migration:** `migrations/005_points_redemption.sql`

## [1.9.7] — 2026-04-07

### Conversion Optimization Sprint — Form Recovery & PRO Copy Rewrite

Based on Q1 analytics diagnostic showing 91% form abandonment and 1.1% PRO prompt CTR, this release implements the first two high-impact movements from the conversion optimization plan.

#### Form Abandonment Recovery System
- **Email capture on blur** — captures email before form submit for recovery campaigns
- New `/api/form-abandonment` endpoint (fire-and-forget, non-blocking)
- DB schema: `form_abandonment` table with email, slug, form_type, timestamps
- Applied to both `ClaimForm.tsx` and `FrigorificoClaimForm.tsx`
- **Impact:** Previously lost 11 of 12 form starters. Now recoverable via email campaigns.

#### Form UX Clarity
- All optional fields now labeled "(opcional)" — reduces perceived effort
- Helper text under email: "Te enviaremos un enlace para acceder"
- Clearer value proposition in form copy

#### PRO Prompt Copy Rewrite (Movement 1)
- **CTA change:** "Activar PRO" → "Ver cómo funciona →" (lower commitment)
- **Price removed from prompt** — moved to /planes page (reduces sticker shock)
- **New reassurance:** "Sin permanencia · Cancelá cuando quieras"
- **Benefit-first copy** across all 5 contexts:

| Context | Before | After |
|---------|--------|-------|
| comparar | "Compará hasta 5 consignatarias" | "Tu remate llega a +500 productores cada semana. Destacalo." |
| calculadora | "Guardá tus cálculos y accedé al historial" | "Productores calculan precios acá. Tu remate al lado de su resultado." |
| exportar | "Accedé a datos históricos y formatos API" | "Datos completos para decidir mejor. Sin límites de exportación." |
| inmag | "Mostrá tus remates a +5000 usuarios" | "Productores revisan precios acá antes de vender. Que vean tus remates." |
| remate-detail | "Recibí alertas para remates de este tipo" | "No te pierdas remates como este. Alertas en tu email." |

- **Expected impact:** CTR from 1.1% → 5-8% (benchmark for contextual B2B prompts)

#### Build Fix
- `/frigorificos/verificar` marked as `force-dynamic` to fix Next.js 15 static generation error with `useSearchParams()`

## [1.9.6] — 2026-04-04

### Middleware Scope Fix — Eliminate Unnecessary Function Invocations

> fix: scope middleware matcher to auth/API routes only — public pages served from CDN with zero compute

**Problem:** Middleware was running on *every* page request (broad negative-lookahead matcher), creating a Supabase `auth.getUser()` call even for anonymous visitors on fully static pages like `/remates/buenos-aires`. This caused 100% Fluid Compute usage across all routes and unnecessary costs.

**Fix:** Restricted middleware matcher to only the 6 route prefixes that actually need auth or rate limiting:
- `/api/*` — rate limiting + auth
- `/admin/*` — auth
- `/dashboard/*` — auth
- `/login/*` — auth session
- `/mi-cuenta/*` — auth
- `/auth/*` — auth callbacks

**Impact:** All public/static routes (`/remates/*`, `/consignatarias/*`, `/frigorificos`, `/`, `/overview`, `/mercado`, etc.) now serve directly from CDN edge cache with zero function invocations. ~200+ invocations/day eliminated.

## [1.9.5] — 2026-03-20

### Homepage Conversion Optimization & Supply Chain Intelligence

Major platform update introducing instant value delivery, user lock-in mechanisms, and differentiated supply chain data.

#### Valuation Widget (Instant Aha Moment)
- **Real-time livestock calculator** on homepage using live INMAG prices
- 6 cattle categories with province-specific weight averages
- Instant value display: $/kg × avg weight × head count
- Price change indicator (% vs previous week)
- Email capture integration for price alerts
- Conversion funnel: anonymous visitor → qualified lead in <10 seconds

#### Homepage Quick Navigation
- **17 new internal links** from homepage to deep content
- Time-based filtering: Today / Tomorrow / This Week / Historical
- Type-based filtering: Invernada / Cría / General / Especial / Reproductores
- Market shortcuts: INMAG / Prices by Category / Frigoríficos / Directory
- Province quick links on auction preview cards

#### Clickable Stats Strip
- All 4 KPI cards now route to relevant sections
- INMAG → /mercado/inmag (price history)
- Auctions → /remates (calendar)
- Plants → /frigorificos (database)
- USD Blue → /mercado (macro context)

#### Watchlist Teaser (Lock-in Mechanism)
- Visual preview of favorites functionality
- Dual CTA: Create Watchlist + Explore Consignatarias
- Pre-registration value demonstration
- Mobile-responsive card layout

#### PRO Section Enhancement
- **3 new feature cards**: Video Catalogs, Points System, Profile Analytics
- Dual conversion path: "Claim free profile" + "View PRO plans"
- 8 total feature cards (was 5)
- Clear value differentiation between free and PRO tiers

#### Hero CTA Optimization
- Dynamic auction count in primary CTA ("Ver X remates esta semana")
- Secondary CTA targets consignataria funnel ("Buscar mi consignataria")
- Reduced cognitive load with specific vs generic copy

### Remitente Network Display (Supply Chain Intelligence)

First-to-market feature exposing producer-level livestock movement data.

#### Remitentes Page (`/consignatarias/[slug]/remitentes`)
- Full remitente list grouped by locality (partido/departamento)
- Province badge indicators
- Head count aggregation per establishment
- Responsive table with search/filter
- Historical data visualization

#### Enhanced MAG Panel
- Renamed to "RED DE REMITENTES" for clarity
- Locality count indicator
- "View all" navigation to full remitentes page
- Integrated with existing profile layout

#### Competitive Differentiation
- **Only platform in Argentina** surfacing producer-level supply chain data
- Data sourced from MAG haciinfo000006 (public records)
- Enables buyer intelligence: which ranches supply which consignatarias
- Enables producer intelligence: which consignatarias serve my region

### SEO Infrastructure

#### New Landing Pages
- `/remates/anteriores` — Historical auctions archive
- `/remates/mes/[mes]` — 12 monthly landing pages for seasonal queries
- FAQ schema on `/mercado` page (4 market-related FAQs)

#### Performance Optimizations
- Dynamic import for jsPDF: 134KB → 6KB client bundle (95% reduction)
- Tesseract.js lazy loading: -3-8MB initial bundle
- Offer + PriceSpecification schema on market pages

### Database Migrations (Queued)

#### Points System Schema
```sql
ALTER TABLE consignatarias ADD COLUMN onboarding_points INTEGER DEFAULT 0;
-- Point transactions table with RLS policies
-- award_points() function with duplicate prevention
-- redeem_points_for_pro() function for 4500pts → 1 month PRO
```

#### Watchlist/Favorites Schema
```sql
CREATE TABLE user_favorites (
  user_id UUID REFERENCES auth.users(id),
  consignataria_slug TEXT NOT NULL,
  notify_new_remate BOOLEAN DEFAULT false,
  UNIQUE(user_id, consignataria_slug)
);
-- RLS policies for user-owned data
```

### Technical Metrics

| Metric | Before | After |
|--------|--------|-------|
| Homepage internal links | ~10 | 40+ |
| Homepage feature cards | 5 | 8 |
| Homepage CTAs | 2 | 6 |
| Sitemap URLs | 1,103 | 1,116+ |
| Client bundle (PDF) | 134KB | 6KB |

## [1.9.4] — 2026-03-20

### Navigation Unification (BATTLE #3 Day 5)

Improved navigation flow between dashboard and DT-e management.

#### Changes
- **Main Nav**: Added "MIS GUÍAS" link to terminal layout navigation bar
- **Dashboard Quick Actions**: Added "📄 Mis Guías DT-e" button in ACCIONES RÁPIDAS section
- **Breadcrumb**: /mi-cuenta/guias now shows "← Volver a Mi Panel" breadcrumb navigation
- **Bidirectional Flow**: Users can now navigate seamlessly between dashboard and guias

This completes BATTLE #3 (Onboarding & Dashboard UX) at the frontend level. Only pending: database schema for points redemption.

## [1.9.3] — 2026-03-20

### Onboarding & Dashboard UX Overhaul

Complete redesign of the new user experience and empty states across the platform.

#### Points System (Gamification)
- **Point Values**: 10 pts = 1 peso, 4500 pts = 1 month PRO free
- **ProfileProgressTracker**: Visual progress bar with percentage toward free PRO month
- **Action Suggestions**: Clickable next steps that route to relevant dashboard tabs
- **Point Breakdown**: Expandable view showing all earning opportunities
- **Redemption Flow**: Early adopter badge + PRO activation (pending: DB + webhook)

#### Claim Flow Improvements
- **CUIT Validation**: Real-time validation using Argentina's modulo 11 algorithm with visual ✓/✗ feedback
- **Success State**: Clear post-submission guidance with email instructions and spam folder reminder
- **Error Recovery**: 409 conflict now shows login link instead of dead-end message

#### Empty Dashboard Wizard
- New users now see a 3-step "Getting Started" guide instead of blank screen
- Step 1 (active): Verify your profile with clear CTAs
- Step 2-3 (greyed): Complete information, Publish auctions
- Footer explains benefits of verified profile

#### Empty States Redesign
Unified empty state pattern across all listing pages:
- **Remates**: Calendar icon + filter clear + newsletter signup CTA
- **Consignatarias Directory**: Search icon + dynamic query message + clear button
- **Frigoríficos Table**: Building icon + clear all filters button
- **Comparar**: Chart icon + directional guidance to sidebar
- **Dashboard Resultados**: Analytics icon + benefits grid (prices, trends, comparisons)

#### Other Improvements
- Admin dashboard: Loading spinner and retry button on error
- WelcomeChecklist: Button now scrolls to edit section properly
- Copy improvements throughout onboarding flow

## [1.9.2] — 2026-03-19

### DTE Period Comparison

Analytics feature allowing users to compare their DTE (livestock movement) activity across time periods.

#### Features
- Compare month vs month, quarter vs quarter, or year vs year
- Visual change indicators with +/-% and color coding
- Category breakdown showing side-by-side livestock types
- Natural language insights ("Your February was +45% vs January")
- Collapsible UI to reduce noise for new users

#### Purpose
Creates user investment in accumulated data — seeing historical trends encourages continued platform usage.

## [1.9.1] — 2026-03-19

### Internal Linking & Conversion Optimization

#### SEO Improvements
- Cross-links between consignataria profiles
- City quick-links on province pages
- City-to-province navigation breadcrumbs

#### Conversion Features
- Dynamic founder spots scarcity counter
- DTE data export (CSV)
- WhatsApp share analytics tracking

## [1.9.0] — 2026-03-18

### Price Oracle & MAG Integration

#### Market Data
- Real-time INMAG index integration ($/kg live weight)
- 6 cattle category prices from Mercado Agroganadero
- Price display on consignataria profiles with MAG data

#### Onboarding Stack
- Complete activation funnel: Welcome → DT-e upload → PRO conversion
- Profile completion checklist with progress tracking
- Onboarding prompts for first-time users

#### SEO Landing Pages
- `/remates/hoy` — Today's auctions
- `/remates/manana` — Tomorrow's auctions
- Full PRO conversion tracking funnel

## [1.7.2] — 2026-03-16

### Post-Remate Outreach System

Automated email outreach to consignatarias after their auctions to collect official results.

#### Features
- Automatic detection of completed auctions (+3-5h after scheduled time)
- Professional email requesting price averages and head counts
- 83% email coverage (71 of 86 consignatarias)
- Outreach log to prevent duplicate emails

## [1.7.1] — 2026-03-15

### SEO Expansion & Dynamic OG Images

#### Province + Type Combo Pages
- 35 new landing pages combining province and auction type
- Example: `/remates/buenos-aires/invernada`

#### Dynamic OG Images
- Auto-generated social share images for consignataria profiles
- Modern card design with logo, stats, and branding

#### External Resources
- Curated links section on consignataria profiles
- Links to official websites, social media, catalogs

## [1.7.0] — 2026-03-15

### Video Catalogs

Automated YouTube integration linking auction livestreams to consignataria profiles.

#### Features
- 15 YouTube channels mapped with resolved channel IDs
- Automated video matching based on auction date and location
- VideoGallery component with modal player
- Featured video badges for highlighted content
- ~14,500 combined subscriber reach

#### Technical
- Daily video matcher runs in GitHub Actions
- VideoObject schema for SEO
- Lazy loading for performance

## [1.5.0] — 2026-03-14

### Email Marketing Automation

#### Newsletter System
- Weekly newsletter with upcoming auctions summary
- PRO auctions highlighted with special treatment
- Province/type filtering (foundation for alerts)

#### Transactional Emails
- Resend integration with verified domain
- Terminal-style HTML templates
- Pre-auction reminders (daily cron)

## [1.3.0] — 2026-03-14

### API Completion

#### New Endpoints (20 total)
- Consignataria ranking by auction count
- PDF report generation
- Full OpenAPI spec at `/api/openapi.json`

#### B2B SEO
- Dataset schema markup
- API documentation page at `/api-docs`

## [1.2.0] — 2026-03-13

### Lead Magnets & Tools

#### 5 Free Tools (`/herramientas`)
- Livestock calculator (estimate lot value)
- Auction calendar (weekly/monthly view)
- Weekly market report (PDF download)
- Price comparator (by category and date)
- Data export (CSV/JSON)

#### Glossary Expansion
- 38 livestock industry terms
- DefinedTermSet schema for AI search

## [1.1.0] — 2026-03-12

### Subasto API Launch

Public REST API for Argentina's cattle market.

#### 11 Initial Endpoints
- Upcoming auctions, today's auctions, statistics
- Full-text search with filters
- Calendar view, highlighted auctions
- Market prices, health checks

#### Integration Features
- Webhook registration
- Persistent alert subscriptions
- Rate limiting for free tier

## [1.0.0] — 2026-03-10

### Platform Launch

Full-featured cattle auction directory and market intelligence platform.

#### Core Features
- 385 auctions from 77 consignatarias
- 364 frigoríficos from SENASA registry
- Daily market prices (INMAG, USD, corn)
- 10 province landing pages

#### User Features
- Profile verification (trust-first, auto-approve)
- Owner dashboard with auction CRUD
- Rebill payment integration for PRO tier
- Magic link authentication

#### Technical
- Next.js 15 with SSG (552 static pages)
- Supabase PostgreSQL (10 tables)
- Daily scraper (9 sources via GitHub Actions)
- Full JSON-LD schema coverage

## [0.9.x] — 2026-03-09 to 2026-03-10

### Pre-Launch Development

- 0.9.9: AI SEO (robots.txt, FAQ schema, glossary)
- 0.9.8: Logo upload, data quality page, monthly metrics
- 0.9.7: Trust-first onboarding, auction CRUD
- 0.9.5: SaaS foundation (Rebill, DAL, analytics)
- 0.9.2: Frigorifico detail pages, auction results
- 0.9.1: FrigoConnect (claims + 126 enriched profiles)
- 0.9.0: SEO overhaul (homepage, provinces, E-E-A-T)

## [0.8.x] — 2026-03-09

### Verification System

- 0.8.3: Province accuracy fix (CITY_PROVINCE_MAP)
- 0.8.1: Supabase integration, claims system, admin dashboard

## [0.7.0] — 2026-03-08

### SEO Foundation

- JSON-LD structured data (Organization, Event, LocalBusiness)
- Dynamic sitemap generation
- Open Graph and Twitter Card meta tags
- 9th scraper source added

## [0.6.0] — 2026-03-07

### Terminal Redesign

- New visual language with glass panels
- Dark theme with accent colors
- Consistent typography and spacing

## [0.5.0] — 2026-03-07

### Consignataria Profiles

- 70 static profile pages with canonical slug system
- Calendar heatmap and type distribution charts
- Google Analytics 4 integration

## [0.4.0] — 2026-03-06

### Monetization Foundation

- PRO auction system with visual treatment
- Amber/gold highlighting for featured listings

## [0.3.0] — 2026-02-26

### Automation

- Daily scraper via GitHub Actions
- Live market data integration
- Platform identity established

## [0.2.0] — 2026-02-26

### Data Expansion

- 277 auctions from 15+ sources
- Multi-source data normalization

## [0.1.0] — 2026-02-26

### Genesis

- Initial commit with 92 auctions
- 364 frigoríficos from SENASA
- Basic dashboard structure

## [0.0.0] — 2026-02-26

### Project Start

- `npx create-next-app`
- Data collection began
- Architecture decisions made

---

*Built by Memola Medios SAS. One human, one AI, 22 days.*
