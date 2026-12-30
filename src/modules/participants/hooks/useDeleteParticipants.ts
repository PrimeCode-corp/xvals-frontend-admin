import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { toast } from 'sonner'

import { useEventId } from '@/modules/events'
import { countLabel } from '@/shared/utils/count-label'

import { participantsKeys } from '../constants/participants.keys'
import { participantsService } from '../services/participants.service'
import {
  EMPTY_NOTICE,
  type NoticeResult,
  noticeResultSchema,
  type Participant,
} from '../types/participants.schemas'
import { PERSISTENT_TOAST, toastWithNotice } from '../utils/notice-toast'
import { useInvalidateParticipants } from './useInvalidateParticipants'
import { useSendBatch } from './useSendBatch'

const deletedLabel = (count: number) =>
  countLabel(count, 'participante eliminado', 'participantes eliminados')

/**
 * Elimina (borrado lógico) los participantes seleccionados en la tabla. Con aviso, se eliminan todos
 * en la primera petición y los correos salen por tandas.
 */
export function useDeleteParticipants({ onDone }: { onDone: () => void }) {
  const eventId = useEventId()
  const queryClient = useQueryClient()
  const invalidate = useInvalidateParticipants()
  /** Cuántos se eliminaron; `null` si aún no se sabe. */
  const [deleted, setDeleted] = useState<number | null>(null)
  const deletedCount = useRef(0)
  /** La lista antes de eliminar: a quien no tiene nombre se le identifica por su contacto. */
  const namesById = useRef(new Map<number, string>())

  const remove = useMutation({
    mutationKey: participantsKeys.removeMany(),
    mutationFn: (ids: number[]) => participantsService.removeMany(eventId, ids),
    onSuccess: ({ eliminados }) => {
      toast.info(deletedLabel(eliminados))
      onDone()
    },
    // También si falla: si se cortó la conexión, el backend pudo haber eliminado a algunos.
    onSettled: () => invalidate(),
  })

  const withVisibleNames = (notice: NoticeResult): NoticeResult => ({
    ...notice,
    detalles: notice.detalles.map((d) => ({
      ...d,
      nombre: d.nombre || (namesById.current.get(d.invitado_id) ?? ''),
    })),
  })

  const notice = useSendBatch({
    schema: noticeResultSchema,
    onFinish: (result) => {
      toastWithNotice(
        deletedLabel(deletedCount.current),
        withVisibleNames(result),
        PERSISTENT_TOAST,
      )
      onDone()
    },
    onSettled: invalidate,
  })

  const removeAndNotify = (ids: number[]) => {
    const list = queryClient.getQueryData<Participant[]>(participantsKeys.list(eventId))
    namesById.current = new Map(list?.map((p) => [p.id, p.nombre_visible]))
    deletedCount.current = ids.length
    setDeleted(null)
    notice.start(async (key) => {
      const { eliminados, aviso } = await participantsService.removeMany(eventId, ids, key)
      // Si se repite tras perder la respuesta, ya estaban eliminados
      if (eliminados > 0) deletedCount.current = eliminados
      setDeleted(deletedCount.current)
      return aviso ?? EMPTY_NOTICE
    })
  }

  return { remove, removeAndNotify, notice, deleted }
}
