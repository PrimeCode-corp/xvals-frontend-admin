import { type EventId, eventParams } from '@/modules/events'
import { apiClient } from '@/shared/api-client'

import {
  type ChatMessage,
  chatMessageListSchema,
  chatSendResultSchema,
} from '../types/chat.schemas'

export const chatService = {
  async listMessages(eventId: EventId, participantId: number): Promise<ChatMessage[]> {
    const { data } = await apiClient.get<unknown>(`/invitados/${participantId}/mensajes/`, {
      params: eventParams(eventId),
    })
    return chatMessageListSchema.parse(data)
  },

  /** Envía un mensaje libre. El backend lo guarda en el historial aunque WhatsApp lo rechace. */
  async sendMessage(eventId: EventId, participantId: number, texto: string): Promise<void> {
    const { data } = await apiClient.post<unknown>(
      `/invitados/${participantId}/mensajes/`,
      {
        texto,
      },
      { params: eventParams(eventId) },
    )
    const result = chatSendResultSchema.parse(data)
    if (!result.success) {
      throw new Error(
        result.error || 'Mensaje guardado en el historial (revisa las credenciales de WhatsApp)',
      )
    }
  },

  /** Simula que el invitado responde (pruebas sin WhatsApp real). */
  async simulateReply(eventId: EventId, participantId: number, texto: string): Promise<void> {
    await apiClient.post(
      `/invitados/${participantId}/simular-respuesta/`,
      { texto },
      { params: eventParams(eventId) },
    )
  },
}
