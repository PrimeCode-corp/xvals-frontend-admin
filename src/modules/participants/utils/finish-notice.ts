import type { EventId } from '@/modules/events'

import { sendBatchesService } from '../services/send-batches.service'
import { type NoticeResult, noticeResultSchema } from '../types/participants.schemas'
import { type ISendBatchPause, runSendBatch } from './send-batch'

/** Aviso a un solo invitado: si la primera respuesta no lo terminó, pide lo que falta. */
export async function finishNotice(
  eventId: EventId,
  first: NoticeResult,
): Promise<{ notice: NoticeResult; pause: ISendBatchPause | null }> {
  const { result, pause } = await runSendBatch<NoticeResult>({
    start: () => Promise.resolve(first),
    resume: (batchId) => sendBatchesService.resume(eventId, batchId, noticeResultSchema),
  })
  return { notice: result ?? first, pause }
}
