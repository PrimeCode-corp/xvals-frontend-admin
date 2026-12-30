import { skipToken, useQuery } from '@tanstack/react-query'

import { useEventId } from '@/modules/events'

import { participantsKeys } from '../constants/participants.keys'
import { participantsService } from '../services/participants.service'

/**
 * Qué pide el formulario de inscripción de un invitado (`GET /invitados/:id/inscripcion/`). Sin
 * id, no carga. No se guarda en caché: cada vez que se abre el formulario se piden las reglas
 * vigentes (dependen de Ajustes y de los datos del invitado).
 */
export function useEnrollment(id: number | null) {
  const eventId = useEventId()
  return useQuery({
    queryKey: participantsKeys.enrollment(eventId, id ?? 0),
    queryFn: id === null ? skipToken : () => participantsService.enrollment(eventId, id),
    staleTime: 0,
    gcTime: 0,
  })
}
