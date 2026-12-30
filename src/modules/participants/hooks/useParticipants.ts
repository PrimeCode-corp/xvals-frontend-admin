import { useQuery } from '@tanstack/react-query'

import { useEventId } from '@/modules/events'

import { participantsKeys } from '../constants/participants.keys'
import { participantsService } from '../services/participants.service'

/** Lista de invitados (`GET /invitados/`). */
export function useParticipants() {
  const eventId = useEventId()
  return useQuery({
    queryKey: participantsKeys.list(eventId),
    queryFn: () => participantsService.list(eventId),
  })
}
