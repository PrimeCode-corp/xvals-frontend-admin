import { useMutation } from '@tanstack/react-query'

import { authKeys } from '../constants/auth.keys'
import { authService } from '../services/auth.service'

/** Pide otro código 2FA. El error se muestra en el formulario. */
export function useResendTwoFactor() {
  return useMutation({
    mutationKey: authKeys.resendTwoFactor(),
    mutationFn: authService.resendTwoFactor,
    meta: { skipErrorToast: true },
  })
}
