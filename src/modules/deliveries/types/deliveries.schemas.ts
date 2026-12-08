import { z } from 'zod'

import { deliveryStatusSchema } from '@/modules/participants'

export const deliveryChannelSchema = z.enum(['whatsapp', 'correo'])

/** A quién va el envío masivo: todos los invitados activos o solo los `pendiente`. */
export const massSendAudienceSchema = z.enum(['todos', 'pendientes'])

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
  /** Omitidos sin el dato del canal (celular para WhatsApp, correo para correo). No cuentan como fallidos. */
  omitidos_sin_dato: z.number().nullish(),
  /** Con la invitación bloqueada por datos faltantes: no se les envía. */
  omitidos_datos_incompletos: z
    .number()
    .nullish()
    .transform((value) => value ?? 0),
  /** Con la invitación cancelada: no se les envía. */
  omitidos_cancelados: z
    .number()
    .nullish()
    .transform((value) => value ?? 0),
  /** Filtros que aplicó el backend (ausente en versiones anteriores). */
  filtros: z
    .object({
      destinatarios: massSendAudienceSchema,
      omitir_enviados: z.boolean(),
    })
    .nullish(),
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
  audience: massSendAudienceSchema,
  /** Omite a quienes ya tienen un envío exitoso por el canal. Desmarcado, reenvía. */
  skipAlreadySent: z.boolean(),
  /** Solo WhatsApp: texto directo si la plantilla aún no está aprobada por Meta. */
  useTextFallback: z.boolean(),
})

export type DeliveryChannel = z.infer<typeof deliveryChannelSchema>
export type MassSendAudience = z.infer<typeof massSendAudienceSchema>
export type Delivery = z.infer<typeof deliverySchema>
export type MassSendResult = z.infer<typeof massSendResultSchema>
export type MassSendFormValues = z.infer<typeof massSendFormSchema>
