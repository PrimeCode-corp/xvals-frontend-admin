import { useMutation, useQueryClient } from '@tanstack/react-query'

import { useEventId } from '@/modules/events'
import { participantsKeys } from '@/modules/participants'

import { attendanceKeys } from '../constants/attendance.keys'
import { attendanceService } from '../services/attendance.service'
import type { ISetEntryRequest } from '../types/attendance.schemas'

/**
 * Registra, corrige o deshace el ingreso de un invitado. Termina cuando la lista ya se refrescó
 * (también si falla: el toast global dice el motivo y la fila queda como está en el servidor).
 * Invalida `participantsKeys.all`: cubre la asistencia y la lista de invitados (sus pases).
 */
export function useSetEntry() {
  const queryClient = useQueryClient()
  const eventId = useEventId()

  return useMutation({
    mutationKey: attendanceKeys.setEntry(),
    mutationFn: (entry: ISetEntryRequest) => attendanceService.setEntry(eventId, entry),
    onSettled: () => queryClient.invalidateQueries({ queryKey: participantsKeys.all }),
  })
}
