import { useMutation } from '@tanstack/react-query'

import { useEventId } from '@/modules/events'

import { participantsKeys } from '../constants/participants.keys'
import { participantsService } from '../services/participants.service'
import type { IRequestMissingDataRequest } from '../types/participants.schemas'
import { useInvalidateParticipants } from './useInvalidateParticipants'

/** Pide a los invitados sus datos faltantes. Por WhatsApp crea envíos: se refresca la lista. */
export function useRequestMissingData() {
  const eventId = useEventId()
  const invalidate = useInvalidateParticipants()

  return useMutation({
    mutationKey: participantsKeys.requestMissingData(),
    mutationFn: (request: IRequestMissingDataRequest) =>
      participantsService.requestMissingData(eventId, request),
    onSuccess: () => invalidate(),
  })
}
