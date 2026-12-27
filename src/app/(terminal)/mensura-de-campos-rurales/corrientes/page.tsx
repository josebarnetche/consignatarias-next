import type { Metadata } from 'next'
import { GuiaServicio } from '@/components/servicios/GuiaServicio'

const title = 'Agrimensor en Corrientes para mensura de campos rurales'
const description = 'Cómo pedir presupuesto para medir o dividir un campo en Corrientes, qué revisar en el plano y dónde consultar el trámite en Catastro provincial.'
const url = 'https://www.consignatarias.com.ar/mensura-de-campos-rurales/corrientes'
export const metadata: Metadata = { title, description, alternates: { canonical: url } }

const preguntas = [
  {
    question: '¿Pido agrimensor en Corrientes capital si el campo está en Goya?',
    answer: 'Podés consultar desde la capital. Para cotizar la visita, poné Goya como localidad del campo y detallá el recorrido hasta el lote. Preguntá desde dónde se calcula el viaje.',
  },
  {
    question: '¿Qué llevo si quiero dividir un campo en Mercedes?',
    answer: 'Llevá el plano que tengas y un dibujo de las fracciones que imaginás. Señalá qué salida al camino tendría cada una y cuáles compartirían la aguada.',
  },
  {
    question: '¿Cómo ubico una fracción entre Virasoro y Santo Tomé?',
    answer: 'Indicá el acceso que usás y el paraje. Si hay varias fracciones con la misma entrada, marcá en una copia del plano cuál querés medir para mostrársela al agrimensor.',
  },
]

export default function MensuraCorrientesPage() {
  return (
    <GuiaServicio {...{ title, description, url, preguntas }} servicio="mensura">
      <section>
        <h2>Qué consultar en Catastro de Corrientes</h2>
        <p>Si vas a vender, mostrale a la escribanía el plano anterior. Preguntá si hace falta verificar el estado parcelario. Para confirmar el trámite y el plazo de tu caso, consultá en la <a href="https://corrientes.gob.ar/gobierno/direccion-general-de-catastro-y-cartografia">Dirección General de Catastro y Cartografía de Corrientes</a>.</p>
        <p className="mt-3">El estado parcelario queda constituido cuando se registran el plano de mensura y la documentación correspondiente en el organismo de aplicación. El registro no subsana ni convalida los defectos de los documentos. Ver la <a href="https://www.argentina.gob.ar/normativa/nacional/ley-26209-124298/texto">Ley Nacional de Catastro 26.209, art. 7</a>.</p>
      </section>
      <section>
        <h2>Cómo describir el trabajo al pedir presupuesto</h2>
        <p>Si el campo está cerca de Esquina o Bella Vista, sumá a la localidad el paraje y la distancia desde la ruta. Aclará si se puede recorrer todo el perímetro en vehículo o si hay tramos que se hacen a pie.</p>
        <ul className="mt-3">
          <li><strong>Para revisar un límite</strong>, identificá el tramo en duda y los mojones que todavía se ven. Indicá si tenés un plano anterior.</li>
          <li><strong>Para dividir el campo</strong>, anotá las hectáreas totales y cuántas fracciones querés formar. Preguntá si la propuesta incluye el registro del plano y la respuesta a observaciones de Catastro.</li>
        </ul>
      </section>
      <a className="inline-flex min-h-11 items-center" href="/mensura-de-campos-rurales">Volver a la guía de mensura de campos rurales</a>
    </GuiaServicio>
  )
}
