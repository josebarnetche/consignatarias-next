import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import LeadCapture from './LeadCapture'

/**
 * La consulta comercial a un frigorífico usa el formulario largo, pero no es una
 * operación de hacienda: no pide zona ni cabezas, y la consulta escrita es
 * obligatoria. Un «1500» en el campo de cabezas de una consulta llegó a valuarse
 * en 2.599 millones de pesos.
 */
describe('LeadCapture como consulta (askOperacion=false)', () => {
  const html = renderToStaticMarkup(
    <LeadCapture
      source="frigorifico:30000000000:otra-consulta"
      variant="section"
      defaultIntent="contactar_frigorifico"
      intents={[{ value: 'contactar_frigorifico', label: 'Consulta comercial a la planta' }]}
      askOperacion={false}
      requireMessage
      messageLabel="Tu consulta"
    />,
  )

  it('no pide zona ni cabezas', () => {
    expect(html).not.toContain('Zona / localidad')
    expect(html).not.toContain('Cabezas')
  })

  it('pide la consulta como campo principal, sin «(opcional)»', () => {
    expect(html).toContain('Tu consulta')
    const i = html.indexOf('Tu consulta')
    expect(html.slice(i, html.indexOf('</label>', i))).not.toContain('opcional')
  })
})

describe('LeadCapture como operación (por defecto)', () => {
  it('sigue pidiendo zona y cabezas', () => {
    const html = renderToStaticMarkup(<LeadCapture source="test" variant="section" />)
    expect(html).toContain('Zona / localidad')
    expect(html).toContain('Cabezas')
    expect(html).toContain('Algo más que quieras contar')
  })
})

describe('FrigorificoConsultaGeneral', () => {
  it('usa el formulario en modo consulta', () => {
    const src = readFileSync('src/components/leads/FrigorificoConsultaGeneral.tsx', 'utf8')
    expect(src).toMatch(/askOperacion=\{false\}/)
    expect(src).toMatch(/requireMessage/)
  })
})
