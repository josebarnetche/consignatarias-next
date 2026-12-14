/* eslint-disable jsx-a11y/alt-text -- <Image> de @react-pdf no es un <img>: no tiene alt; el PDF lleva título y textos. */
/**
 * La presentación de PRO Consignataria en PDF. Rehecha el 14-12-2026 con el producto
 * nuevo: dos hojas por mes con la marca de la firma (lib/pro-consignataria).
 *
 * Se arma en el servidor con @react-pdf/renderer, Inter embebida, en A4 apaisado o 16:9.
 * Es el archivo que se adjunta al mail que pide la firma y el que baja "Descargar PDF".
 * Los números y los remates son los de la firma; el dibujo de las dos hojas no lleva
 * precios y lo dice, para que nadie lo lea como una edición real.
 */
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { Document, Page, View, Text, Image, Svg, Path, Rect, Link, Font, StyleSheet } from '@react-pdf/renderer'
import { ISO_RING } from '@/lib/og/brand'
import {
  CONDICION_PRO_CONSIGNATARIA,
  CONTACTO_PRO_CONSIGNATARIA,
  PRECIO_PRO_CONSIGNATARIA,
  PRO_CONSIGNATARIA,
  enlaceMuestraPro,
} from '@/lib/pro-consignataria'
import type { DatosFirma } from '@/lib/propuesta/datos'

const FUENTES = path.join(process.cwd(), 'src/fonts')
Font.register({
  family: 'Inter',
  fonts: [
    { src: path.join(FUENTES, 'Inter-400.woff'), fontWeight: 400 },
    { src: path.join(FUENTES, 'Inter-500.woff'), fontWeight: 500 },
    { src: path.join(FUENTES, 'Inter-600.woff'), fontWeight: 600 },
    { src: path.join(FUENTES, 'Inter-700.woff'), fontWeight: 700 },
  ],
})
// Sin cortes de palabra con guión: en una diapositiva se lee peor que un renglón corto.
Font.registerHyphenationCallback((w) => [w])

/* Paleta de papel (ver lib/pdf/estilo-impreso.ts): fondo blanco, color en texto y
   líneas finas, rellenos casi blancos. El acento es el azul del tema claro del sitio. */
const C = {
  tinta: '#111827',
  texto: '#374151',
  gris: '#6b7280',
  linea: '#e5e7eb',
  papel: '#f8fafc',
  acento: '#1d4ed8',
  acentoSuave: '#eff6ff',
}

const s = StyleSheet.create({
  page: { fontFamily: 'Inter', backgroundColor: '#ffffff', paddingTop: 40, paddingBottom: 46, paddingHorizontal: 48, color: C.texto, fontSize: 10 },
  pie: { position: 'absolute', bottom: 20, left: 48, right: 48, flexDirection: 'row', justifyContent: 'space-between', fontSize: 7.5, color: C.gris, borderTopWidth: 0.5, borderTopColor: C.linea, paddingTop: 6 },
  kicker: { fontSize: 8.5, fontWeight: 600, color: C.acento, letterSpacing: 0.6, textTransform: 'uppercase', marginBottom: 6 },
  h1: { fontSize: 30, fontWeight: 700, color: C.tinta, lineHeight: 1.15 },
  h2: { fontSize: 21, fontWeight: 700, color: C.tinta, lineHeight: 1.2, marginBottom: 10 },
  p: { fontSize: 10.5, lineHeight: 1.55, color: C.texto },
  chico: { fontSize: 8, color: C.gris, lineHeight: 1.4 },
})

const n = (x: number) => x.toLocaleString('es-AR')

/**
 * Dos formatos (17-10-2026): A4 apaisado para imprimir y 16:9 para pantalla —el que se
 * manda por WhatsApp y se proyecta—. Mismo contenido; cambia el tamaño de la hoja.
 */
export type FormatoPresentacion = 'a4' | '169'
const TAM_169 = { width: 960, height: 540 }
type Pag = ReturnType<typeof pagina>
function pagina(f: FormatoPresentacion) {
  return f === '169' ? { size: TAM_169, orientation: undefined } : { size: 'A4' as const, orientation: 'landscape' as const }
}

function Isotipo({ size = 20 }: { size?: number }) {
  return (
    <Svg viewBox="0 0 512 512" style={{ width: size, height: size }}>
      <Path d={ISO_RING} fill={C.tinta} />
      <Rect x="379.7" y="168.1" width="118" height="118" fill={C.acento} />
    </Svg>
  )
}

function Marca() {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
      <Isotipo size={18} />
      <Text style={{ fontSize: 11, fontWeight: 600, color: C.tinta }}>
        consignatarias<Text style={{ color: C.acento }}>.</Text>com<Text style={{ color: C.acento }}>.</Text>ar
      </Text>
    </View>
  )
}

function Diapo({ firma, pag, children }: { firma: string; pag: Pag; children: React.ReactNode }) {
  return (
    <Page size={pag.size} orientation={pag.orientation} style={s.page}>
      {children}
      <View style={s.pie} fixed>
        <Text>consignatarias.com.ar · Propuesta PRO Consignataria · {firma}</Text>
        <Text render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} />
      </View>
    </Page>
  )
}

function Cifra({ valor, texto, detalle }: { valor: string; texto: string; detalle: string }) {
  return (
    <View style={{ flex: 1, borderTopWidth: 1.5, borderTopColor: C.acento, paddingTop: 10 }}>
      <Text style={{ fontSize: 26, fontWeight: 700, color: C.tinta }}>{valor}</Text>
      <Text style={{ fontSize: 10, color: C.tinta, marginTop: 4, lineHeight: 1.35 }}>{texto}</Text>
      <Text style={[s.chico, { marginTop: 4 }]}>{detalle}</Text>
    </View>
  )
}

const fechaCorta = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric', month: 'short' })

/** Una de las dos hojas, dibujada: la marca de la firma arriba y qué va en cada lugar. */
function HojaEsquema({ firma, titulo, bloques }: { firma: string; titulo: string; bloques: { nombre: string; renglones: number }[] }) {
  return (
    <View style={{ flex: 1, borderWidth: 0.75, borderColor: C.linea, borderRadius: 6, padding: 14, backgroundColor: '#ffffff' }}>
      <View style={{ borderBottomWidth: 1.5, borderBottomColor: C.acento, paddingBottom: 7 }}>
        <Text style={{ fontSize: 10.5, fontWeight: 700, color: C.tinta }}>{firma}</Text>
        <Text style={{ fontSize: 7, color: C.gris, marginTop: 2 }}>{titulo}</Text>
      </View>
      {bloques.map((b) => (
        <View key={b.nombre} style={{ marginTop: 12 }}>
          <Text style={{ fontSize: 9, fontWeight: 600, color: C.tinta, marginBottom: 5 }}>{b.nombre}</Text>
          {Array.from({ length: b.renglones }, (_, i) => (
            <View key={i} style={{ height: 6, width: `${92 - ((i * 17) % 40)}%`, backgroundColor: C.acentoSuave, borderRadius: 2, marginBottom: 4 }} />
          ))}
        </View>
      ))}
    </View>
  )
}

function Lista({ items }: { items: readonly string[] }) {
  return (
    <View style={{ gap: 8 }}>
      {items.map((p) => (
        <View key={p} style={{ flexDirection: 'row', gap: 7 }}>
          <View style={{ width: 5, height: 5, backgroundColor: C.acento, marginTop: 4 }} />
          <Text style={{ fontSize: 10.5, lineHeight: 1.45, color: C.tinta, flex: 1 }}>{p}</Text>
        </View>
      ))}
    </View>
  )
}

const PASOS: [string, string][] = [
  ['Escribís', `A ${CONTACTO_PRO_CONSIGNATARIA}. Te mostramos una edición terminada, de una firma inventada.`],
  ['Mandás el logo', 'Con los colores y el contacto que querés que salgan en las hojas.'],
  ['Aprobás la primera', 'Nada sale con tu marca hasta que lo apruebes.'],
  ['La mandás cada mes', 'Te pasamos el PDF y tu firma lo manda por WhatsApp o por correo a su propia lista.'],
]

export interface PresentacionProps {
  firma: string
  contacto?: string
  generado: string
  datos: DatosFirma
  formato?: FormatoPresentacion
}

export function Presentacion(p: PresentacionProps) {
  const pag = pagina(p.formato ?? 'a4')
  const { firma, datos } = p

  return (
    <Document title={`Propuesta ${PRO_CONSIGNATARIA.nombre} — ${firma}`} author="Memola Medios SAS · consignatarias.com.ar" language="es-AR">
      {/* PORTADA */}
      <Page size={pag.size} orientation={pag.orientation} style={[s.page, { justifyContent: 'space-between', paddingRight: 340 }]}>
        <Image src={{ data: readFileSync(path.join(process.cwd(), 'src/lib/pdf/propuesta/portada.jpg')), format: 'jpg' }} style={{ position: 'absolute', top: 0, right: 0, bottom: 0, width: 300, objectFit: 'cover' }} fixed />
        <Marca />
        <View>
          <Text style={s.kicker}>Propuesta · {PRO_CONSIGNATARIA.nombre}</Text>
          <Text style={{ fontSize: 38, fontWeight: 700, color: C.tinta, lineHeight: 1.1 }}>{PRO_CONSIGNATARIA.subtitulo}</Text>
          <Text style={{ fontSize: 20, color: C.texto, marginTop: 14 }}>Para {firma}</Text>
          {p.contacto ? <Text style={{ fontSize: 11, color: C.gris, marginTop: 6 }}>A la atención de {p.contacto}</Text> : null}
          <Text style={[s.p, { marginTop: 24, maxWidth: 440 }]}>{PRO_CONSIGNATARIA.resumen}</Text>
        </View>
        <View style={{ borderTopWidth: 0.5, borderTopColor: C.linea, paddingTop: 8, flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={s.chico}>{p.generado}</Text>
          <Text style={s.chico}>Memola Medios SAS · {CONTACTO_PRO_CONSIGNATARIA}</Text>
        </View>
      </Page>

      {/* QUÉ RECIBE TU CLIENTE */}
      <Diapo firma={firma} pag={pag}>
        <View style={{ flexDirection: 'row', gap: 32, flex: 1 }}>
          <View style={{ width: 300 }}>
            <Text style={s.kicker}>El producto</Text>
            <Text style={s.h2}>Qué recibe tu cliente</Text>
            <Lista items={PRO_CONSIGNATARIA.incluye} />
          </View>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', gap: 14 }}>
              <HojaEsquema firma={firma} titulo="Hoja 1 · Informe mensual del mercado ganadero" bloques={[{ nombre: 'Precio por categoría y peso', renglones: 6 }, { nombre: 'La época del año', renglones: 4 }, { nombre: 'Contacto de tu firma', renglones: 1 }]} />
              <HojaEsquema firma={firma} titulo="Hoja 2 · Informe mensual del mercado ganadero" bloques={[{ nombre: 'Tres números del mes', renglones: 5 }, { nombre: 'Tus remates', renglones: 4 }, { nombre: 'Fuentes y fechas', renglones: 2 }]} />
            </View>
            <Text style={[s.chico, { marginTop: 8 }]}>Esquema de las dos hojas, sin datos. Una edición terminada se pide a {CONTACTO_PRO_CONSIGNATARIA}.</Text>
          </View>
        </View>
      </Diapo>

      {/* LA FIRMA HOY */}
      <Diapo firma={firma} pag={pag}>
        <Text style={s.kicker}>Tu firma hoy</Text>
        <Text style={[s.h1, { maxWidth: 620 }]}>{firma} ya está en el sitio</Text>
        <Text style={[s.p, { marginTop: 10, maxWidth: 560 }]}>
          La ficha es gratis y lo sigue siendo. Los remates que salen en las hojas son los que ya están en el calendario.
        </Text>
        <View style={{ flexDirection: 'row', gap: 22, marginTop: 30 }}>
          <Cifra valor={n(datos.proximos.length)} texto="remates próximos publicados en nuestro calendario" detalle="Desde hoy · calendario del sitio" />
          <Cifra valor={n(datos.remates90)} texto="remates en los últimos 90 días" detalle="Calendario del sitio" />
          {datos.vistas30 !== null && <Cifra valor={n(datos.vistas30)} texto="visitas a tu ficha" detalle="Últimos 30 días · registro propio" />}
        </View>
        {datos.proximos.length > 0 && (
          <View style={{ marginTop: 30, maxWidth: 560 }}>
            <Text style={[s.chico, { marginBottom: 6 }]}>Tus próximos remates en nuestro calendario</Text>
            {datos.proximos.slice(0, 5).map((r, i) => (
              <View key={i} style={{ flexDirection: 'row', gap: 12, paddingVertical: 6, borderTopWidth: 0.5, borderTopColor: C.linea }}>
                <Text style={{ width: 70, fontSize: 9, color: C.gris }}>{fechaCorta(r.fecha)}</Text>
                <Text style={{ flex: 1, fontSize: 9.5, color: C.tinta }}>{r.titulo}{r.lugar ? ` · ${r.lugar}` : ''}</Text>
              </View>
            ))}
          </View>
        )}
      </Diapo>

      {/* PRECIO Y CÓMO SE PIDE */}
      <Diapo firma={firma} pag={pag}>
        <View style={{ flexDirection: 'row', gap: 40, flex: 1 }}>
          <View style={{ flex: 1 }}>
            <Text style={s.kicker}>Precio</Text>
            <Text style={{ fontSize: 34, fontWeight: 700, color: C.tinta }}>{PRECIO_PRO_CONSIGNATARIA}</Text>
            <Text style={{ fontSize: 13, color: C.texto, marginTop: 4 }}>{CONDICION_PRO_CONSIGNATARIA.replace(`${PRECIO_PRO_CONSIGNATARIA} `, '')}</Text>
            <Text style={{ fontSize: 11, fontWeight: 600, color: C.tinta, marginTop: 28, marginBottom: 8 }}>Para que no haya sorpresas</Text>
            <Lista items={PRO_CONSIGNATARIA.noIncluye} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.kicker}>Cómo empezamos</Text>
            {PASOS.map(([t, d], i) => (
              <View key={t} style={{ flexDirection: 'row', gap: 12, paddingVertical: 10, borderTopWidth: 0.5, borderTopColor: C.linea }}>
                <Text style={{ width: 14, fontSize: 11, fontWeight: 700, color: C.acento }}>{i + 1}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 11, fontWeight: 600, color: C.tinta }}>{t}</Text>
                  <Text style={{ fontSize: 10, color: C.texto, lineHeight: 1.45, marginTop: 2 }}>{d}</Text>
                </View>
              </View>
            ))}
            <Link src={enlaceMuestraPro(firma)} style={{ marginTop: 18, alignSelf: 'flex-start', backgroundColor: C.acento, color: '#ffffff', fontSize: 11, fontWeight: 600, paddingHorizontal: 16, paddingVertical: 9, borderRadius: 4, textDecoration: 'none' }}>
              Ver una muestra: {CONTACTO_PRO_CONSIGNATARIA}
            </Link>
          </View>
        </View>
      </Diapo>
    </Document>
  )
}
