'use client'

import { useEffect, useRef } from 'react'
import { trackValueEvent } from '@/lib/analytics'

/**
 * Medición del abandono de un formulario de consulta.
 *
 * Del 21 al 23-12-2026 hubo cuatro aperturas de formulario y ningún envío, con
 * visitas normales. `lead_capture_open` dice que alguien empezó y
 * `lead_capture_submit` que terminó; lo que pasa en el medio era invisible.
 * Este hook registra `lead_capture_abandon` una sola vez cuando la persona se va
 * de la página (o la deja en segundo plano) con el formulario abierto y sin
 * enviar, con DOS datos: qué campos tenían algo escrito y cuál fue el último que
 * tocó. Nunca los valores: solo los nombres de los campos.
 *
 * Los campos que la página precarga (provincia, categoría) cuentan como
 * completos aunque la persona no los haya tocado: el dato que importa es el
 * último campo que sí tocó.
 */

/** Nombres de los campos con algo escrito, en el orden en que se declaran. */
export function camposCompletos(campos: Record<string, string>): string[] {
  return Object.keys(campos).filter((k) => (campos[k] ?? '').trim() !== '')
}

/** El campo que cambió entre dos estados, o null si no cambió ninguno. */
export function campoCambiado(
  antes: Record<string, string>,
  ahora: Record<string, string>,
): string | null {
  for (const k of Object.keys(ahora)) {
    if ((antes[k] ?? '') !== (ahora[k] ?? '')) return k
  }
  return null
}

export interface MedirAbandonoOpts {
  /** Origen del formulario (mismo `source` que va a la API). */
  source: string
  /** 'corto' o 'largo', como en `lead_capture_open`. */
  form: 'corto' | 'largo'
  /** ¿La persona ya abrió el formulario? */
  abierto: () => boolean
  /** ¿Ya se envió con éxito? Después de eso no hay abandono. */
  enviado: boolean
  /** Valores actuales de los campos (no se mandan: solo sus nombres). */
  campos: Record<string, string>
}

export function useMedirAbandono({ source, form, abierto, enviado, campos }: MedirAbandonoOpts) {
  const ultimo = useRef<string | null>(null)
  const previo = useRef(campos)
  const emitido = useRef(false)
  // Lo que lee el listener tiene que ser lo último, sin re-suscribirlo en cada tecla.
  const actual = useRef({ source, form, abierto, enviado, campos })
  actual.current = { source, form, abierto, enviado, campos }

  const cambio = campoCambiado(previo.current, campos)
  if (cambio) ultimo.current = cambio
  previo.current = campos

  useEffect(() => {
    function alIrse(momento: 'oculta' | 'salida') {
      const a = actual.current
      // Abierto = hizo clic en «que me contacten» o escribió algo (la variante
      // «section» del formulario largo está siempre a la vista y no tiene clic).
      if (emitido.current || a.enviado || !(a.abierto() || ultimo.current)) return
      emitido.current = true
      trackValueEvent('lead_capture_abandon', {
        meta: {
          source: a.source,
          form: a.form,
          completos: camposCompletos(a.campos).join(','),
          ultimo: ultimo.current ?? '',
          momento,
        },
      })
    }
    const oculta = () => {
      if (document.visibilityState === 'hidden') alIrse('oculta')
    }
    const salida = () => alIrse('salida')
    document.addEventListener('visibilitychange', oculta)
    window.addEventListener('pagehide', salida)
    return () => {
      document.removeEventListener('visibilitychange', oculta)
      window.removeEventListener('pagehide', salida)
    }
  }, [])
}
