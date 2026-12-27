import type { Metadata } from 'next'
import { GuiaServicio } from '@/components/servicios/GuiaServicio'

const title = 'Perforaciones de agua en Corrientes para hacienda'
const description = 'Qué consultar en el ICAA antes de hacer un pozo, dónde ver el Plan Aguas y cómo pedir presupuesto desde Corrientes capital o el interior.'
const url = 'https://www.consignatarias.com.ar/perforaciones-de-agua-para-hacienda/corrientes'
export const metadata: Metadata = { title, description, alternates: { canonical: url } }

const preguntas = [
  {
    question: '¿Cómo pido una perforación cerca de Corrientes capital?',
    answer: 'Indicá por qué ruta salís de la capital y en qué kilómetro está el desvío. Sumá la distancia por camino de tierra hasta la tranquera y desde ahí hasta la aguada.',
  },
  {
    question: '¿Alcanza con tener un molino para quedar exceptuado en Corrientes?',
    answer: 'El molino es solo un dato. Consultá en el ICAA quién encarga la obra y qué uso tendrá el agua. Si corresponde la excepción, igual tenés que dar aviso.',
  },
]

export default function PerforacionesCorrientesPage() {
  return (
    <GuiaServicio {...{ title, description, url, preguntas }} servicio="perforacion">
      <section>
        <h2>Qué consultar en el ICAA antes de perforar</h2>
        <p>Para un uso especial de agua subterránea necesitás permiso. Si el pozo va a abastecer la casa y los bebederos, detallá ambos destinos y el caudal que estimás para cada uno.</p>
        <p className="mt-3">Para la excepción del artículo 43 tienen que cumplirse juntas las condiciones sobre quién hace o encarga la perforación, cómo se extrae el agua y a qué uso común se destina. Aun en ese caso hay que dar aviso. Consultá el <a href="https://icaa.gov.ar/Documentos/Ingenieria/Codigo_Aguas_Ley191_01.pdf">Código de Aguas de Corrientes, Decreto Ley 191/01, arts. 43, 45 y 105</a>.</p>
      </section>
      <section>
        <h2>¿Dónde consulto por el Plan Aguas?</h2>
        <p>El <a href="https://corrientes.gob.ar/tramites-y-servicios/plan-aguas">Plan Aguas de Corrientes</a> incluye perforaciones individuales y comunitarias. Revisá los requisitos en la ficha provincial y consultá si tu campo puede acceder. El formulario de esta guía sirve para pedir contacto y no te inscribe en el plan.</p>
      </section>
      <section>
        <h2>Del pozo al bebedero</h2>
        <p>Si el campo está cerca de Ituzaingó o Santo Tomé, usá esa localidad como referencia para cotizar el traslado. En un croquis marcá el punto de perforación, el tanque y los potreros que querés abastecer. Pedí que separen el costo del pozo del tendido hasta cada bebedero.</p>
      </section>
      <a className="inline-flex min-h-11 items-center" href="/perforaciones-de-agua-para-hacienda">Volver a la guía de perforaciones y aguadas para hacienda</a>
    </GuiaServicio>
  )
}
