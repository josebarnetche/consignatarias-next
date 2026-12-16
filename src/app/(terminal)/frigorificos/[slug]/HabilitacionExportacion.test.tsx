import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import HabilitacionExportacion from './HabilitacionExportacion'
import { plantasDeFicha } from '@/lib/comercio-exterior/plantas-habilitadas'

const texto = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')

describe('bloque de habilitación para exportar en la ficha del frigorífico', () => {
  it('Arre Beef: las dos plantas del CUIT, cada una con su estado, fuente y fecha', () => {
    const html = renderToStaticMarkup(
      <HabilitacionExportacion plantas={plantasDeFicha('30666277550', '2082')} nombreFicha="ARRE BEEF S.A." />,
    )
    const t = texto(html)
    expect(t).toContain('Planta Nº oficial SENASA 2082')
    expect(t).toContain('Planta Nº oficial SENASA 1301')
    expect(t).toContain('Habilitada para China · carne vacuna')
    expect(t).toContain('Suspendida para China · carne vacuna')
    expect(t).toContain('Aduana de China (CIFER), leído el 14-12-2026')
    expect(t).toContain('cloranfenicol')
    expect(t).toContain('Habilitada para la Unión Europea · carne vacuna')
    expect(t).toContain('USDA (FSIS), listado del 16-11-2026, leído el 16-12-2026')
    expect(t).toContain('Habilitada para Chile · carne vacuna')
    expect(t).not.toMatch(/\bexporta\b/i)
  })

  it('suspensión sin causa publicada: «motivo no informado»', () => {
    const t = texto(renderToStaticMarkup(
      <HabilitacionExportacion plantas={plantasDeFicha('', '2075')} nombreFicha="X" />,
    ))
    expect(t).toContain('Suspendida para China · carne vacuna')
    expect(t).toContain('Motivo no informado.')
  })

  it('Fridevi: China y Japón, con el listado del MAFF', () => {
    const t = texto(renderToStaticMarkup(
      <HabilitacionExportacion plantas={plantasDeFicha('30602260336', '2534')} nombreFicha="FRIDEVI" />,
    ))
    expect(t).toContain('Habilitada para China · carne vacuna')
    expect(t).toContain('Habilitada para Japón')
    expect(t).toContain('MAFF de Japón, listado del 30-11-2026, leído el 14-12-2026')
  })

  it('Brekan: vigente para China pero no compradora de hacienda', () => {
    const t = texto(renderToStaticMarkup(
      <HabilitacionExportacion plantas={plantasDeFicha('30708126191', '1974')} nombreFicha="BREKAN" />,
    ))
    expect(t).toContain('Habilitada para China · carne vacuna')
    expect(t).toContain('No compra hacienda en pie: su rubro')
  })

  it('sin plantas en los registros, no se muestra nada', () => {
    expect(renderToStaticMarkup(<HabilitacionExportacion plantas={[]} nombreFicha="X" />)).toBe('')
  })
})
