import { apiClient } from '@/shared/api-client'

import { type LoginRequest, type LoginResponse, loginResponseSchema } from '../types/auth.schemas'

export const authService = {
  async login(payload: LoginRequest): Promise<LoginResponse> {
    const { data } = await apiClient.post<unknown>('/auth/login', payload)
    return loginResponseSchema.parse(data)
  },
}
