import { useQuery } from '@tanstack/react-query'

import { participantsKeys } from '../constants/participants.keys'
import { participantsService } from '../services/participants.service'

/** Lista de invitados (`GET /invitados/`). */
export function useParticipants() {
  return useQuery({
    queryKey: participantsKeys.lists(),
    queryFn: participantsService.list,
  })
}
