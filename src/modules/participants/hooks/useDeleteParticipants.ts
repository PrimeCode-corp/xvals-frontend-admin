import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import { useEventId } from '@/modules/events'

import { participantsKeys } from '../constants/participants.keys'
import { participantsService } from '../services/participants.service'
import type { NoticeChannel, NoticeResult, Participant } from '../types/participants.schemas'
import { deleteInBatches, type IDeleteInBatchesResult } from '../utils/delete-in-batches'
import { describeNotice, PERSISTENT_TOAST, toastWithNotice } from '../utils/notice-toast'
import { useInvalidateParticipants } from './useInvalidateParticipants'

interface IDeleteParticipantsVariables {
  ids: number[]
  /** Canal del aviso a los invitados. Sin canal, no se les avisa. */
  noticeChannel?: NoticeChannel
}

/** Elimina (borrado lógico) los participantes seleccionados en la tabla. */
export function useDeleteParticipants() {
  const eventId = useEventId()
  const queryClient = useQueryClient()
  const invalidate = useInvalidateParticipants()

  /** A quien no tiene nombre se le identifica por su contacto, con la lista aún sin refrescar. */
  const withVisibleNames = (notice: NoticeResult): NoticeResult => {
    const list = queryClient.getQueryData<Participant[]>(participantsKeys.list(eventId))
    return {
      ...notice,
      detalles: notice.detalles.map((d) => ({
        ...d,
        nombre: d.nombre || list?.find((p) => p.id === d.invitado_id)?.nombre_visible || '',
      })),
    }
  }

  return useMutation({
    mutationKey: participantsKeys.removeMany(),
    mutationFn: ({
      ids,
      noticeChannel,
    }: IDeleteParticipantsVariables): Promise<IDeleteInBatchesResult> =>
      noticeChannel
        ? deleteInBatches(eventId, ids, noticeChannel)
        : participantsService.removeMany(eventId, ids),
    onSuccess: ({ eliminados, aviso: rawNotice, interrupted }) => {
      const notice = rawNotice ? withVisibleNames(rawNotice) : null
      const done =
        eliminados === 1 ? '1 participante eliminado' : `${eliminados} participantes eliminados`
      if (interrupted) {
        toast.warning(`${done}, ${interrupted.remaining} sin procesar`, {
          description: [interrupted.errorMessage, notice && describeNotice(notice)]
            .filter(Boolean)
            .join(' · '),
          ...PERSISTENT_TOAST,
        })
      } else if (notice) toastWithNotice(done, notice, PERSISTENT_TOAST)
      else toast.info(done)
    },
    // También si falla: si se cortó la conexión, el backend pudo haber eliminado a algunos.
    onSettled: () => invalidate(),
  })
}
