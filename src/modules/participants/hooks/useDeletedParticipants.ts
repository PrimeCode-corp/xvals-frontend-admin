import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'

import { eventsKeys, useEventId } from '@/modules/events'
import { getErrorStatus } from '@/shared/api-client'

import { participantsKeys } from '../constants/participants.keys'
import { participantsService } from '../services/participants.service'
import { useInvalidateParticipants } from './useInvalidateParticipants'

/** Perdió el permiso o el evento ya no existe. */
export const isAccessLost = (error: unknown): boolean =>
  [403, 404].includes(getErrorStatus(error) ?? 0)

/** Invitados eliminados del evento (`GET /invitados/eliminados/`). */
export function useDeletedParticipants() {
  const eventId = useEventId()
  const queryClient = useQueryClient()
  const query = useQuery({
    queryKey: participantsKeys.deleted(eventId),
    queryFn: () => participantsService.listDeleted(eventId),
    // Otra persona puede eliminar o restaurar: siempre los de ahora
    staleTime: 0,
  })

  // Se vuelve a traer el evento: sus permisos deciden si la página sigue disponible
  const accessLost = isAccessLost(query.error)
  useEffect(() => {
    if (accessLost) void queryClient.invalidateQueries({ queryKey: eventsKeys.all })
  }, [accessLost, queryClient])

  return query
}

interface IRestoreVariables {
  ids: number[]
  /** Restaurar aunque coincidan con otro invitado. */
  confirmDuplicate?: boolean
}

/** Restaura invitados eliminados. Quien lo usa muestra el resultado y el error. */
export function useRestoreParticipants() {
  const eventId = useEventId()
  const invalidate = useInvalidateParticipants()

  return useMutation({
    mutationKey: participantsKeys.restore(),
    mutationFn: ({ ids, confirmDuplicate }: IRestoreVariables) =>
      participantsService.restoreMany(eventId, ids, confirmDuplicate),
    meta: { skipErrorToast: true },
    // También si falla: si se cortó la conexión, pudo haber restaurado a algunos
    onSettled: () => void invalidate(),
  })
}
