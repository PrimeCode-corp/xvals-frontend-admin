import { type EventId, eventParams } from '@/modules/events'
import { apiClient } from '@/shared/api-client'

import { DELIVERY_CHANNELS } from '../constants/deliveries.constants'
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

  /** Envía la invitación por el canal elegido, filtrando por destinatarios y envíos previos. */
  async massSend(
    eventId: EventId,
    { channel, audience, skipAlreadySent, useTextFallback }: MassSendFormValues,
  ): Promise<MassSendResult> {
    const body: Record<string, unknown> = {
      destinatarios: audience,
      omitir_enviados: skipAlreadySent,
    }
    if (channel === 'whatsapp') body.use_text_fallback = useTextFallback
    const { data } = await apiClient.post<unknown>(DELIVERY_CHANNELS[channel].endpoint, body, {
      params: eventParams(eventId),
    })
    return massSendResultSchema.parse(data)
  },
}
