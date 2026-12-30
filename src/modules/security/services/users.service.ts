import { apiClient } from '@/shared/api-client'

import {
  closeUserSessionsResponseSchema,
  type CreateUserRequest,
  type CreateUserResponse,
  createUserResponseSchema,
  type InvitationResult,
  invitationResultSchema,
  type ManagedUser,
  managedUserSchema,
  managedUsersSchema,
  type UpdateUserRequest,
} from '../types/security.schemas'

/** Usuarios del panel: el backend decide a quiénes ve cada rol. */
export const usersService = {
  async getUsers(): Promise<ManagedUser[]> {
    const { data } = await apiClient.get<unknown>('/usuarios/')
    return managedUsersSchema.parse(data)
  },

  /** Crea el usuario y le envía la invitación por correo (`invitacion.enviada`). */
  async createUser(payload: CreateUserRequest): Promise<CreateUserResponse> {
    const { data } = await apiClient.post<unknown>('/usuarios/', payload)
    return createUserResponseSchema.parse(data)
  },

  async updateUser({
    id,
    changes,
  }: {
    id: string
    changes: UpdateUserRequest
  }): Promise<ManagedUser> {
    const { data } = await apiClient.patch<unknown>(`/usuarios/${id}/`, changes)
    return managedUserSchema.parse(data)
  },

  async resendInvitation(id: string): Promise<InvitationResult> {
    const { data } = await apiClient.post<unknown>(`/usuarios/${id}/reenviar-invitacion/`)
    return invitationResultSchema.parse(data)
  },

  /** Cierra todas las sesiones del usuario; devuelve cuántas. */
  async closeUserSessions(id: string): Promise<number> {
    const { data } = await apiClient.post<unknown>(`/usuarios/${id}/cerrar-sesiones/`)
    return closeUserSessionsResponseSchema.parse(data).cerradas
  },
}
