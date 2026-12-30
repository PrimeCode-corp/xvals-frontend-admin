import { type EventId, eventParams } from '@/modules/events'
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

/** Los avisos se envían de forma síncrona: la respuesta llega al terminar. */
const NOTICE_TIMEOUT = 300_000

/** El backend responde `{ success: false, error }` cuando el proveedor rechaza el envío. */
function assertSent(result: SendInvitationResult): SendInvitationResult {
  if (!result.success) throw new Error(result.error || 'Error desconocido')
  return result
}

export const participantsService = {
  async list(eventId: EventId): Promise<Participant[]> {
    const { data } = await apiClient.get<unknown>('/invitados/', { params: eventParams(eventId) })
    return participantListSchema.parse(data)
  },

  async create(eventId: EventId, payload: CreateParticipantRequest): Promise<Participant> {
    const { data } = await apiClient.post<unknown>('/invitados/', payload, {
      params: eventParams(eventId),
    })
    return participantSchema.parse(data)
  },

  async update(
    eventId: EventId,
    id: number,
    payload: UpdateParticipantRequest,
  ): Promise<Participant> {
    const { data } = await apiClient.patch<unknown>(`/invitados/${id}/`, payload, {
      params: eventParams(eventId),
    })
    return participantSchema.parse(data)
  },

  /** Borrado lógico: el participante deja de listarse, pero el backend conserva su historial. */
  async remove(eventId: EventId, id: number): Promise<void> {
    await apiClient.delete(`/invitados/${id}/`, { params: eventParams(eventId) })
  },

  /** Elimina (borrado lógico) varios participantes a la vez. Con `noticeChannel`, les avisa. */
  async removeMany(
    eventId: EventId,
    ids: number[],
    noticeChannel?: NoticeChannel,
  ): Promise<DeleteManyResult> {
    const { data } = await apiClient.post<unknown>(
      '/invitados/eliminar/',
      noticeChannel ? { ids, avisar: true, canal: noticeChannel } : { ids },
      noticeChannel
        ? { params: eventParams(eventId), timeout: NOTICE_TIMEOUT }
        : { params: eventParams(eventId) },
    )
    return deleteManyResultSchema.parse(data)
  },

  /** Cancela la invitación: estado `cancelado` y enlace anulado. Con `noticeChannel`, le avisa. */
  async cancelInvitation(
    eventId: EventId,
    id: number,
    noticeChannel?: NoticeChannel,
  ): Promise<CancelInvitationResult> {
    const { data } = await apiClient.post<unknown>(
      `/invitados/${id}/cancelar/`,
      noticeChannel ? { avisar: true, canal: noticeChannel } : { avisar: false },
      noticeChannel
        ? { params: eventParams(eventId), timeout: NOTICE_TIMEOUT }
        : { params: eventParams(eventId) },
    )
    return cancelInvitationResultSchema.parse(data)
  },

  /** Deshace la cancelación: vuelve al estado y los pases que tenía. No envía nada. */
  async reactivateInvitation(eventId: EventId, id: number): Promise<Participant> {
    const { data } = await apiClient.post<unknown>(`/invitados/${id}/reactivar/`, undefined, {
      params: eventParams(eventId),
    })
    return participantSchema.parse(data)
  },

  /** Envía a los invitados sus datos actualizados, con el enlace a su invitación. */
  async notifyUpdatedData(
    eventId: EventId,
    ids: number[],
    canal: NoticeChannel,
  ): Promise<NoticeResult> {
    const { data } = await apiClient.post<unknown>(
      '/invitados/avisar-datos/',
      { invitado_ids: ids, canal },
      { params: eventParams(eventId), timeout: NOTICE_TIMEOUT },
    )
    return noticeResultSchema.parse(data)
  },

  /** Columnas que este usuario puede exportar, en el orden del Excel. */
  async exportColumns(eventId: EventId): Promise<ExportColumn[]> {
    const { data } = await apiClient.get<unknown>('/invitados/exportar/columnas/', {
      params: eventParams(eventId),
    })
    return exportColumnsSchema.parse(data).columnas
  },

  /**
   * Excel (.xlsx) con las columnas elegidas. Con `onlyIncomplete`, solo los participantes con datos
   * faltantes (`incompletos=1`); con `status`, solo los de ese estado.
   */
  async exportExcel(
    eventId: EventId,
    { columns, onlyIncomplete, status }: IExportRequest,
  ): Promise<{ blob: Blob; filename: string }> {
    const response = await apiClient.get<Blob>('/invitados/exportar/', {
      params: {
        ...eventParams(eventId),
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
  async importExcel(eventId: EventId, file: File): Promise<ImportResult> {
    const form = new FormData()
    form.append('archivo', file)
    const { data } = await apiClient.post<unknown>('/invitados/importar/', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      params: eventParams(eventId),
      timeout: 120_000,
    })
    return importResultSchema.parse(data)
  },

  /** Reintenta las filas corregidas en el panel (las que no se pudieron importar). */
  async importRows(eventId: EventId, rows: ImportFixRow[]): Promise<ImportResult> {
    const { data } = await apiClient.post<unknown>(
      '/invitados/importar/',
      { filas: rows },
      { params: eventParams(eventId), timeout: 120_000 },
    )
    return importResultSchema.parse(data)
  },

  /**
   * Pide a los invitados que completen sus datos faltantes (correo propio o la invitación por
   * WhatsApp con el enlace a `/i/<token>/datos`). Síncrono, como el envío masivo.
   */
  async requestMissingData(
    eventId: EventId,
    payload: IRequestMissingDataRequest,
  ): Promise<RequestMissingDataResult> {
    const { data } = await apiClient.post<unknown>('/invitados/pedir-datos/', payload, {
      params: eventParams(eventId),
      timeout: 300_000,
    })
    return requestMissingDataResultSchema.parse(data)
  },

  /** Historial de respuestas del invitado, de la más reciente a la más antigua. */
  async responses(eventId: EventId, id: number): Promise<ParticipantResponse[]> {
    const { data } = await apiClient.get<unknown>(`/invitados/${id}/respuestas/`, {
      params: eventParams(eventId),
    })
    return participantResponseListSchema.parse(data)
  },

  /**
   * Deja al invitado sin respuesta vigente (vuelve a pendiente). Sus datos de registro se
   * conservan y la respuesta queda en el historial.
   */
  async clearResponse(eventId: EventId, id: number): Promise<Participant> {
    const { data } = await apiClient.post<unknown>(
      `/invitados/${id}/limpiar-respuesta/`,
      undefined,
      { params: eventParams(eventId) },
    )
    return participantSchema.parse(data)
  },

  /** La vigente pasa a ser la respuesta anterior (recién limpiado: la más reciente). */
  async revertResponse(eventId: EventId, id: number): Promise<Participant> {
    const { data } = await apiClient.post<unknown>(
      `/invitados/${id}/revertir-respuesta/`,
      undefined,
      { params: eventParams(eventId) },
    )
    return participantSchema.parse(data)
  },

  /** Esa respuesta del historial pasa a ser la vigente. */
  async restoreResponse(eventId: EventId, id: number, responseId: number): Promise<Participant> {
    const { data } = await apiClient.post<unknown>(
      `/invitados/${id}/respuestas/${responseId}/restaurar/`,
      undefined,
      { params: eventParams(eventId) },
    )
    return participantSchema.parse(data)
  },

  /** Qué debe pedir el formulario de inscripción de este invitado (reglas del backend). */
  async enrollment(eventId: EventId, id: number): Promise<EnrollmentInfo> {
    const { data } = await apiClient.get<unknown>(`/invitados/${id}/inscripcion/`, {
      params: eventParams(eventId),
    })
    return enrollmentInfoSchema.parse(data)
  },

  /**
   * Registra la inscripción en nombre del invitado (queda confirmado). Con `avisar`, el backend le
   * envía la confirmación de asistencia antes de responder.
   */
  async enroll(eventId: EventId, id: number, payload: IEnrollRequest): Promise<EnrollResult> {
    const { data } = await apiClient.post<unknown>(
      `/invitados/${id}/inscribir/`,
      payload,
      payload.avisar
        ? { params: eventParams(eventId), timeout: NOTICE_TIMEOUT }
        : { params: eventParams(eventId) },
    )
    return enrollResultSchema.parse(data)
  },

  async sendWhatsApp(eventId: EventId, id: number): Promise<SendInvitationResult> {
    const { data } = await apiClient.post<unknown>(
      `/invitados/${id}/enviar-waba/`,
      {
        use_text_fallback: false,
      },
      { params: eventParams(eventId) },
    )
    return assertSent(sendInvitationResultSchema.parse(data))
  },

  async sendEmail(eventId: EventId, id: number): Promise<SendInvitationResult> {
    const { data } = await apiClient.post<unknown>(
      `/invitados/${id}/enviar-correo/`,
      {},
      { params: eventParams(eventId) },
    )
    return assertSent(sendInvitationResultSchema.parse(data))
  },
}
