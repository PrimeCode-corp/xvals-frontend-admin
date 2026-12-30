import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'

import { useEventId } from '@/modules/events'
import { getErrorMessage } from '@/shared/api-client'

import { participantsKeys } from '../constants/participants.keys'
import { participantsService } from '../services/participants.service'
import type { NoticeChannel, UpdateParticipantRequest } from '../types/participants.schemas'
import { toastNoticeError, toastWithNotice } from '../utils/notice-toast'
import { useInvalidateParticipants } from './useInvalidateParticipants'

interface IEditParticipantVariables {
  id: number
  payload: UpdateParticipantRequest
  /** Canal del aviso de datos actualizados. Sin canal, no se le avisa. */
  noticeChannel?: NoticeChannel
}

/**
 * Guarda los datos del invitado y, si se pide, le avisa. Va en una sola mutación para que el aviso
 * salga aunque se cierre el diálogo. Si falla el aviso, lo guardado se queda: no es un error.
 */
export function useEditParticipant() {
  const eventId = useEventId()
  const invalidate = useInvalidateParticipants()

  return useMutation({
    mutationKey: participantsKeys.update(),
    mutationFn: async ({ id, payload, noticeChannel }: IEditParticipantVariables) => {
      const participant = await participantsService.update(eventId, id, payload)
      if (!noticeChannel) return { participant }
      try {
        const notice = await participantsService.notifyUpdatedData(eventId, [id], noticeChannel)
        return { participant, notice }
      } catch (error) {
        return { participant, noticeError: getErrorMessage(error) }
      }
    },
    onSuccess: ({ participant, notice, noticeError }) => {
      const done = `"${participant.nombre_visible}" actualizado`
      if (notice) toastWithNotice(done, notice)
      else if (noticeError) toastNoticeError(done, noticeError)
      else toast.success(done)
      return invalidate()
    },
  })
}
