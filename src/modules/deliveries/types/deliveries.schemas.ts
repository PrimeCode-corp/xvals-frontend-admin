import { z } from 'zod'

import { deliveryStatusSchema, emailOutcomeSchema, sendBatchShape } from '@/modules/participants'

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
  /** Referencia corta del invitado, para soporte. Con un backend anterior no llega. */
  invitado_referencia: z.string().default(''),
  destino: z.string().nullish(),
  proveedor_id: z.string().nullish(),
  enviado_en: z.string().nullish(),
  creado_en: z.string(),
  error_codigo: z.union([z.string(), z.number()]).nullish(),
  error_detalle: z.string().nullish(),
  /** No se sabe si llegó. */
  dudoso: z.boolean().nullish(),
})

export const deliveryListSchema = z.array(deliverySchema)

export const massSendResultSchema = z.object({
  ...sendBatchShape,
  /** Omitidos por no tener correo. No cuentan como fallidos. */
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
        resultado: emailOutcomeSchema.nullish(),
      }),
    )
    .nullish(),
})

/** Un envío por tandas que quedó a medias (`GET /envios/lotes/`, de las últimas 24 h). */
export const pendingBatchSchema = z.object({
  id: z.number(),
  /** `invitacion`, `pedir_datos`, `avisar_datos` o `cancelacion`; uno nuevo no rompe la lista. */
  tipo: z.string(),
  creado_en: z.string(),
  /** Incluye a los `en_curso`. */
  pendientes: z.number(),
  /** A cuántos les está enviando otra petición ahora mismo. */
  en_curso: z.number().default(0),
  acumulado: z.object({ enviados: z.number(), fallidos: z.number(), dudosos: z.number() }),
})

export const pendingBatchListSchema = z.array(pendingBatchSchema)

// Formulario de envío masivo

export const massSendFormSchema = z.object({
  audience: massSendAudienceSchema,
  /** Omite a quienes ya tienen un envío exitoso por correo. Desmarcado, reenvía. */
  skipAlreadySent: z.boolean(),
})

export type DeliveryChannel = z.infer<typeof deliveryChannelSchema>
export type MassSendAudience = z.infer<typeof massSendAudienceSchema>
export type Delivery = z.infer<typeof deliverySchema>
export type MassSendResult = z.infer<typeof massSendResultSchema>
export type PendingBatch = z.infer<typeof pendingBatchSchema>
export type MassSendFormValues = z.infer<typeof massSendFormSchema>
