import { apiClient } from '@/shared/api-client'

import {
  type LoginRequest,
  type LoginResponse,
  loginResponseSchema,
  messageResponseSchema,
  type ResendCodeResponse,
  resendCodeResponseSchema,
  type Session,
  sessionSchema,
  type ResetLinkInfo,
  validateResetTokenResponseSchema,
} from '../types/auth.schemas'

// Todas las rutas empiezan con `/auth/`: el api-client no intenta renovar la sesión ante sus 401.
export const authService = {
  async login(payload: LoginRequest): Promise<LoginResponse> {
    const { data } = await apiClient.post<unknown>('/auth/login', payload)
    return loginResponseSchema.parse(data)
  },

  async refresh(refreshToken: string): Promise<Session> {
    const { data } = await apiClient.post<unknown>('/auth/refresh', {
      refresh_token: refreshToken,
    })
    return sessionSchema.parse(data)
  },

  async logout(refreshToken: string): Promise<void> {
    await apiClient.post('/auth/logout', { refresh_token: refreshToken })
  },

  async verifyTwoFactor(payload: { desafio: string; codigo: string }): Promise<Session> {
    const { data } = await apiClient.post<unknown>('/auth/2fa/verificar', payload)
    return sessionSchema.parse(data)
  },

  async resendTwoFactor(desafio: string): Promise<ResendCodeResponse> {
    const { data } = await apiClient.post<unknown>('/auth/2fa/reenviar', { desafio })
    return resendCodeResponseSchema.parse(data)
  },

  async forgotPassword(identificador: string): Promise<string> {
    const { data } = await apiClient.post<unknown>('/auth/password/olvide', { identificador })
    return messageResponseSchema.parse(data).mensaje
  },

  /** Comprueba el enlace del correo y dice si es una invitación o una recuperación. */
  async validateResetToken(token: string): Promise<ResetLinkInfo> {
    const { data } = await apiClient.post<unknown>('/auth/password/validar', { token })
    return validateResetTokenResponseSchema.parse(data)
  },

  async resetPassword(payload: { token: string; password: string }): Promise<string> {
    const { data } = await apiClient.post<unknown>('/auth/password/restablecer', payload)
    return messageResponseSchema.parse(data).mensaje
  },
}
