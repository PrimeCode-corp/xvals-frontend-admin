import { useMutation, useQueryClient } from '@tanstack/react-query'

import { securityKeys } from '../constants/security.keys'
import { securityService } from '../services/security.service'

/** Confirma el código y activa la verificación en dos pasos. */
export function useConfirmTwoFactor() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: securityKeys.confirmTwoFactor(),
    mutationFn: securityService.confirmTwoFactor,
    meta: { skipErrorToast: true },
    onSuccess: (account) => queryClient.setQueryData(securityKeys.account(), account),
  })
}
