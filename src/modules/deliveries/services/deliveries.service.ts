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
  async list(): Promise<Delivery[]> {
    const { data } = await apiClient.get<unknown>('/envios/')
    return deliveryListSchema.parse(data)
  },

  /** Envía la invitación a todos los que aún no tienen un envío exitoso en el canal. */
  async massSend({ channel, useTextFallback }: MassSendFormValues): Promise<MassSendResult> {
    const body: Record<string, unknown> = { base_url: window.location.origin }
    if (channel === 'whatsapp') body.use_text_fallback = useTextFallback
    const { data } = await apiClient.post<unknown>(DELIVERY_CHANNELS[channel].endpoint, body)
    return massSendResultSchema.parse(data)
  },
}
