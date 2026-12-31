import { skipToken, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import { eventsKeys, isLinksUnavailableError, useEventId } from '@/modules/events'

import { participantsKeys } from '../constants/participants.keys'
import { participantsService } from '../services/participants.service'
import type { Participant } from '../types/participants.schemas'
import { useInvalidateParticipants } from './useInvalidateParticipants'

/**
 * Mensaje, enlace y teléfono para invitar a mano. Sin id, no carga. No se guarda en caché: el texto
 * y el enlace los arma el backend con los datos vigentes.
 */
export function useManualInvitation(id: number | null) {
  const eventId = useEventId()
  const queryClient = useQueryClient()

  return useQuery({
    queryKey: participantsKeys.manualInvitation(eventId, id ?? 0),
    queryFn:
      id === null
        ? skipToken
        : async () => {
            try {
              return await participantsService.manualInvitation(eventId, id)
            } catch (error) {
              // La retiraron mientras tanto: el evento en pantalla está desactualizado
              if (isLinksUnavailableError(error)) {
                void queryClient.invalidateQueries({ queryKey: eventsKeys.all })
              }
              throw error
            }
          },
    staleTime: 0,
    gcTime: 0,
    retry: false,
  })
}

/** Marca la invitación como enviada a mano (no se puede deshacer). */
export function useMarkManualInvitation() {
  const eventId = useEventId()
  const invalidate = useInvalidateParticipants()

  return useMutation({
    mutationKey: participantsKeys.markManualInvitation(),
    mutationFn: (participant: Participant) =>
      participantsService.markManualInvitation(eventId, participant.id),
    onSuccess: (_result, { nombre_visible }) => {
      toast.success(`Invitación de ${nombre_visible} marcada como enviada a mano`)
    },
    // También si falla: un 409 significa que la lista está desactualizada
    onSettled: () => invalidate(),
  })
}
