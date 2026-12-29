import { describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/supabase', () => ({ requireServiceClient: vi.fn() }))
vi.mock('@/lib/email', () => ({ sendDemandaLeadInternal: vi.fn(), sendDemandaMatchAlert: vi.fn() }))

import { coincideZona, normalizarTexto, zonasPedidas } from './demanda'

describe('zonas pedidas por el comprador', () => {
  it('separa varias provincias en un mismo pedido', () => {
    expect(zonasPedidas('Buenos Aires Entre Ríos').sort()).toEqual(['buenos aires', 'entre rios'])
    expect(zonasPedidas('Buenos Aires Santa Fe Sur').sort()).toEqual(['buenos aires', 'santa fe'])
  })

  it('no confunde Santa Fe con Santa Cruz ni San Luis con San Juan', () => {
    expect(zonasPedidas('Santa Cruz')).toEqual(['santa cruz'])
    expect(zonasPedidas('San Juan')).toEqual(['san juan'])
  })

  it('reconoce los alias de Buenos Aires', () => {
    expect(zonasPedidas('Bs. As.')).toEqual(['buenos aires'])
  })

  it('sin provincia conocida, deja el texto como zona libre', () => {
    expect(zonasPedidas('Victorica')).toEqual(['victorica'])
    expect(zonasPedidas('  ')).toEqual([])
    expect(zonasPedidas(null)).toEqual([])
  })

  it('compara sin acentos ni mayúsculas', () => {
    expect(normalizarTexto('ENTRE RÍOS')).toBe('entre rios')
    expect(coincideZona(['entre rios'], 'Entre Ríos', 'Villaguay')).toBe(true)
    expect(coincideZona(['cordoba'], 'Córdoba', 'Río Cuarto')).toBe(true)
  })

  it('un pedido de dos provincias coincide con remates de cualquiera de las dos', () => {
    const zonas = zonasPedidas('Buenos Aires Entre Ríos')
    expect(coincideZona(zonas, 'Entre Ríos', 'Villaguay')).toBe(true)
    expect(coincideZona(zonas, 'Buenos Aires', 'Ayacucho')).toBe(true)
    expect(coincideZona(zonas, 'Corrientes', 'Mercedes')).toBe(false)
  })

  it('sin zona pedida, coincide con todo', () => {
    expect(coincideZona([], 'Corrientes', 'Mercedes')).toBe(true)
  })
})
