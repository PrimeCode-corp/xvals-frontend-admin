import { useMutation } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import type { z } from 'zod'

import { useEventId } from '@/modules/events'
import { useWarnBeforeUnload } from '@/shared/hooks/use-warn-before-unload'

import { participantsKeys } from '../constants/participants.keys'
import { sendBatchesService } from '../services/send-batches.service'
import type { SendBatchResult } from '../types/send-batch.schemas'
import { createSendKey, type ISendBatchPause, runSendBatch } from '../utils/send-batch'

export interface ISendBatch<R> {
  status: 'idle' | 'running' | 'paused' | 'finished'
  /** Todo lo enviado hasta ahora (no solo la última tanda). */
  result: R | null
  pause: ISendBatchPause | null
  /** Se pidió detenerlo: termina la tanda en curso. */
  isStopping: boolean
  /** Cambia cada vez que se inicia o continúa. */
  attempt: number
  /** Abre un envío. `begin` recibe la clave, que se conserva si hay que repetir la petición. */
  start: (begin: (key: string) => Promise<R>) => void
  resume: () => void
  stop: () => void
  reset: () => void
}

interface IUseSendBatchOptions<R> {
  /** Forma de la respuesta de cada tanda. */
  schema: z.ZodType<R>
  /** Terminó: no queda nadie por intentar. */
  onFinish?: (result: R) => void
  /** Terminó, se detuvo o falló: refrescar lo que cambió. */
  onSettled?: () => unknown
  /** Uno que ya estaba abierto, para continuarlo con `resume`. */
  batchId?: number
}

/**
 * Envío a varios por tandas. Se detiene al salir de la página: lo que falta queda en el servidor y se
 * continúa desde Envíos. Lo que ya salió no se repite.
 */
export function useSendBatch<R extends SendBatchResult>({
  schema,
  onFinish,
  onSettled,
  batchId,
}: IUseSendBatchOptions<R>): ISendBatch<R> {
  const eventId = useEventId()
  const [progress, setProgress] = useState<R | null>(null)
  const [isStopping, setIsStopping] = useState(false)
  /** Pidiendo tandas. Acaba antes que `run.isPending`, que espera a que se refresquen las listas. */
  const [isSending, setIsSending] = useState(false)
  const stopRequested = useRef(false)
  const isMounted = useRef(true)
  const begin = useRef<() => Promise<R>>(null)

  useEffect(() => {
    isMounted.current = true
    return () => {
      isMounted.current = false
    }
  }, [])

  const resumeBatch = (id: number) => sendBatchesService.resume(eventId, id, schema)

  const run = useMutation({
    mutationKey: participantsKeys.sendBatch(),
    mutationFn: (previous: R | null) =>
      runSendBatch<R>({
        start: () => {
          if (batchId !== undefined) return resumeBatch(batchId)
          if (!begin.current) throw new Error('No hay un envío que continuar.')
          return begin.current()
        },
        resume: resumeBatch,
        previous,
        onProgress: setProgress,
        shouldStop: () => stopRequested.current || !isMounted.current,
      }).finally(() => setIsSending(false)),
    onSuccess: ({ result, pause }) => {
      if (!pause && result) onFinish?.(result)
      else if (pause && !isMounted.current) {
        toast.info('El envío quedó en pausa', { description: 'Puedes continuarlo desde Envíos.' })
      }
    },
    onSettled: () => onSettled?.(),
  })

  // Terminado o en pausa no hay nada que perder al salir
  useWarnBeforeUnload(isSending)

  const launch = (previous: R | null) => {
    stopRequested.current = false
    setIsStopping(false)
    setProgress(previous)
    setIsSending(true)
    run.mutate(previous)
  }

  const outcome = run.data
  const result = run.isPending ? progress : (outcome?.result ?? null)

  return {
    status: run.isPending ? 'running' : !outcome ? 'idle' : outcome.pause ? 'paused' : 'finished',
    result,
    pause: outcome?.pause ?? null,
    isStopping: run.isPending && isStopping,
    attempt: run.submittedAt,
    start: (nextBegin) => {
      const key = createSendKey()
      begin.current = () => nextBegin(key)
      launch(null)
    },
    resume: () => launch(result),
    stop: () => {
      stopRequested.current = true
      setIsStopping(true)
    },
    reset: () => {
      setProgress(null)
      run.reset()
    },
  }
}
