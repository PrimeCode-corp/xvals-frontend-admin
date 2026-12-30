import type { EventId } from '@/modules/events'
import { getErrorMessage } from '@/shared/api-client'

import { participantsService } from '../services/participants.service'
import type { DeleteManyResult, NoticeChannel, NoticeResult } from '../types/participants.schemas'

/** El envío es síncrono y el servidor corta las peticiones largas: con aviso se elimina por tandas. */
const BATCH_SIZE = 5

/** Suma los contadores y junta los detalles de dos avisos. */
function mergeNotices(a: NoticeResult, b: NoticeResult): NoticeResult {
  return {
    total_procesados: a.total_procesados + b.total_procesados,
    enviados_exitosos: a.enviados_exitosos + b.enviados_exitosos,
    fallidos: a.fallidos + b.fallidos,
    omitidos_sin_contacto: a.omitidos_sin_contacto + b.omitidos_sin_contacto,
    omitidos_sin_invitacion: a.omitidos_sin_invitacion + b.omitidos_sin_invitacion,
    omitidos_cancelados: a.omitidos_cancelados + b.omitidos_cancelados,
    detalles: [...a.detalles, ...b.detalles],
  }
}

export interface IDeleteInBatchesResult extends DeleteManyResult {
  /** Una tanda falló después de otras correctas: cuántos quedaron sin procesar y por qué. */
  interrupted?: { remaining: number; errorMessage: string }
}

/**
 * Elimina y avisa por tandas, una petición tras otra. Si falla la primera, lanza su error; si falla
 * otra, se detiene y devuelve lo ya hecho.
 */
export async function deleteInBatches(
  eventId: EventId,
  ids: number[],
  noticeChannel: NoticeChannel,
): Promise<IDeleteInBatchesResult> {
  let eliminados = 0
  let aviso: NoticeResult | null = null

  for (let start = 0; start < ids.length; start += BATCH_SIZE) {
    try {
      const batch = await participantsService.removeMany(
        eventId,
        ids.slice(start, start + BATCH_SIZE),
        noticeChannel,
      )
      eliminados += batch.eliminados
      if (batch.aviso) aviso = aviso ? mergeNotices(aviso, batch.aviso) : batch.aviso
    } catch (error) {
      if (start === 0) throw error
      return {
        eliminados,
        aviso,
        interrupted: { remaining: ids.length - start, errorMessage: getErrorMessage(error) },
      }
    }
  }

  return { eliminados, aviso }
}
