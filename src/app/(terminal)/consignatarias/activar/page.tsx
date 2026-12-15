import { permanentRedirect } from 'next/navigation'

/** Era el buscador para pagar la PRO anterior. El plan se pide por correo: ver /para-consignatarias. */
export default function ActivarEntryPage() {
  permanentRedirect('/para-consignatarias')
}
