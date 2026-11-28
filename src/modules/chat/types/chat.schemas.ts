import { z } from 'zod'

import { deliveryStatusSchema } from '@/modules/participants'

// Respuestas de la API

/** Mensaje de WhatsApp de la conversación con un invitado. */
export const chatMessageSchema = z.object({
  id: z.number(),
  /** `anfitrion` = enviado desde el panel; cualquier otro valor = el invitado. */
  remitente: z.string(),
  texto: z.string(),
  estado: deliveryStatusSchema.nullish(),
  error_detalle: z.string().nullish(),
  creado_en: z.string(),
})

export const chatMessageListSchema = z.array(chatMessageSchema)

export const chatSendResultSchema = z.object({
  success: z.boolean().nullish(),
  error: z.string().nullish(),
})

// Formulario

export const chatComposerFormSchema = z.object({
  texto: z.string().trim().min(1, 'Escribe un mensaje'),
})

export type ChatMessage = z.infer<typeof chatMessageSchema>
export type ChatSendResult = z.infer<typeof chatSendResultSchema>
export type ChatComposerFormValues = z.infer<typeof chatComposerFormSchema>
