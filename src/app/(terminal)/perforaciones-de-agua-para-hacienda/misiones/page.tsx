import type { Metadata } from 'next'
import { GuiaServicio } from '@/components/servicios/GuiaServicio'

const title = 'Perforaciones de agua en Misiones para hacienda'
const description = 'Qué autorización consultar antes de perforar, cómo registrar un pozo en Misiones y qué datos mandar para cotizar el traslado desde Posadas.'
const url = 'https://www.consignatarias.com.ar/perforaciones-de-agua-para-hacienda/misiones'
export const metadata: Metadata = { title, description, alternates: { canonical: url } }

const preguntas = [
  {
    question: '¿Tengo que registrar un pozo en desuso en Misiones?',
    answer: 'Sí. El Ministerio incluye las perforaciones inactivas. Si nunca se registró, reuní los datos disponibles y consultá cómo completar los anexos B y C.',
  },
  {
    question: '¿Qué pongo si vivo en Posadas y el campo está en otra localidad?',
    answer: 'En el pedido usá la localidad del campo. Agregá la colonia o el paraje y una referencia para encontrar la entrada desde la ruta.',
  },
]

export default function PerforacionesMisionesPage() {
  return (
    <GuiaServicio {...{ title, description, url, preguntas }} servicio="perforacion">
      <section>
        <h2>Autorización y registro en Misiones</h2>
        <p>La <a href="https://ecologia.misiones.gob.ar/wp-content/uploads/2026/07/LEY-XVI-N-95-Antes-Ley-4326.pdf">Ley XVI N.º 95, arts. 4, 10 y 11</a> exige autorización técnico ambiental para aprovechar el agua subterránea. Antes de iniciar la obra, consultá en el Ministerio de Ecología y Recursos Naturales Renovables cómo presentar el proyecto.</p>
        <p className="mt-3">Toda perforación para obtener agua subterránea debe inscribirse, cualquiera sea su uso. En el <a href="https://ecologia.misiones.gob.ar/registro-de-perforaciones-de-aguas-subterraneas/">Registro de Perforaciones de Aguas Subterráneas</a> podés revisar los anexos B y C y la documentación que los acompaña.</p>
      </section>
      <section>
        <h2>Cómo cotizar el trabajo desde Posadas</h2>
        <p>Marcá en un croquis dónde termina el camino de acceso y dónde querés hacer el pozo. Si hay una pendiente, indicá si el camión tiene lugar para maniobrar y dónde podría quedar el equipo.</p>
        <p className="mt-3">Si el tanque queda más arriba que el pozo, pedí que midan el desnivel. Para comparar bombas, preguntá qué caudal llegaría al tanque con ese desnivel y el largo previsto de cañería.</p>
      </section>
      <a className="inline-flex min-h-11 items-center" href="/perforaciones-de-agua-para-hacienda">Volver a la guía de perforaciones y aguadas para hacienda</a>
    </GuiaServicio>
  )
}
