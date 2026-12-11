import { describe, it, expect } from 'vitest'
import { coeditoraDeEdicion, slugCoedicion, sourceAltaCorredor, SLUG_COEDITORA } from './el-corredor-coedicion'
import { esSourceCorredor, filtroAudienciaCorredor, isWeeklyRecipient } from './newsletter-segments'

// El enlace de una co-editora escribe un source en newsletter_subscribers: solo con un
// slug que pasa el patrón, y el envío de El Corredor tiene que alcanzar esas altas.
describe('el slug de la co-editora', () => {
  it('acepta [a-z0-9-], de 1 a 40, sin guion en las puntas', () => {
    for (const ok of ['a', 'xyz', 'hacienda-ejemplo', 'firma-2027', 'a'.repeat(40)]) {
      expect(slugCoedicion(ok, {})).toBe(ok)
    }
  })

  it('rechaza todo lo demás', () => {
    for (const malo of ['', 'Hacienda', '../x', 'a b', 'a,b', 'x*', 'a)', '-a', 'a-', 'ñandu', 'a'.repeat(41), 3, null, undefined, ['a']]) {
      expect(slugCoedicion(malo, {})).toBeNull()
    }
  })

  it('el patrón es el mismo que el del informe (coedicion.py)', () => {
    expect(SLUG_COEDITORA.source).toBe('^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$')
  })

  it('con lista de habilitados, solo cuentan esos', () => {
    const env = { EL_CORREDOR_CO_SLUGS: 'hacienda-ejemplo, otra' }
    expect(slugCoedicion('hacienda-ejemplo', env)).toBe('hacienda-ejemplo')
    expect(slugCoedicion('otra', env)).toBe('otra')
    expect(slugCoedicion('cualquiera', env)).toBeNull()
  })

  it('el source del alta', () => {
    expect(sourceAltaCorredor('hacienda-ejemplo', {})).toBe('el-corredor-co-hacienda-ejemplo')
    expect(sourceAltaCorredor('../x', {})).toBe('el-corredor')
    expect(sourceAltaCorredor(undefined, {})).toBe('el-corredor')
    // Entra en el varchar del source (z.string().max(60) en la API).
    expect(sourceAltaCorredor('a'.repeat(40), {}).length).toBeLessThanOrEqual(60)
  })
})

describe('la audiencia de El Corredor con co-editora', () => {
  it('el filtro del envío toma las altas de la firma por prefijo y conserva lo de antes', () => {
    expect(filtroAudienciaCorredor()).toBe(
      'source.in.(el-corredor,reporte-semanal,remates),source.like.el-corredor-co-*,el_corredor.eq.true',
    )
  })

  it('esSourceCorredor', () => {
    expect(esSourceCorredor('el-corredor-co-hacienda-ejemplo')).toBe(true)
    expect(esSourceCorredor('el-corredor')).toBe(true)
    expect(esSourceCorredor('remates')).toBe(true)
    expect(esSourceCorredor('el-corredor-cosas')).toBe(false)
    expect(esSourceCorredor('cierre-mensual')).toBe(false)
  })

  it('en el semanal, una alta de la firma va igual que una de el-corredor', () => {
    expect(isWeeklyRecipient('el-corredor-co-hacienda-ejemplo')).toBe(isWeeklyRecipient('el-corredor'))
  })
})

describe('la co-editora de una edición (mail)', () => {
  const env = { EL_CORREDOR_COEDITORA_NOMBRE: ' Hacienda Ejemplo SA ', EL_CORREDOR_COEDITORA_EDICIONES: '2026-12, 2027-01,2027-02' }

  it('solo en sus ediciones', () => {
    expect(coeditoraDeEdicion('2026-12', env)).toBe('Hacienda Ejemplo SA')
    expect(coeditoraDeEdicion('2027-02', env)).toBe('Hacienda Ejemplo SA')
    expect(coeditoraDeEdicion('2026-11', env)).toBeNull()
    expect(coeditoraDeEdicion(undefined, env)).toBeNull()
  })

  it('sin variables, ninguna', () => {
    expect(coeditoraDeEdicion('2026-12', {})).toBeNull()
    expect(coeditoraDeEdicion('2026-12', { EL_CORREDOR_COEDITORA_EDICIONES: '2026-12' })).toBeNull()
  })
})
