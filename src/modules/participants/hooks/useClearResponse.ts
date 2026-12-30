import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'

import { useEventId } from '@/modules/events'

import { participantsKeys } from '../constants/participants.keys'
import { participantsService } from '../services/participants.service'
import type { Participant } from '../types/participants.schemas'
import { useInvalidateParticipants } from './useInvalidateParticipants'

/** Limpia la respuesta del invitado: vuelve a pendiente y la respuesta queda en su historial. */
export function useClearResponse() {
  const eventId = useEventId()
  const invalidate = useInvalidateParticipants()

  return useMutation({
    mutationKey: participantsKeys.clearResponse(),
    mutationFn: (participant: Participant) =>
      participantsService.clearResponse(eventId, participant.id),
    onSuccess: (updated) => {
      toast.success(`${updated.nombre_visible}: respuesta limpiada, vuelve a pendiente`)
      return invalidate()
    },
  })
}
