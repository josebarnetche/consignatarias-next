import { describe, it, expect } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import TasadorLote from './TasadorLote'
import LeadCapture from '@/components/leads/LeadCapture'

describe('TasadorLote', () => {
  const html = renderToStaticMarkup(<TasadorLote />)

  it('pide los cuatro datos del lote y no muestra un número antes de calcular', () => {
    expect(html).toContain('¿Cuánto vale tu lote hoy?')
    expect(html).toContain('Categoría')
    expect(html).toContain('Cabezas')
    expect(html).toContain('Kilos promedio por cabeza')
    expect(html).toContain('Provincia')
    expect(html).not.toContain('Los más baratos')
  })
})

describe('LeadCapture con el lote precargado', () => {
  it('trae las cabezas y el resumen de la tasación ya escritos', () => {
    const html = renderToStaticMarkup(
      <LeadCapture
        source="tasador:valuar-hacienda"
        variant="section"
        presetQuantity="40"
        presetMessage="Tasé 40 vacas de 420 kg en el sitio."
      />,
    )
    expect(html).toContain('value="40"')
    expect(html).toContain('Tasé 40 vacas de 420 kg en el sitio.')
  })
})
