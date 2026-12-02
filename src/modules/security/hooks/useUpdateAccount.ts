import { useMutation, useQueryClient } from '@tanstack/react-query'

import { securityKeys } from '../constants/security.keys'
import { securityService } from '../services/security.service'

/** Edita nombres, apellidos o correo. El error se muestra en el formulario. */
export function useUpdateAccount() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: securityKeys.updateAccount(),
    mutationFn: securityService.updateAccount,
    meta: { skipErrorToast: true },
    onSuccess: (account) => queryClient.setQueryData(securityKeys.account(), account),
  })
}
