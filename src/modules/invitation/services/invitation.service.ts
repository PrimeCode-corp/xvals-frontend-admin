import { apiClient } from '@/shared/api-client'

import {
  type Invitation,
  type InvitationResponseRequest,
  type InvitationResponseResult,
  invitationResponseResultSchema,
  invitationSchema,
} from '../types/invitation.schemas'

export const invitationService = {
  async getByToken(token: string): Promise<Invitation> {
    const { data } = await apiClient.get<unknown>(`/invitados/token/${token}/`)
    return invitationSchema.parse(data)
  },

  async respond(
    token: string,
    payload: InvitationResponseRequest,
  ): Promise<InvitationResponseResult> {
    const { data } = await apiClient.post<unknown>(`/invitados/token/${token}/`, payload)
    const result = invitationResponseResultSchema.parse(data)
    if (!result.success) throw new Error(result.error || 'No se pudo guardar la confirmación.')
    return result
  },
}
