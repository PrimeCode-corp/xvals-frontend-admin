import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'

import { participantsKeys } from '../constants/participants.keys'
import { participantsService } from '../services/participants.service'
import type { Participant } from '../types/participants.schemas'
import { useInvalidateParticipants } from './useInvalidateParticipants'

/** Elimina un invitado. */
export function useDeleteParticipant() {
  const invalidate = useInvalidateParticipants()

  return useMutation({
    mutationKey: participantsKeys.remove(),
    mutationFn: (participant: Participant) => participantsService.remove(participant.id),
    onSuccess: (_data, participant) => {
      toast.info(`"${participant.nombre_completo}" eliminado`)
      return invalidate()
    },
  })
}
