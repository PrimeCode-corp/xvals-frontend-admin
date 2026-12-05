import { useMutation } from '@tanstack/react-query'

import { participantsKeys } from '../constants/participants.keys'
import { participantsService } from '../services/participants.service'
import { useInvalidateParticipants } from './useInvalidateParticipants'

/** Pide a los invitados sus datos faltantes. Por WhatsApp crea envíos: se refresca la lista. */
export function useRequestMissingData() {
  const invalidate = useInvalidateParticipants()

  return useMutation({
    mutationKey: participantsKeys.requestMissingData(),
    mutationFn: participantsService.requestMissingData,
    onSuccess: () => invalidate(),
  })
}
