import { type EventId, eventParams } from '@/modules/events'
import { apiClient } from '@/shared/api-client'

import { type AssistantReply, assistantReplySchema } from '../types/assistant.schemas'

export const assistantService = {
  async ask(eventId: EventId, message: string): Promise<AssistantReply> {
    const { data } = await apiClient.post<unknown>(
      '/chat/',
      { message },
      {
        params: eventParams(eventId),
      },
    )
    return assistantReplySchema.parse(data)
  },
}
