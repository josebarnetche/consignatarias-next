import type { Metadata } from 'next'
import { GuiaServicio } from '@/components/servicios/GuiaServicio'

const title = 'Mensura de campos rurales en Corrientes y Misiones'
const description = 'Cuándo consultar a un agrimensor, qué llevar y cómo se registra un plano de mensura rural. Plazos y costos para organizar una venta, sucesión o división.'
const url = 'https://www.consignatarias.com.ar/mensura-de-campos-rurales'
export const metadata: Metadata = { title, description, alternates: { canonical: url } }

const preguntas = [
  {
    question: '¿Tengo que medir de nuevo para vender el campo?',
    answer: 'Primero llevá el plano anterior a la escribanía. Pedí que revisen la vigencia del estado parcelario y si hace falta verificarlo antes de la escritura.',
  },
  {
    question: '¿Qué hago si el alambrado y el plano no coinciden?',
    answer: 'Marcá en un croquis dónde ves la diferencia. Pedí que el agrimensor compare el título, los planos vecinos y los límites en el terreno antes de mover el alambrado.',
  },
  {
    question: '¿Cómo comparo dos presupuestos de mensura de campo?',
    answer: 'Fijate si los dos llegan hasta el registro en Catastro. Revisá si incluyen viajes, colocación de mojones, tasas y respuesta a observaciones.',
  },
]

export default function MensuraPage() {
  return (
    <GuiaServicio {...{ title, description, url, preguntas }} servicio="mensura">
      <section>
        <h2>¿Cuándo conviene consultar a un agrimensor?</h2>
        <ul>
          <li><strong>Sucesión.</strong> Si los herederos quieren repartir el campo en lotes, consulten qué divisiones son posibles antes de acordar el reparto.</li>
          <li><strong>Venta.</strong> Pedí en la escribanía que comparen la escritura con los antecedentes de Catastro antes de fijar fecha.</li>
          <li><strong>División de condominio.</strong> Si cada copropietario quiere quedarse con una fracción, llevá un croquis con los accesos, las mejoras y las aguadas que usaría cada uno.</li>
          <li><strong>Arrendamiento.</strong> Si alquilás parte del campo, identificá los potreros, caminos y bajos. Acordá con la otra parte cómo van a determinar las hectáreas del contrato.</li>
          <li><strong>Superficie dudosa.</strong> Si el título, el alambrado y la boleta inmobiliaria dan superficies distintas, pedí que revisen el origen de la diferencia antes de calcular el precio.</li>
        </ul>
      </section>
      <section>
        <h2>Qué muestra el plano de mensura rural</h2>
        <p>El agrimensor revisa los antecedentes y mide en el terreno. En el plano identifica la parcela, su ubicación, sus límites, las medidas y la superficie.</p>
        <p className="mt-3">Cuando Catastro registra el plano y la documentación, queda constituido el estado parcelario. Es la descripción de la parcela que consta en Catastro. El registro no subsana los defectos de los documentos (por ejemplo, del título). Si venció la vigencia, consultá qué verificación corresponde para el acto que vas a hacer. Ver la <a href="https://www.argentina.gob.ar/normativa/nacional/ley-26209-124298/texto">Ley Nacional de Catastro 26.209, arts. 5 a 9 y 12</a>.</p>
      </section>
      <section>
        <h2>Qué llevar a la primera consulta</h2>
        <p>Reuní lo que tengas a mano. Esta lista sirve para pedir presupuesto. Los requisitos del expediente se confirman en cada provincia.</p>
        <ul className="mt-3">
          <li>Escritura o título, plano anterior y boleta del inmobiliario con la identificación de la parcela.</li>
          <li>En una sucesión, los datos del expediente y la declaratoria de herederos si ya salió. Si hay un arrendamiento, el contrato o borrador.</li>
          <li>Croquis de acceso con tranqueras, mojones conocidos y sectores difíciles de recorrer. Indicá quién puede acompañar al agrimensor.</li>
        </ul>
        <p>Guardá los documentos para la consulta profesional. En el formulario alcanza con describir el trabajo.</p>
      </section>
      <section>
        <h2>¿Cuánto tarda la mensura de campo?</h2>
        <p>Pedí fechas separadas para la búsqueda de antecedentes, la visita, la entrega del plano y el registro. Si hay observaciones, preguntá cuándo se corrigen y quién vuelve a presentar el expediente.</p>
        <p className="mt-3"><strong>Misiones.</strong> El <a href="https://gobierno.misiones.gob.ar/avanzamos-hacia-una-gestion-catastral-mas-eficiente-transparente-y-segura/">Ministerio de Gobierno</a> informó un plazo de 5 días hábiles para que el Colegio apruebe y presente el plano. Catastro tiene 15 días hábiles desde que recibe el expediente para responder. Esa respuesta puede incluir observaciones. La medición en el campo es previa.</p>
        <p className="mt-3"><strong>Corrientes.</strong> Consultá el plazo vigente para tu trámite rural en la <a href="https://corrientes.gob.ar/gobierno/direccion-general-de-catastro-y-cartografia">Dirección General de Catastro y Cartografía</a>. Si tenés fecha de escritura, avisale al agrimensor al pedir el presupuesto.</p>
      </section>
      <section>
        <h2>Qué influye en el costo de la agrimensura</h2>
        <p>Además de las hectáreas, importan el largo y la forma del perímetro, el monte, los accesos y la cantidad de lotes a crear. Pedí que separen honorarios, movilidad, ayudantes, mojones y tasas.</p>
        <p className="mt-3">Si buscás agrimensor en Corrientes, indicá la localidad más cercana al campo, como Mercedes, Goya, Paso de los Libres, Esquina, Virasoro o Santo Tomé. Para pedir agrimensor en Misiones, sumá la colonia o el paraje a la referencia de Posadas, Oberá, Eldorado o Apóstoles. Así se puede estimar el traslado desde la ciudad.</p>
      </section>
      <section>
        <h2>Mensura rural por provincia</h2>
        <ul>
          <li><a className="inline-flex min-h-11 items-center" href="/mensura-de-campos-rurales/corrientes">Corrientes</a></li>
        </ul>
      </section>
    </GuiaServicio>
  )
}
