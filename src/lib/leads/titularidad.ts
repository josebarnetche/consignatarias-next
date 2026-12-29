/**
 * Si la hacienda de una consulta es de quien escribe o de un tercero (comisionista,
 * consignatario, encargado). Lo marca quien llena el formulario de hacienda; se guarda
 * en `producer_leads.titularidad` y se muestra en el aviso por mail y en el panel.
 */
export const TITULARIDADES = ['propia', 'terceros'] as const
export type Titularidad = (typeof TITULARIDADES)[number]

export function titularidadTexto(t: string | null | undefined): string | null {
  if (t === 'propia') return 'hacienda propia'
  if (t === 'terceros') return 'hacienda de terceros'
  return null
}
