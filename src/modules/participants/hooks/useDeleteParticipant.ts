import { useMutation } from '@tanstack/react-query'
import { useRef } from 'react'
import { toast } from 'sonner'

import { useEventId } from '@/modules/events'

import { participantsKeys } from '../constants/participants.keys'
import { participantsService } from '../services/participants.service'
import type { Participant } from '../types/participants.schemas'
import { finishNotice } from '../utils/finish-notice'
import { PERSISTENT_TOAST, toastWithNotice } from '../utils/notice-toast'
import { createSendKey } from '../utils/send-batch'
import { useInvalidateParticipants } from './useInvalidateParticipants'

interface IDeleteParticipantVariables {
  participant: Participant
  /** Avisa al invitado por correo. */
  notify: boolean
}

/** Elimina un invitado y, si se pide, le avisa (con aviso va por la ruta de eliminar varios). */
export function useDeleteParticipant() {
  const eventId = useEventId()
  const invalidate = useInvalidateParticipants()
  // Se repite si hay que volver a intentarlo con el mismo invitado: no se le avisa dos veces
  const lastKey = useRef<{ id: number; key: string }>(null)

  return useMutation({
    mutationKey: participantsKeys.remove(),
    mutationFn: async ({ participant, notify }: IDeleteParticipantVariables) => {
      if (!notify) {
        await participantsService.remove(eventId, participant.id)
        return null
      }
      if (lastKey.current?.id !== participant.id) {
        lastKey.current = { id: participant.id, key: createSendKey() }
      }
      const { aviso } = await participantsService.removeMany(
        eventId,
        [participant.id],
        lastKey.current.key,
      )
      return aviso ? finishNotice(eventId, aviso) : null
    },
    onSuccess: (outcome, { participant }) => {
      const done = `"${participant.nombre_visible}" eliminado`
      if (outcome) toastWithNotice(done, outcome.notice, PERSISTENT_TOAST, outcome.pause)
      else toast.info(done)
    },
    // También si falla: si se cortó la conexión, el backend pudo haberlo eliminado.
    onSettled: () => invalidate(),
  })
}
