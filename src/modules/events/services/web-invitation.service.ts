import { apiClient } from '@/shared/api-client'

import { eventSchema, type QuinceEvent, type WebInvitationStatus } from '../types/events.schemas'
import {
  type EventCredential,
  eventCredentialResponseSchema,
  type IssuedCredential,
  issuedCredentialSchema,
} from '../types/web-invitation.schemas'

export const webInvitationService = {
  /** Anota que la tarjeta se publicó o se retiró: de cualquier estado a cualquier otro. */
  async changeStatus(eventId: number, estado: WebInvitationStatus): Promise<QuinceEvent> {
    const { data } = await apiClient.post<unknown>(`/eventos/${eventId}/invitacion-web/`, {
      estado,
    })
    return eventSchema.parse(data)
  },

  /** `null` si nunca se generó. */
  async getCredential(eventId: number): Promise<EventCredential | null> {
    const { data } = await apiClient.get<unknown>(`/eventos/${eventId}/credencial/`)
    return eventCredentialResponseSchema.parse(data).credencial
  },

  /** 409 `credencial_existente` si ya hay una activa. Reemplaza a la revocada. */
  async generateCredential(eventId: number): Promise<IssuedCredential> {
    const { data } = await apiClient.post<unknown>(`/eventos/${eventId}/credencial/`)
    return issuedCredentialSchema.parse(data)
  },

  /** Mismo AUTH TOKEN y otro SECRET TOKEN. 409 `sin_credencial` si no hay una activa. */
  async rotateCredential(eventId: number): Promise<IssuedCredential> {
    const { data } = await apiClient.post<unknown>(`/eventos/${eventId}/credencial/rotar/`)
    return issuedCredentialSchema.parse(data)
  },

  async revokeCredential(eventId: number): Promise<EventCredential | null> {
    const { data } = await apiClient.post<unknown>(`/eventos/${eventId}/credencial/revocar/`)
    return eventCredentialResponseSchema.parse(data).credencial
  },
}
