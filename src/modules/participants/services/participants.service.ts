import { apiClient } from '@/shared/api-client'
import { filenameFromDisposition } from '@/shared/utils/download-file'

import {
  type CreateParticipantRequest,
  type DeleteManyResult,
  deleteManyResultSchema,
  type ImportFixRow,
  type ImportMode,
  type ImportResult,
  type IRequestMissingDataRequest,
  type RequestMissingDataResult,
  requestMissingDataResultSchema,
  importResultSchema,
  type Participant,
  participantListSchema,
  type ParticipantResponse,
  participantResponseListSchema,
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

  /** Borrado lógico: el participante deja de listarse, pero el backend conserva su historial. */
  async remove(id: number): Promise<void> {
    await apiClient.delete(`/invitados/${id}/`)
  },

  /** Elimina (borrado lógico) varios participantes a la vez. */
  async removeMany(ids: number[]): Promise<DeleteManyResult> {
    const { data } = await apiClient.post<unknown>('/invitados/eliminar/', { ids })
    return deleteManyResultSchema.parse(data)
  },

  /**
   * Excel (.xlsx) con las columnas de los campos activos. Con `onlyIncomplete`, solo los
   * participantes con datos faltantes (`?incompletos=1`).
   */
  async exportExcel(onlyIncomplete = false): Promise<{ blob: Blob; filename: string }> {
    const response = await apiClient.get<Blob>('/invitados/exportar/', {
      params: onlyIncomplete ? { incompletos: 1 } : undefined,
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

  /** Importa participantes desde un Excel con el formato de la exportación. */
  async importExcel(file: File, mode: ImportMode = 'registrar'): Promise<ImportResult> {
    const form = new FormData()
    form.append('archivo', file)
    if (mode === 'completar') form.append('modo', 'completar')
    const { data } = await apiClient.post<unknown>('/invitados/importar/', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 120_000,
    })
    return importResultSchema.parse(data)
  },

  /** Reintenta las filas corregidas en el panel (las que no se pudieron importar). */
  async importRows(rows: ImportFixRow[], mode: ImportMode = 'registrar'): Promise<ImportResult> {
    const { data } = await apiClient.post<unknown>(
      '/invitados/importar/',
      mode === 'completar' ? { filas: rows, modo: 'completar' } : { filas: rows },
      { timeout: 120_000 },
    )
    return importResultSchema.parse(data)
  },

  /**
   * Pide a los invitados que completen sus datos faltantes (correo propio o la invitación por
   * WhatsApp con el enlace a `/i/<token>/datos`). Síncrono, como el envío masivo.
   */
  async requestMissingData(payload: IRequestMissingDataRequest): Promise<RequestMissingDataResult> {
    const { data } = await apiClient.post<unknown>('/invitados/pedir-datos/', payload, {
      timeout: 300_000,
    })
    return requestMissingDataResultSchema.parse(data)
  },

  /** Historial de respuestas del invitado, de la más reciente a la más antigua. */
  async responses(id: number): Promise<ParticipantResponse[]> {
    const { data } = await apiClient.get<unknown>(`/invitados/${id}/respuestas/`)
    return participantResponseListSchema.parse(data)
  },

  /**
   * Deja al invitado sin respuesta vigente (vuelve a pendiente). Sus datos de registro se
   * conservan y la respuesta queda en el historial.
   */
  async clearResponse(id: number): Promise<Participant> {
    const { data } = await apiClient.post<unknown>(`/invitados/${id}/limpiar-respuesta/`)
    return participantSchema.parse(data)
  },

  /** La vigente pasa a ser la respuesta anterior (recién limpiado: la más reciente). */
  async revertResponse(id: number): Promise<Participant> {
    const { data } = await apiClient.post<unknown>(`/invitados/${id}/revertir-respuesta/`)
    return participantSchema.parse(data)
  },

  /** Esa respuesta del historial pasa a ser la vigente. */
  async restoreResponse(id: number, responseId: number): Promise<Participant> {
    const { data } = await apiClient.post<unknown>(
      `/invitados/${id}/respuestas/${responseId}/restaurar/`,
    )
    return participantSchema.parse(data)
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
