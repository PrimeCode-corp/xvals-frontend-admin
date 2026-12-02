import { useMutation } from '@tanstack/react-query'

import { authKeys } from '../constants/auth.keys'
import { authService } from '../services/auth.service'
import { selectLogout, useAuthSessionStore } from '../stores/auth.store'

/**
 * Cierra la sesión: revoca el refresh token en el backend (best effort) y limpia la sesión
 * local aunque esa llamada falle.
 */
export function useLogout() {
  const logout = useAuthSessionStore(selectLogout)

  return useMutation({
    mutationKey: authKeys.logout(),
    mutationFn: async () => {
      const { refreshToken } = useAuthSessionStore.getState()
      if (refreshToken) await authService.logout(refreshToken)
    },
    meta: { skipErrorToast: true },
    onSettled: () => logout(),
  })
}
