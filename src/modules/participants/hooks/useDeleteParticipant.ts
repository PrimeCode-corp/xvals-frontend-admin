import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'

import { useEventId } from '@/modules/events'

import { participantsKeys } from '../constants/participants.keys'
import { participantsService } from '../services/participants.service'
import type { NoticeChannel, Participant } from '../types/participants.schemas'
import { PERSISTENT_TOAST, toastWithNotice } from '../utils/notice-toast'
import { useInvalidateParticipants } from './useInvalidateParticipants'

interface IDeleteParticipantVariables {
  participant: Participant
  /** Canal del aviso al invitado. Sin canal, no se le avisa. */
  noticeChannel?: NoticeChannel
}

/** Elimina un invitado y, si se pide, le avisa (con aviso va por la ruta de eliminar varios). */
export function useDeleteParticipant() {
  const eventId = useEventId()
  const invalidate = useInvalidateParticipants()

  return useMutation({
    mutationKey: participantsKeys.remove(),
    mutationFn: async ({ participant, noticeChannel }: IDeleteParticipantVariables) => {
      if (!noticeChannel) {
        await participantsService.remove(eventId, participant.id)
        return null
      }
      const { aviso } = await participantsService.removeMany(
        eventId,
        [participant.id],
        noticeChannel,
      )
      return aviso ?? null
    },
    onSuccess: (aviso, { participant }) => {
      const done = `"${participant.nombre_visible}" eliminado`
      if (aviso) toastWithNotice(done, aviso, PERSISTENT_TOAST)
      else toast.info(done)
    },
    // También si falla: si se cortó la conexión, el backend pudo haberlo eliminado.
    onSettled: () => invalidate(),
  })
}
