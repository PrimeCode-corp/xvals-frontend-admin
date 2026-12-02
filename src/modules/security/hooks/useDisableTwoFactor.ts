import { useMutation, useQueryClient } from '@tanstack/react-query'

import { securityKeys } from '../constants/security.keys'
import { securityService } from '../services/security.service'

/** Desactiva la verificación en dos pasos (pide la contraseña actual). */
export function useDisableTwoFactor() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: securityKeys.disableTwoFactor(),
    mutationFn: securityService.disableTwoFactor,
    meta: { skipErrorToast: true },
    onSuccess: (account) => queryClient.setQueryData(securityKeys.account(), account),
  })
}
