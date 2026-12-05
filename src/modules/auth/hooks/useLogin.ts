import { useMutation } from '@tanstack/react-query'

import { authKeys } from '../constants/auth.keys'
import { authService } from '../services/auth.service'
import { selectLogin, useAuthSessionStore } from '../stores/auth.store'

/**
 * Inicia sesión. Si el backend responde con la sesión, la guarda; si pide 2FA, devuelve el
 * desafío para el segundo paso. El error se muestra en el formulario (sin toast).
 */
export function useLogin() {
  const login = useAuthSessionStore(selectLogin)

  return useMutation({
    mutationKey: authKeys.login(),
    mutationFn: authService.login,
    meta: { skipErrorToast: true },
    onSuccess: (response) => {
      if (!response.requiere_2fa) login(response)
    },
  })
}
