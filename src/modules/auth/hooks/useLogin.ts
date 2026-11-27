import { useMutation } from '@tanstack/react-query'

import { authKeys } from '../constants/auth.keys'
import { authService } from '../services/auth.service'
import { selectLogin, useAuthSessionStore } from '../stores/auth.store'

/** Inicia sesión y guarda el token y el usuario de la sesión. */
export function useLogin() {
  const login = useAuthSessionStore(selectLogin)

  return useMutation({
    mutationKey: authKeys.login(),
    mutationFn: authService.login,
    onSuccess: ({ token, user }) => login(token, user),
  })
}
