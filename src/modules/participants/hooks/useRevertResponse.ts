import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'

import { useEventId } from '@/modules/events'

import { participantsKeys } from '../constants/participants.keys'
import { participantsService } from '../services/participants.service'
import type { Participant } from '../types/participants.schemas'
import { useInvalidateParticipants } from './useInvalidateParticipants'

/** Vuelve a la respuesta anterior a la vigente (recién limpiado: la más reciente). */
export function useRevertResponse() {
  const eventId = useEventId()
  const invalidate = useInvalidateParticipants()

  return useMutation({
    mutationKey: participantsKeys.revertResponse(),
    mutationFn: (participant: Participant) =>
      participantsService.revertResponse(eventId, participant.id),
    onSuccess: (updated) => {
      toast.success(`${updated.nombre_visible}: se restauró su respuesta anterior`)
      return invalidate()
    },
  })
}
