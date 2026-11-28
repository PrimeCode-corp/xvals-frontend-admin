import { z } from 'zod'

import { deliveryStatusSchema } from '@/modules/participants'

export const deliveryChannelSchema = z.enum(['whatsapp', 'correo'])

// Respuestas de la API

/** Un mensaje emitido (GET /envios/). */
export const deliverySchema = z.object({
  id: z.number(),
  canal: deliveryChannelSchema,
  estado: deliveryStatusSchema.nullish(),
  invitado_nombre: z.string().nullish(),
  destino: z.string().nullish(),
  proveedor_id: z.string().nullish(),
  enviado_en: z.string().nullish(),
  creado_en: z.string(),
  error_codigo: z.union([z.string(), z.number()]).nullish(),
  error_detalle: z.string().nullish(),
})

export const deliveryListSchema = z.array(deliverySchema)

export const massSendResultSchema = z.object({
  total_procesados: z.number(),
  enviados_exitosos: z.number(),
  fallidos: z.number(),
  detalles: z
    .array(
      z.object({
        invitado_id: z.number(),
        nombre: z.string(),
        resultado: z
          .object({
            success: z.boolean(),
            error: z.string().nullish(),
          })
          .nullish(),
      }),
    )
    .nullish(),
})

// Formulario de envío masivo

export const massSendFormSchema = z.object({
  channel: deliveryChannelSchema,
  /** Solo WhatsApp: texto directo si la plantilla aún no está aprobada por Meta. */
  useTextFallback: z.boolean(),
})

export type DeliveryChannel = z.infer<typeof deliveryChannelSchema>
export type Delivery = z.infer<typeof deliverySchema>
export type MassSendResult = z.infer<typeof massSendResultSchema>
export type MassSendFormValues = z.infer<typeof massSendFormSchema>
