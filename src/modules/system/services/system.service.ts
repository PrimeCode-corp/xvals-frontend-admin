import { apiClient } from '@/shared/api-client'

import { type SystemStatus, systemStatusSchema } from '../types/system.schemas'

export const systemService = {
  async getStatus(): Promise<SystemStatus> {
    const { data } = await apiClient.get<unknown>('/status/')
    return systemStatusSchema.parse(data)
  },
}
