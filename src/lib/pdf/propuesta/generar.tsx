import 'server-only'
import { renderToBuffer } from '@react-pdf/renderer'
import type { ConsignatariaProfile } from '@/lib/data/consignataria-slugs'
import { getDatosFirma } from '@/lib/propuesta/datos'
import { Presentacion, type FormatoPresentacion } from './Presentacion'

/** El PDF de la propuesta PRO de una firma, con sus datos de hoy. */
export async function generarPresentacionPro(
  profile: ConsignatariaProfile,
  contacto?: string,
  formato: FormatoPresentacion = 'a4',
): Promise<Buffer> {
  const datos = await getDatosFirma(profile)
  const generado = new Date().toLocaleDateString('es-AR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'America/Argentina/Buenos_Aires',
  })
  return renderToBuffer(
    <Presentacion
      firma={profile.displayName}
      contacto={contacto}
      generado={generado.charAt(0).toUpperCase() + generado.slice(1)}
      datos={datos}
      formato={formato}
    />,
  )
}
