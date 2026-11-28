import { apiClient } from '@/shared/api-client'

import { type AssistantReply, assistantReplySchema } from '../types/assistant.schemas'

export const assistantService = {
  async ask(message: string): Promise<AssistantReply> {
    const { data } = await apiClient.post<unknown>('/chat/', { message })
    return assistantReplySchema.parse(data)
  },
}
