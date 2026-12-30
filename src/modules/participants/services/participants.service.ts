import { type EventId, eventParams } from '@/modules/events'
import { apiClient } from '@/shared/api-client'
import { filenameFromDisposition } from '@/shared/utils/download-file'

import type { CompanionPayload } from '../types/companions.schemas'
import {
  type DeletedParticipantList,
  deletedParticipantListSchema,
  type RestoreResult,
  restoreResultSchema,
} from '../types/deleted-participants.schemas'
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
  type ManualInvitation,
  manualInvitationSchema,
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
import { SEND_BATCH_TIMEOUT } from './send-batches.service'

/** Peticiones que envían un correo antes de responder: el backend espera hasta 15 s al proveedor. */
const SINGLE_EMAIL_TIMEOUT = 30_000

/** Los avisos y los pedidos de datos salen solo por correo; sin `canal`, el backend elegiría otro. */
const EMAIL_CHANNEL = 'correo'

/** Listar o restaurar eliminados: pueden ser hasta 2000. */
const DELETED_TIMEOUT = 60_000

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

  /**
   * Registra un invitado. Si ya hay uno idéntico responde 409 `posible_duplicado`; con
   * `confirmDuplicate` se crea de todos modos.
   */
  async create(
    eventId: EventId,
    payload: CreateParticipantRequest,
    confirmDuplicate = false,
  ): Promise<Participant> {
    const { data } = await apiClient.post<unknown>(
      '/invitados/',
      confirmDuplicate ? { ...payload, confirmar_duplicado: true } : payload,
      { params: eventParams(eventId) },
    )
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

  /** Deja estos acompañantes: edita a los que llevan `id`, crea al resto y quita a los que falten. */
  async saveCompanions(
    eventId: EventId,
    id: number,
    companions: CompanionPayload[],
  ): Promise<Participant> {
    const { data } = await apiClient.put<unknown>(
      `/invitados/${id}/acompanantes/`,
      { acompanantes: companions },
      { params: eventParams(eventId) },
    )
    return participantSchema.parse(data)
  },

  /**
   * Elimina (borrado lógico) varios participantes a la vez. Con `noticeKey`, además les avisa por
   * correo: se eliminan todos en esta petición y los avisos siguen por tandas.
   */
  async removeMany(eventId: EventId, ids: number[], noticeKey?: string): Promise<DeleteManyResult> {
    const { data } = await apiClient.post<unknown>(
      '/invitados/eliminar/',
      noticeKey ? { ids, avisar: true, canal: EMAIL_CHANNEL, clave: noticeKey } : { ids },
      noticeKey
        ? { params: eventParams(eventId), timeout: SEND_BATCH_TIMEOUT }
        : { params: eventParams(eventId) },
    )
    return deleteManyResultSchema.parse(data)
  },

  /** Los eliminados, del más reciente al más antiguo. `total` puede superar a los que llegan. */
  async listDeleted(eventId: EventId): Promise<DeletedParticipantList> {
    const { data } = await apiClient.get<unknown>('/invitados/eliminados/', {
      params: eventParams(eventId),
      timeout: DELETED_TIMEOUT,
    })
    return deletedParticipantListSchema.parse(data)
  },

  /**
   * Restaura a varios. Responde 200 aunque alguno no entre: los motivos van en `no_restaurados`. Con
   * `confirmDuplicate` entran también los que coinciden con otro invitado. No envía nada.
   */
  async restoreMany(
    eventId: EventId,
    ids: number[],
    confirmDuplicate = false,
  ): Promise<RestoreResult> {
    const { data } = await apiClient.post<unknown>(
      '/invitados/restaurar/',
      confirmDuplicate ? { ids, confirmar_duplicado: true } : { ids },
      { params: eventParams(eventId), timeout: DELETED_TIMEOUT },
    )
    return restoreResultSchema.parse(data)
  },

  /** Cancela la invitación: estado `cancelado` y enlace anulado. Con `notify`, le avisa por correo. */
  async cancelInvitation(
    eventId: EventId,
    id: number,
    notify = false,
  ): Promise<CancelInvitationResult> {
    const { data } = await apiClient.post<unknown>(
      `/invitados/${id}/cancelar/`,
      notify ? { avisar: true, canal: EMAIL_CHANNEL } : { avisar: false },
      notify
        ? { params: eventParams(eventId), timeout: SINGLE_EMAIL_TIMEOUT }
        : { params: eventParams(eventId) },
    )
    return cancelInvitationResultSchema.parse(data)
  },

  /**
   * Reabre el enlace de un cancelado (vuelve al estado y los pases que tenía) o de un anulado (su
   * estado no cambia). No envía nada.
   */
  async reactivateInvitation(eventId: EventId, id: number): Promise<Participant> {
    const { data } = await apiClient.post<unknown>(`/invitados/${id}/reactivar/`, undefined, {
      params: eventParams(eventId),
    })
    return participantSchema.parse(data)
  },

  /**
   * Envía por correo a los invitados sus datos actualizados, con el enlace a su invitación. Omite a
   * quien ya recibió ese aviso con los datos de ahora.
   */
  async notifyUpdatedData(eventId: EventId, ids: number[], key: string): Promise<NoticeResult> {
    const { data } = await apiClient.post<unknown>(
      '/invitados/avisar-datos/',
      { invitado_ids: ids, canal: EMAIL_CHANNEL, clave: key },
      { params: eventParams(eventId), timeout: SEND_BATCH_TIMEOUT },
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
   * Pide por correo a los invitados que completen sus datos faltantes. Es la primera tanda; las
   * demás, con `sendBatchesService.resume`.
   */
  async requestMissingData(
    eventId: EventId,
    payload: IRequestMissingDataRequest,
  ): Promise<RequestMissingDataResult> {
    const { data } = await apiClient.post<unknown>(
      '/invitados/pedir-datos/',
      { ...payload, canal: EMAIL_CHANNEL },
      { params: eventParams(eventId), timeout: SEND_BATCH_TIMEOUT },
    )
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
   * envía por correo la confirmación de asistencia antes de responder.
   */
  async enroll(eventId: EventId, id: number, payload: IEnrollRequest): Promise<EnrollResult> {
    const { data } = await apiClient.post<unknown>(
      `/invitados/${id}/inscribir/`,
      payload.avisar ? { ...payload, canal: EMAIL_CHANNEL } : payload,
      payload.avisar
        ? { params: eventParams(eventId), timeout: SINGLE_EMAIL_TIMEOUT }
        : { params: eventParams(eventId) },
    )
    return enrollResultSchema.parse(data)
  },

  /** Texto, enlace y teléfono para invitar a mano por WhatsApp. No registra nada. */
  async manualInvitation(eventId: EventId, id: number): Promise<ManualInvitation> {
    const { data } = await apiClient.get<unknown>(`/invitados/${id}/invitacion-manual/`, {
      params: eventParams(eventId),
    })
    return manualInvitationSchema.parse(data)
  },

  /** Marca la invitación como enviada a mano. No se puede deshacer; repetirlo suma otra marca. */
  async markManualInvitation(eventId: EventId, id: number): Promise<Participant> {
    const { data } = await apiClient.post<unknown>(
      `/invitados/${id}/invitacion-manual/`,
      undefined,
      { params: eventParams(eventId) },
    )
    return participantSchema.parse(data)
  },

  /** Plantilla oficial de Meta. Solo la usa Chat: la invitación sale por correo. */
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
      { params: eventParams(eventId), timeout: SINGLE_EMAIL_TIMEOUT },
    )
    return assertSent(sendInvitationResultSchema.parse(data))
  },
}
