import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'

import { useEventId } from '@/modules/events'
import { getErrorMessage, parseApiError } from '@/shared/api-client'

import { participantsKeys } from '../constants/participants.keys'
import { participantsService } from '../services/participants.service'
import type { Participant } from '../types/participants.schemas'
import { useInvalidateParticipants } from './useInvalidateParticipants'

/** 409: ya no está cancelada ni anulada (p. ej. la reactivó otra persona). */
export const isAlreadyActive = (error: unknown): boolean =>
  parseApiError(error)?.motivo === 'no_cancelado'

/**
 * Reactiva una invitación cancelada (vuelve al estado que tenía antes) o anulada (su estado no
 * cambia). No envía nada.
 */
export function useReactivateInvitation() {
  const eventId = useEventId()
  const invalidate = useInvalidateParticipants()

  return useMutation({
    mutationKey: participantsKeys.reactivateInvitation(),
    mutationFn: (participant: Participant) =>
      participantsService.reactivateInvitation(eventId, participant.id),
    // El mensaje del 409 ("no está cancelada") no explica qué pasó
    meta: { skipErrorToast: true },
    onSuccess: (updated) => {
      toast.success(`Invitación de "${updated.nombre_visible}" reactivada`)
    },
    onError: (error, participant) => {
      if (isAlreadyActive(error)) {
        toast.info(`La invitación de "${participant.nombre_visible}" ya estaba reactivada`)
      } else {
        toast.error(getErrorMessage(error))
      }
    },
    // También si falla: un 409 (`no_cancelado`) significa que la lista está desactualizada.
    onSettled: () => invalidate(),
  })
}
