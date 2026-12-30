import { type EventId, eventParams } from '@/modules/events'
import { apiClient } from '@/shared/api-client'

import {
  type AppSettings,
  appSettingsSchema,
  type UpdateAppSettingsRequest,
} from '../types/settings.schemas'

export const settingsService = {
  async get(eventId: EventId): Promise<AppSettings> {
    const { data } = await apiClient.get<unknown>('/configuracion/', {
      params: eventParams(eventId),
    })
    return appSettingsSchema.parse(data)
  },

  async update(eventId: EventId, payload: UpdateAppSettingsRequest): Promise<AppSettings> {
    const { data } = await apiClient.patch<unknown>('/configuracion/', payload, {
      params: eventParams(eventId),
    })
    return appSettingsSchema.parse(data)
  },
}
