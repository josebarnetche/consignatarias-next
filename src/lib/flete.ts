export const AUTORIZACION_FLETE =
  'Doy mi consentimiento libre, expreso e informado para que Memola Medios S.A.S. registre mi nombre, teléfono y datos del viaje y los comparta con un transportista únicamente para que me contacte y cotice este flete de hacienda (Ley 25.326).'

export function hoyArgentina() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Argentina/Buenos_Aires' }).format(new Date())
}

export function estimarFlete(km: number, pisos: number, tarifa: number, minimo: number, extraPiso: number, vuelta: number) {
  if (!(km > 0 && (pisos === 1 || pisos === 2))) return null
  if (km <= 100) return minimo > 0 && extraPiso >= 0 ? minimo + extraPiso * pisos : null
  if (!(tarifa > 0) || vuelta < 0) return null
  return km * tarifa * pisos + (km > 400 ? vuelta : 0)
}
