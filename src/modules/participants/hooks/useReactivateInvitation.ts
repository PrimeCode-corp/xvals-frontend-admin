import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'

import { useEventId } from '@/modules/events'

import { participantsKeys } from '../constants/participants.keys'
import { participantsService } from '../services/participants.service'
import type { Participant } from '../types/participants.schemas'
import { useInvalidateParticipants } from './useInvalidateParticipants'

/** Reactiva una invitación cancelada: vuelve al estado que tenía antes. No envía nada. */
export function useReactivateInvitation() {
  const eventId = useEventId()
  const invalidate = useInvalidateParticipants()

  return useMutation({
    mutationKey: participantsKeys.reactivateInvitation(),
    mutationFn: (participant: Participant) =>
      participantsService.reactivateInvitation(eventId, participant.id),
    onSuccess: (updated) => {
      toast.success(`Invitación de "${updated.nombre_visible}" reactivada`)
    },
    // También si falla: un 409 (`no_cancelado`) significa que la lista está desactualizada.
    onSettled: () => invalidate(),
  })
}
