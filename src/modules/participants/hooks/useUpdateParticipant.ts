import { useMutation } from '@tanstack/react-query'

import { useEventId } from '@/modules/events'

import { participantsKeys } from '../constants/participants.keys'
import { participantsService } from '../services/participants.service'
import type { UpdateParticipantRequest } from '../types/participants.schemas'
import { useInvalidateParticipants } from './useInvalidateParticipants'

interface IUpdateParticipantVariables {
  id: number
  payload: UpdateParticipantRequest
}

/** Actualiza datos o estado de confirmación de un invitado (`PATCH`). Cada llamada decide su toast. */
export function useUpdateParticipant() {
  const eventId = useEventId()
  const invalidate = useInvalidateParticipants()

  return useMutation({
    mutationKey: participantsKeys.update(),
    mutationFn: ({ id, payload }: IUpdateParticipantVariables) =>
      participantsService.update(eventId, id, payload),
    onSuccess: () => invalidate(),
  })
}
