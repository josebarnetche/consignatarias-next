/** "Noviembre · 2026" (edition_label del manifest) → textos para leer. */
export function mesDeEdicion(label: string): { largo: string; mes: string } {
  const [mes, anio] = label.split('·').map((s) => s.trim())
  return { largo: anio ? `${mes} de ${anio}` : mes, mes: mes.toLowerCase() }
}
