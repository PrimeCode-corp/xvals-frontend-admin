import { apiClient } from '@/shared/api-client'
import { env } from '@/shared/constants/env'

import { type LoginRequest, type LoginResponse, loginResponseSchema } from '../types/auth.schemas'
import { mockLogin } from './auth.mock'

export const authService = {
  async login(payload: LoginRequest): Promise<LoginResponse> {
    // Mientras el backend no tenga login, se emula en el navegador (ver `.env.example`).
    if (env.VITE_AUTH_MOCK) return loginResponseSchema.parse(await mockLogin(payload))

    const { data } = await apiClient.post<unknown>('/auth/login', payload)
    return loginResponseSchema.parse(data)
  },
}
