import { z } from 'zod'
import { PROVINCIAS_FORM } from './leads/contexto-pagina'

export const AUTORIZACION_SERVICIO =
  'Autorizo a Consignatarias (Memola Medios S.A.S.) a registrar mi nombre, teléfono y datos del pedido para contactarme únicamente por este pedido. El pedido no se vende.'

export const usos = ['bebida de hacienda', 'riego', 'casa'] as const
export const motivos = ['sucesión', 'venta', 'división', 'otro'] as const

const texto = z.string().trim().min(2).max(120).regex(/\p{L}/u).regex(/^[^\r\n]+$/)
const comunes = {
  intent: z.literal('pedido-servicio'),
  localidad: texto,
  provincia: z.enum(PROVINCIAS_FORM),
  hectareas: z.number().positive().optional(),
  detalle: z.string().trim().min(1).max(500),
  nombre: texto,
  telefono: z.string().trim().max(40).regex(/^\+?[\d ().-]+$/)
    .refine(v => /^\d{8,15}$/.test(v.replace(/\D/g, ''))),
  consentimiento: z.literal(true),
  texto_consentimiento: z.literal(AUTORIZACION_SERVICIO),
}

export const pedidoServicio = z.discriminatedUnion('servicio', [
  z.strictObject({
    ...comunes, servicio: z.literal('perforacion'),
    uso: z.enum(usos), hay_perforacion: z.boolean(),
  }),
  z.strictObject({
    ...comunes, servicio: z.literal('mensura'), motivo: z.enum(motivos),
  }),
])

export type PedidoServicio = z.infer<typeof pedidoServicio>
type SinIntent<T> = T extends unknown ? Omit<T, 'intent'> : never
export type DatosPedidoServicio = SinIntent<PedidoServicio>
