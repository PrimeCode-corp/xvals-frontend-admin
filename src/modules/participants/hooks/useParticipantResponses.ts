import { skipToken, useQuery } from '@tanstack/react-query'

import { participantsKeys } from '../constants/participants.keys'
import { participantsService } from '../services/participants.service'

/** Historial de respuestas de un invitado (`GET /invitados/:id/respuestas/`). Sin id, no carga. */
export function useParticipantResponses(id: number | null) {
  return useQuery({
    queryKey: participantsKeys.responses(id ?? 0),
    queryFn: id === null ? skipToken : () => participantsService.responses(id),
  })
}
