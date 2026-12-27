import type { Metadata } from 'next'
import { GuiaServicio } from '@/components/servicios/GuiaServicio'

const title = 'Perforaciones de agua en Chaco para hacienda'
const description = 'Cómo ubicar el campo desde Resistencia o Sáenz Peña, qué consultar sobre la concesión para uso pecuario y qué pedir en la prueba del pozo.'
const url = 'https://www.consignatarias.com.ar/perforaciones-de-agua-para-hacienda/chaco'
export const metadata: Metadata = { title, description, alternates: { canonical: url } }

const preguntas = [
  {
    question: '¿Qué referencia doy si el equipo sale de Resistencia?',
    answer: 'Pasá la ruta y el desvío hacia el paraje. Si el camino que usás en camioneta tiene un puente angosto, indicá por dónde podría entrar el camión.',
  },
  {
    question: '¿Qué datos de un pozo cerca de Sáenz Peña ayudan a cotizar otro?',
    answer: 'Ubicá los dos puntos en un mapa. Del pozo existente, sumá la profundidad, el caudal medido y el último análisis. Aclará si querés reemplazarlo o abastecer otro potrero.',
  },
]

export default function PerforacionesChacoPage() {
  return (
    <GuiaServicio {...{ title, description, url, preguntas }} servicio="perforacion">
      <section>
        <h2>¿Qué trámite corresponde para abrevar el ganado?</h2>
        <p>En Chaco podés solicitar una concesión de agua para uso pecuario si vas a dar de beber a ganado propio o ajeno. Antes de contratar, explicá cuántos animales van a tomar y con qué equipo pensás extraer el agua.</p>
        <p className="mt-3">El uso especial de agua subterránea requiere permiso o concesión. La excepción para ciertos usos comunes exige aviso y depende, entre otras condiciones, del modo de extracción. Si pensás instalar una bomba eléctrica, consultá qué autorización tramitar. Ver el <a href="https://mapadelestado.chaco.gob.ar/files/documentacion/L.555.R.pdf">Código de Aguas del Chaco, arts. 45, 47, 79 y 145</a>.</p>
      </section>
      <section>
        <h2>Cómo comparar propuestas de Resistencia y Sáenz Peña</h2>
        <ul>
          <li><strong>Traslado.</strong> Pedí que cada presupuesto indique desde dónde sale el equipo y si incluye el regreso para instalar la bomba.</li>
          <li><strong>Prueba.</strong> Anotá cuánto tarda en vaciarse el tanque cuando entra el rodeo. Pedí que midan el caudal sostenido del pozo y estimen cuánto tardaría en reponer esa reserva.</li>
          <li><strong>Calidad.</strong> Acordá quién lleva la muestra al laboratorio y qué trabajos quedarían pendientes si el agua resulta demasiado salada para el rodeo.</li>
        </ul>
      </section>
      <a className="inline-flex min-h-11 items-center" href="/perforaciones-de-agua-para-hacienda">Volver a la guía de perforaciones y aguadas para hacienda</a>
    </GuiaServicio>
  )
}
