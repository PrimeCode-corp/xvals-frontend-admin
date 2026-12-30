import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'

import { useEventId } from '@/modules/events'

import { participantsKeys } from '../constants/participants.keys'
import { participantsService } from '../services/participants.service'
import { useInvalidateParticipants } from './useInvalidateParticipants'

interface IRestoreResponseVariables {
  participantId: number
  responseId: number
}

/** Una respuesta del historial pasa a ser la vigente (reemplaza a la actual). */
export function useRestoreResponse() {
  const eventId = useEventId()
  const invalidate = useInvalidateParticipants()

  return useMutation({
    mutationKey: participantsKeys.restoreResponse(),
    mutationFn: ({ participantId, responseId }: IRestoreResponseVariables) =>
      participantsService.restoreResponse(eventId, participantId, responseId),
    onSuccess: (updated) => {
      toast.success(`${updated.nombre_visible}: respuesta restaurada`)
      return invalidate()
    },
  })
}
