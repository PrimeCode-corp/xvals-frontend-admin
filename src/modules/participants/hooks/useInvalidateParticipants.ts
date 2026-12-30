import { useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

import { eventsKeys } from '@/modules/events'
import { systemKeys } from '@/modules/system'

import { participantsKeys } from '../constants/participants.keys'

/** Refresca la lista de invitados y el estado del sistema (contador de invitados, envíos), y los eventos (total). */
export function useInvalidateParticipants() {
  const queryClient = useQueryClient()

  return useCallback(
    () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: participantsKeys.all }),
        queryClient.invalidateQueries({ queryKey: systemKeys.statuses() }),
        // `total_invitados` de cada evento
        queryClient.invalidateQueries({ queryKey: eventsKeys.all }),
      ]),
    [queryClient],
  )
}
