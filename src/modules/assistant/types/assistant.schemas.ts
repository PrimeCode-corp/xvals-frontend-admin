import { z } from 'zod'

// Respuesta de POST /chat/

export const assistantReplySchema = z.object({
  reply: z.string(),
  suggestions: z.array(z.string()).nullish(),
})

// Formulario

export const assistantMessageFormSchema = z.object({
  message: z.string().trim().min(1, 'Escribe tu consulta'),
})

export type AssistantReply = z.infer<typeof assistantReplySchema>
export type AssistantMessageFormValues = z.infer<typeof assistantMessageFormSchema>

/** Mensaje de la conversación con el asistente (solo existe en el navegador). */
export interface IAssistantMessage {
  id: number
  sender: 'user' | 'assistant'
  text: string
  timestamp: string
}
