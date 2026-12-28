import { Numero } from './PanelUi'

/**
 * Las consultas de la firma, en TOTALES (25-12-2026).
 *
 * Hasta esa fecha era una lista con el nombre, el mensaje y —para PRO— el teléfono y el
 * email de cada productor. Se cambió por la decisión legal «opción A» (22-12-2026): los
 * datos de un productor no le llegan a la firma. La consulta la recibe y la trabaja
 * consignatarias.com; la firma ve cuántas generó su ficha. El archivo conserva su
 * nombre para no tocar las importaciones; ya no lista a nadie.
 */
export default function ConsultasLista({ consultas, whatsapp }: { consultas: number; whatsapp?: number }) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-6">
        <Numero etiqueta="Consultas" valor={consultas} detalle="En los últimos 30 días" />
        {whatsapp != null && <Numero etiqueta="Contactos por WhatsApp" valor={whatsapp} detalle="En los últimos 30 días" />}
      </div>
      <p className="max-w-lg text-sm text-zinc-500">
        Son las consultas que dejaron los productores en tu perfil, tu página o la ficha de un remate. Las recibe y
        las responde consignatarias.com: no compartimos los datos de quien consulta.
      </p>
    </div>
  )
}
