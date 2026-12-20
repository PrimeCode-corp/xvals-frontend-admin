import { useMutation, useQueryClient } from '@tanstack/react-query'

import { participantsKeys } from '@/modules/participants'

import { attendanceKeys } from '../constants/attendance.keys'
import { attendanceService } from '../services/attendance.service'

/**
 * Registra, corrige o deshace el ingreso de un invitado. Termina cuando la lista ya se refrescó
 * (también si falla: el toast global dice el motivo y la fila queda como está en el servidor).
 * Invalida `participantsKeys.all`: cubre la asistencia y la lista de invitados (sus pases).
 */
export function useSetEntry() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: attendanceKeys.setEntry(),
    mutationFn: attendanceService.setEntry,
    onSettled: () => queryClient.invalidateQueries({ queryKey: participantsKeys.all }),
  })
}
