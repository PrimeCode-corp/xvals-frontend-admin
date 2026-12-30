import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'

import { useEventId } from '@/modules/events'
import { getErrorMessage } from '@/shared/api-client'

import { participantsKeys } from '../constants/participants.keys'
import { participantsService } from '../services/participants.service'
import type { UpdateParticipantRequest } from '../types/participants.schemas'
import { toastNoticeError, toastWithNotice } from '../utils/notice-toast'
import { useInvalidateParticipants } from './useInvalidateParticipants'

interface IEditParticipantVariables {
  id: number
  payload: UpdateParticipantRequest
  /** Le avisa por correo de sus datos actualizados. */
  notify: boolean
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
    mutationFn: async ({ id, payload, notify }: IEditParticipantVariables) => {
      const participant = await participantsService.update(eventId, id, payload)
      if (!notify) return { participant }
      try {
        const notice = await participantsService.notifyUpdatedData(eventId, [id])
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
    // El formulario muestra el error: en su campo o en un toast
    meta: { skipErrorToast: true },
  })
}
