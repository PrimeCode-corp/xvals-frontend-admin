import type { z } from 'zod'

import { type EventId, eventParams } from '@/modules/events'
import { apiClient } from '@/shared/api-client'

/** Una tanda trabaja hasta unos 30 s; el servidor corta las peticiones a los 60. */
export const SEND_BATCH_TIMEOUT = 70_000

export const sendBatchesService = {
  /** Siguiente tanda de un lote. Responde con la forma de la petición que lo inició. */
  async resume<T extends z.ZodType>(
    eventId: EventId,
    batchId: number,
    schema: T,
  ): Promise<z.output<T>> {
    const { data } = await apiClient.post<unknown>(
      `/envios/lotes/${batchId}/continuar/`,
      undefined,
      { params: eventParams(eventId), timeout: SEND_BATCH_TIMEOUT },
    )
    return schema.parse(data)
  },
}
