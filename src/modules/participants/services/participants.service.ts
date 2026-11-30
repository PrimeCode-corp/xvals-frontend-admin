import { apiClient } from '@/shared/api-client'
import { filenameFromDisposition } from '@/shared/utils/download-file'

import {
  type CreateParticipantRequest,
  type Participant,
  participantListSchema,
  participantSchema,
  type SendInvitationResult,
  sendInvitationResultSchema,
  type UpdateParticipantRequest,
} from '../types/participants.schemas'

/**
 * Se sigue enviando por compatibilidad, pero el backend ya no lo usa: arma el enlace
 * con su dominio de invitación (`INVITACION_BASE_URL`, https://www.xvals.net).
 */
const baseUrl = () => window.location.origin

/** El backend responde `{ success: false, error }` cuando el proveedor rechaza el envío. */
function assertSent(result: SendInvitationResult): SendInvitationResult {
  if (!result.success) throw new Error(result.error || 'Error desconocido')
  return result
}

export const participantsService = {
  async list(): Promise<Participant[]> {
    const { data } = await apiClient.get<unknown>('/invitados/')
    return participantListSchema.parse(data)
  },

  async create(payload: CreateParticipantRequest): Promise<Participant> {
    const { data } = await apiClient.post<unknown>('/invitados/', payload)
    return participantSchema.parse(data)
  },

  async update(id: number, payload: UpdateParticipantRequest): Promise<Participant> {
    const { data } = await apiClient.patch<unknown>(`/invitados/${id}/`, payload)
    return participantSchema.parse(data)
  },

  async remove(id: number): Promise<void> {
    await apiClient.delete(`/invitados/${id}/`)
  },

  /** Excel (.xlsx) con DNI, nombre, apellidos, correo y teléfono de todos los participantes. */
  async exportExcel(): Promise<{ blob: Blob; filename: string }> {
    const response = await apiClient.get<Blob>('/invitados/exportar/', {
      responseType: 'blob',
      timeout: 60_000,
    })
    const today = new Date().toISOString().slice(0, 10)
    return {
      blob: response.data,
      filename: filenameFromDisposition(
        response.headers['content-disposition'] as string | undefined,
        `participantes_${today}.xlsx`,
      ),
    }
  },

  async sendWhatsApp(id: number): Promise<SendInvitationResult> {
    const { data } = await apiClient.post<unknown>(`/invitados/${id}/enviar-waba/`, {
      use_text_fallback: false,
      base_url: baseUrl(),
    })
    return assertSent(sendInvitationResultSchema.parse(data))
  },

  async sendEmail(id: number): Promise<SendInvitationResult> {
    const { data } = await apiClient.post<unknown>(`/invitados/${id}/enviar-correo/`, {
      base_url: baseUrl(),
    })
    return assertSent(sendInvitationResultSchema.parse(data))
  },
}
