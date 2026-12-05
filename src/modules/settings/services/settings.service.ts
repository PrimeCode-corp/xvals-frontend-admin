import { apiClient } from '@/shared/api-client'

import {
  type AppSettings,
  appSettingsSchema,
  type UpdateAppSettingsRequest,
} from '../types/settings.schemas'

export const settingsService = {
  async get(): Promise<AppSettings> {
    const { data } = await apiClient.get<unknown>('/configuracion/')
    return appSettingsSchema.parse(data)
  },

  async update(payload: UpdateAppSettingsRequest): Promise<AppSettings> {
    const { data } = await apiClient.patch<unknown>('/configuracion/', payload)
    return appSettingsSchema.parse(data)
  },
}
