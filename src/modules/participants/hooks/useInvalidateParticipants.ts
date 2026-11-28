import { useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

import { systemKeys } from '@/modules/system'

import { participantsKeys } from '../constants/participants.keys'

/** Refresca la lista de invitados y el estado del sistema (contador de invitados, envíos). */
export function useInvalidateParticipants() {
  const queryClient = useQueryClient()

  return useCallback(
    () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: participantsKeys.all }),
        queryClient.invalidateQueries({ queryKey: systemKeys.status() }),
      ]),
    [queryClient],
  )
}
