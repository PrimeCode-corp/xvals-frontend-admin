import { apiClient } from '@/shared/api-client'
import { filenameFromDisposition } from '@/shared/utils/download-file'

import {
  type CancelInvitationResult,
  cancelInvitationResultSchema,
  type CreateParticipantRequest,
  type DeleteManyResult,
  deleteManyResultSchema,
  type EnrollmentInfo,
  enrollmentInfoSchema,
  type EnrollResult,
  enrollResultSchema,
  type ExportColumn,
  exportColumnsSchema,
  type IEnrollRequest,
  type IExportRequest,
  type ImportFixRow,
  type ImportResult,
  type IRequestMissingDataRequest,
  type RequestMissingDataResult,
  requestMissingDataResultSchema,
  importResultSchema,
  type NoticeChannel,
  type NoticeResult,
  noticeResultSchema,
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

/** Los avisos se envían de forma síncrona: la respuesta llega al terminar. */
const NOTICE_TIMEOUT = 300_000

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

  /** Elimina (borrado lógico) varios participantes a la vez. Con `noticeChannel`, les avisa. */
  async removeMany(ids: number[], noticeChannel?: NoticeChannel): Promise<DeleteManyResult> {
    const { data } = await apiClient.post<unknown>(
      '/invitados/eliminar/',
      noticeChannel ? { ids, avisar: true, canal: noticeChannel } : { ids },
      noticeChannel ? { timeout: NOTICE_TIMEOUT } : undefined,
    )
    return deleteManyResultSchema.parse(data)
  },

  /** Cancela la invitación: estado `cancelado` y enlace anulado. Con `noticeChannel`, le avisa. */
  async cancelInvitation(
    id: number,
    noticeChannel?: NoticeChannel,
  ): Promise<CancelInvitationResult> {
    const { data } = await apiClient.post<unknown>(
      `/invitados/${id}/cancelar/`,
      noticeChannel ? { avisar: true, canal: noticeChannel } : { avisar: false },
      noticeChannel ? { timeout: NOTICE_TIMEOUT } : undefined,
    )
    return cancelInvitationResultSchema.parse(data)
  },

  /** Deshace la cancelación: vuelve al estado y los pases que tenía. No envía nada. */
  async reactivateInvitation(id: number): Promise<Participant> {
    const { data } = await apiClient.post<unknown>(`/invitados/${id}/reactivar/`)
    return participantSchema.parse(data)
  },

  /** Envía a los invitados sus datos actualizados, con el enlace a su invitación. */
  async notifyUpdatedData(ids: number[], canal: NoticeChannel): Promise<NoticeResult> {
    const { data } = await apiClient.post<unknown>(
      '/invitados/avisar-datos/',
      { invitado_ids: ids, canal },
      { timeout: NOTICE_TIMEOUT },
    )
    return noticeResultSchema.parse(data)
  },

  /** Columnas que este usuario puede exportar, en el orden del Excel. */
  async exportColumns(): Promise<ExportColumn[]> {
    const { data } = await apiClient.get<unknown>('/invitados/exportar/columnas/')
    return exportColumnsSchema.parse(data).columnas
  },

  /**
   * Excel (.xlsx) con las columnas elegidas. Con `onlyIncomplete`, solo los participantes con datos
   * faltantes (`incompletos=1`); con `status`, solo los de ese estado.
   */
  async exportExcel({
    columns,
    onlyIncomplete,
    status,
  }: IExportRequest): Promise<{ blob: Blob; filename: string }> {
    const response = await apiClient.get<Blob>('/invitados/exportar/', {
      params: {
        columnas: columns.join(','),
        incompletos: onlyIncomplete ? 1 : undefined,
        estado: status,
      },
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
  async importExcel(file: File): Promise<ImportResult> {
    const form = new FormData()
    form.append('archivo', file)
    const { data } = await apiClient.post<unknown>('/invitados/importar/', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 120_000,
    })
    return importResultSchema.parse(data)
  },

  /** Reintenta las filas corregidas en el panel (las que no se pudieron importar). */
  async importRows(rows: ImportFixRow[]): Promise<ImportResult> {
    const { data } = await apiClient.post<unknown>(
      '/invitados/importar/',
      { filas: rows },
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

  /** Qué debe pedir el formulario de inscripción de este invitado (reglas del backend). */
  async enrollment(id: number): Promise<EnrollmentInfo> {
    const { data } = await apiClient.get<unknown>(`/invitados/${id}/inscripcion/`)
    return enrollmentInfoSchema.parse(data)
  },

  /**
   * Registra la inscripción en nombre del invitado (queda confirmado). Con `avisar`, el backend le
   * envía la confirmación de asistencia antes de responder.
   */
  async enroll(id: number, payload: IEnrollRequest): Promise<EnrollResult> {
    const { data } = await apiClient.post<unknown>(
      `/invitados/${id}/inscribir/`,
      payload,
      payload.avisar ? { timeout: NOTICE_TIMEOUT } : undefined,
    )
    return enrollResultSchema.parse(data)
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
