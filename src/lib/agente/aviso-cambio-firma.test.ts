import { describe, expect, it } from 'vitest'
import { avisaCambioDeFirma, debeEscalar, esAutomatica } from './reglas'

// Caso real: 04-12-2026, haciendasvillaguay@viguay.com.ar → agente@consignatarias.com.
// El modelo lo leyó como «automatica», escalar=false, y nadie lo vio en 4 días.
const AVISO_UMC = `Informamos que la firma Haciendas Villaguay SRL ha modificado su razón
social a Urioste Canessa SRL manteniendo mismo CUIT (30-58511655-2).
Las nuevas vías de comunicación son:
- Información General: info@uriostecanessa.com`

describe('aviso de cambio de datos de la firma', () => {
  it('el aviso real de Urioste Canessa escala aunque el modelo diga automatica', () => {
    expect(avisaCambioDeFirma(AVISO_UMC)).toBe(true)
    expect(debeEscalar({ tipo: 'automatica', escalar: false }, AVISO_UMC)).toBe(true)
  })

  it('escala aunque el cambio venga solo en el asunto', () => {
    expect(debeEscalar({ tipo: 'automatica' }, 'Ver adjunto', 'Nuevo CBU')).toBe(true)
    expect(debeEscalar({ tipo: 'acepta' }, 'ACEPTO', 'Re: 40 terneros en El Rabón')).toBe(false)
  })

  it('reconoce cambios de cuenta bancaria, CUIT y correo', () => {
    expect(avisaCambioDeFirma('Les informamos nuestro nuevo CBU para transferencias')).toBe(true)
    expect(avisaCambioDeFirma('Por cambio de cuenta bancaria, los pagos van a...')).toBe(true)
    expect(avisaCambioDeFirma('Desde hoy la razón social pasa a ser Pérez SA')).toBe(true)
    expect(avisaCambioDeFirma('Nuevos correos de contacto: ventas@x.com')).toBe(true)
  })

  it('no confunde respuestas comunes con un cambio de firma', () => {
    expect(avisaCambioDeFirma('ACEPTO')).toBe(false)
    expect(avisaCambioDeFirma('No, gracias. Saludos, Consignataria Hasenkamp SRL')).toBe(false)
    expect(avisaCambioDeFirma('¿Me pasan el mail del productor?')).toBe(false)
    expect(avisaCambioDeFirma('Estoy fuera de la oficina hasta el lunes')).toBe(false)
  })

  it('un fuera de oficina sigue siendo automática y no escala', () => {
    expect(esAutomatica('Respuesta automática', 'Estoy de vacaciones')).toBe(true)
    expect(debeEscalar({ tipo: 'automatica' }, 'Estoy fuera de la oficina')).toBe(false)
  })
})
