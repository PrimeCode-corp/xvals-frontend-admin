import { useMutation } from '@tanstack/react-query'

import { authKeys } from '../constants/auth.keys'
import { authService } from '../services/auth.service'
import { selectLogin, useAuthSessionStore } from '../stores/auth.store'

/** Verifica el código 2FA y guarda la sesión. El error se muestra en el formulario. */
export function useVerifyTwoFactor() {
  const login = useAuthSessionStore(selectLogin)

  return useMutation({
    mutationKey: authKeys.verifyTwoFactor(),
    mutationFn: authService.verifyTwoFactor,
    meta: { skipErrorToast: true },
    onSuccess: login,
  })
}
