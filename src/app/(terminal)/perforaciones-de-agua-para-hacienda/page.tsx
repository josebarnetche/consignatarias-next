import type { Metadata } from 'next'
import { GuiaServicio } from '@/components/servicios/GuiaServicio'

const title = 'Perforaciones de agua y aguadas para hacienda en el NEA'
const description = 'Cómo elegir entre pozo y tajamar en Chaco, Formosa y Corrientes. Qué pedir por metro, cómo evaluar el agua para bovinos y dónde consultar los permisos.'
const url = 'https://www.consignatarias.com.ar/perforaciones-de-agua-para-hacienda'
export const metadata: Metadata = { title, description, alternates: { canonical: url } }

const preguntas = [
  {
    question: '¿Cuánto cuesta una perforación de agua para campo?',
    answer: 'El total depende de los metros, el diámetro, el terreno y el traslado del equipo. Compará presupuestos con el mismo encamisado, pruebas e instalación de la bomba.',
  },
  {
    question: '¿Sirve la profundidad del pozo del vecino?',
    answer: 'Sirve como antecedente. Pedí también el caudal y el análisis del agua. En tu lote pueden cambiar las capas del suelo y las sales.',
  },
  {
    question: '¿Qué datos conviene mandar si ya tengo pozo?',
    answer: 'Anotá la profundidad, el diámetro del caño, la bomba que usás y cuándo baja el caudal. Si tenés un análisis, indicá de qué fecha es.',
  },
]

export default function PerforacionesPage() {
  return (
    <GuiaServicio {...{ title, description, url, preguntas }} servicio="perforacion">
      <section>
        <h2>¿Perforación, tajamar o represa?</h2>
        <p>Empezá por el potrero que se queda sin agua en la seca. Anotá cuántos animales toman ahí en los días de más calor, qué reserva tenés y a qué distancia está el bebedero.</p>
        <ul className="mt-3">
          <li><strong>Perforación.</strong> Conviene estudiarla si hay una capa de suelo o roca que almacena y entrega agua (acuífero) con calidad y caudal suficientes. La profundidad depende de dónde esté esa capa. Más abajo también puede haber agua más salada.</li>
          <li><strong>Tajamar o represa.</strong> Si el pozo da agua muy salada, evaluá juntar lluvia. Revisá por dónde escurre, si el suelo retiene el agua y cuánto se pierde por evaporación o filtraciones. Calculá hasta cuándo alcanza la reserva sin nuevas lluvias.</li>
        </ul>
        <p>También podés combinar fuentes. Para planificar la captación y el almacenamiento, consultá las <a href="https://www.argentina.gob.ar/node/413629">recomendaciones del INTA sobre infraestructura de agua</a>.</p>
      </section>
      <section>
        <h2>Qué pedirle al perforador por escrito</h2>
        <ul>
          <li><strong>Estudio previo.</strong> Pedí que revise pozos cercanos y explique dónde perforaría, qué capa busca y cuándo conviene parar.</li>
          <li><strong>Precio por metro.</strong> Aclará cómo se miden los metros y qué se cobra si el pozo sale seco o salado. Separá traslado, materiales, mano de obra e impuestos.</li>
          <li><strong>Encamisado.</strong> Pedí el material, diámetro y largo de los caños que revisten el pozo. Consultá qué filtros y sellado incluye.</li>
          <li><strong>Prueba de bombeo.</strong> Pedí por escrito cuánto entrega el pozo, durante cuánto tiempo se probó, cuánto bajó el nivel y cómo se recuperó al parar la bomba.</li>
          <li><strong>Entrega.</strong> Confirmá quién toma la muestra, quién paga el análisis y si el precio incluye bomba, tanque, cañería hasta el bebedero y puesta en marcha.</li>
        </ul>
      </section>
      <section>
        <h2>Agua para bovinos y elección de la bomba</h2>
        <p>El agua clara también puede tener exceso de sales. Pedí al laboratorio sales disueltas totales, sulfatos y magnesio. Revisá el resultado con el veterinario según la dieta y la categoría del rodeo. Si cambia el gusto o baja el consumo, conviene volver a muestrear.</p>
        <p className="mt-3">Una bomba solar aprovecha las horas de sol. Para un molino, revisá el viento disponible y si hay reparaciones cerca. En ambos casos pedí el caudal a la altura real de elevación y calculá la reserva para cuando falte sol o viento. Ver el <a href="https://www.argentina.gob.ar/sites/default/files/2025/09/vye51_n06_plan_hidrico_ganadero_inta_crea.pdf">plan hídrico ganadero del INTA</a>.</p>
      </section>
      <section>
        <h2>Permisos para perforar y usar el agua</h2>
        <p>Antes de contratar, consultá en la provincia del campo. Indicá el destino del agua, el equipo de extracción y el caudal previsto.</p>
        <ul className="mt-3">
          <li><strong>Chaco.</strong> El uso especial requiere permiso o concesión. La excepción para ciertos usos comunes exige aviso y depende del modo de extracción. Consultá por la concesión pecuaria si vas a dar agua al rodeo. <a href="https://mapadelestado.chaco.gob.ar/files/documentacion/L.555.R.pdf">Código de Aguas, arts. 45, 47, 79 y 145</a>.</li>
          <li><strong>Formosa.</strong> Para explorar o perforar se exige permiso previo, salvo la excepción de uso común. Para un pozo con bomba para hacienda, consultá antes de empezar. <a href="https://archivos.formosa.gob.ar/media/uploads/documentos/documento_1523970588.pdf">Ley 1246, arts. 186 y 187</a>.</li>
          <li><strong>Corrientes.</strong> El uso especial de agua subterránea requiere permiso. Para quedar exceptuado deben cumplirse las condiciones sobre quién perfora, cómo extrae y para qué usa el agua. Aun así hay que dar aviso. <a href="https://icaa.gov.ar/Documentos/Ingenieria/Codigo_Aguas_Ley191_01.pdf">ICAA, Código de Aguas, arts. 43, 45 y 105</a>.</li>
        </ul>
      </section>
      <section>
        <h2>Cómo ubicar el campo al pedir presupuesto</h2>
        <p>Si buscás perforaciones en Chaco, indicá si el acceso queda más cerca de Resistencia o de Sáenz Peña. En Formosa, sumá el paraje y la ruta. Para Corrientes, Ituzaingó, Santo Tomé, Posadas o Reconquista, aclará también la provincia del lote y si el equipo puede entrar después de una lluvia.</p>
      </section>
      <section>
        <h2>Perforaciones de agua por provincia</h2>
        <ul>
          <li><a className="inline-flex min-h-11 items-center" href="/perforaciones-de-agua-para-hacienda/corrientes">Corrientes</a></li>
          <li><a className="inline-flex min-h-11 items-center" href="/perforaciones-de-agua-para-hacienda/chaco">Chaco</a></li>
          <li><a className="inline-flex min-h-11 items-center" href="/perforaciones-de-agua-para-hacienda/misiones">Misiones</a></li>
        </ul>
      </section>
    </GuiaServicio>
  )
}
