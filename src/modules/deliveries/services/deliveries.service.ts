import { type EventId, eventParams } from '@/modules/events'
import { SEND_BATCH_TIMEOUT } from '@/modules/participants'
import { apiClient } from '@/shared/api-client'

import {
  type Delivery,
  deliveryListSchema,
  type MassSendFormValues,
  type MassSendResult,
  massSendResultSchema,
  type PendingBatch,
  pendingBatchListSchema,
} from '../types/deliveries.schemas'

export const deliveriesService = {
  async list(eventId: EventId): Promise<Delivery[]> {
    const { data } = await apiClient.get<unknown>('/envios/', { params: eventParams(eventId) })
    return deliveryListSchema.parse(data)
  },

  /**
   * Envía la invitación por correo, filtrando por destinatarios y envíos previos. Es la primera
   * tanda. Repetirla con la misma `key` devuelve el mismo lote.
   */
  async massSend(
    eventId: EventId,
    { audience, skipAlreadySent }: MassSendFormValues,
    key: string,
  ): Promise<MassSendResult> {
    const { data } = await apiClient.post<unknown>(
      '/invitados/enviar-masivo-correo/',
      { destinatarios: audience, omitir_enviados: skipAlreadySent, clave: key },
      { params: eventParams(eventId), timeout: SEND_BATCH_TIMEOUT },
    )
    return massSendResultSchema.parse(data)
  },

  /** La invitación a invitados concretos, la hayan recibido antes o no. */
  async sendTo(eventId: EventId, ids: number[], key: string): Promise<MassSendResult> {
    const { data } = await apiClient.post<unknown>(
      '/invitados/enviar-masivo-correo/',
      { invitado_ids: ids, omitir_enviados: false, clave: key },
      { params: eventParams(eventId), timeout: SEND_BATCH_TIMEOUT },
    )
    return massSendResultSchema.parse(data)
  },

  /** Envíos por tandas que quedaron a medias, para continuarlos. */
  async pendingBatches(eventId: EventId): Promise<PendingBatch[]> {
    const { data } = await apiClient.get<unknown>('/envios/lotes/', {
      params: eventParams(eventId),
    })
    return pendingBatchListSchema.parse(data)
  },
}
