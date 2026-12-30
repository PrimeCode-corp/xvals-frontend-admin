import { type EventId, eventParams } from '@/modules/events'
import { apiClient } from '@/shared/api-client'

import {
  type Delivery,
  deliveryListSchema,
  type MassSendFormValues,
  type MassSendResult,
  massSendResultSchema,
} from '../types/deliveries.schemas'

export const deliveriesService = {
  async list(eventId: EventId): Promise<Delivery[]> {
    const { data } = await apiClient.get<unknown>('/envios/', { params: eventParams(eventId) })
    return deliveryListSchema.parse(data)
  },

  /** Envía la invitación por correo, filtrando por destinatarios y envíos previos. */
  async massSend(
    eventId: EventId,
    { audience, skipAlreadySent }: MassSendFormValues,
  ): Promise<MassSendResult> {
    const { data } = await apiClient.post<unknown>(
      '/invitados/enviar-masivo-correo/',
      { destinatarios: audience, omitir_enviados: skipAlreadySent },
      { params: eventParams(eventId) },
    )
    return massSendResultSchema.parse(data)
  },
}
