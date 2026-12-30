import { type EventId, eventParams } from '@/modules/events'
import { apiClient } from '@/shared/api-client'

import { type SystemStatus, systemStatusSchema } from '../types/system.schemas'

export const systemService = {
  async getStatus(eventId: EventId): Promise<SystemStatus> {
    const { data } = await apiClient.get<unknown>('/status/', { params: eventParams(eventId) })
    return systemStatusSchema.parse(data)
  },
}
