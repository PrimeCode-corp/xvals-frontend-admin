import { apiClient } from '@/shared/api-client'

import {
  type Account,
  accountSchema,
  type ActiveSession,
  activeSessionsSchema,
  type ChangePasswordResponse,
  changePasswordResponseSchema,
  closeOtherSessionsResponseSchema,
  type TwoFactorRequestResponse,
  twoFactorRequestResponseSchema,
  type UpdateAccountRequest,
} from '../types/security.schemas'

// Rutas bajo /cuenta/: un 401 aquí sí renueva la sesión (no son /auth/*).
export const securityService = {
  async getAccount(): Promise<Account> {
    const { data } = await apiClient.get<unknown>('/cuenta/')
    return accountSchema.parse(data)
  },

  async updateAccount(payload: UpdateAccountRequest): Promise<Account> {
    const { data } = await apiClient.patch<unknown>('/cuenta/', payload)
    return accountSchema.parse(data)
  },

  async changePassword(payload: {
    password_actual: string
    password_nueva: string
  }): Promise<ChangePasswordResponse> {
    const { data } = await apiClient.post<unknown>('/cuenta/password/', payload)
    return changePasswordResponseSchema.parse(data)
  },

  async requestTwoFactor(): Promise<TwoFactorRequestResponse> {
    const { data } = await apiClient.post<unknown>('/cuenta/2fa/solicitar/', {})
    return twoFactorRequestResponseSchema.parse(data)
  },

  async confirmTwoFactor(codigo: string): Promise<Account> {
    const { data } = await apiClient.post<unknown>('/cuenta/2fa/confirmar/', { codigo })
    return accountSchema.parse(data)
  },

  async disableTwoFactor(passwordActual: string): Promise<Account> {
    const { data } = await apiClient.post<unknown>('/cuenta/2fa/desactivar/', {
      password_actual: passwordActual,
    })
    return accountSchema.parse(data)
  },

  async getSessions(): Promise<ActiveSession[]> {
    const { data } = await apiClient.get<unknown>('/cuenta/sesiones/')
    return activeSessionsSchema.parse(data)
  },

  async closeSession(id: number): Promise<void> {
    await apiClient.delete(`/cuenta/sesiones/${id}/`)
  },

  async closeOtherSessions(): Promise<number> {
    const { data } = await apiClient.post<unknown>('/cuenta/sesiones/cerrar-otras/', {})
    return closeOtherSessionsResponseSchema.parse(data).cerradas
  },
}
