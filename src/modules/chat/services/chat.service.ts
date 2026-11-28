import { apiClient } from '@/shared/api-client'

import {
  type ChatMessage,
  chatMessageListSchema,
  chatSendResultSchema,
} from '../types/chat.schemas'

export const chatService = {
  async listMessages(participantId: number): Promise<ChatMessage[]> {
    const { data } = await apiClient.get<unknown>(`/invitados/${participantId}/mensajes/`)
    return chatMessageListSchema.parse(data)
  },

  /** Envía un mensaje libre. El backend lo guarda en el historial aunque WhatsApp lo rechace. */
  async sendMessage(participantId: number, texto: string): Promise<void> {
    const { data } = await apiClient.post<unknown>(`/invitados/${participantId}/mensajes/`, {
      texto,
    })
    const result = chatSendResultSchema.parse(data)
    if (!result.success) {
      throw new Error(
        result.error || 'Mensaje guardado en el historial (revisa las credenciales de WhatsApp)',
      )
    }
  },

  /** Simula que el invitado responde (pruebas sin WhatsApp real). */
  async simulateReply(participantId: number, texto: string): Promise<void> {
    await apiClient.post(`/invitados/${participantId}/simular-respuesta/`, { texto })
  },
}
