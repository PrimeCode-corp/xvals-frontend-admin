import { useMutation, useQueryClient } from '@tanstack/react-query'

import { securityKeys } from '../constants/security.keys'
import { securityService } from '../services/security.service'

/** Cierra todas las sesiones menos la actual. Devuelve cuántas cerró. */
export function useCloseOtherSessions() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: securityKeys.closeOtherSessions(),
    mutationFn: securityService.closeOtherSessions,
    onSettled: () => queryClient.invalidateQueries({ queryKey: securityKeys.sessions() }),
  })
}
