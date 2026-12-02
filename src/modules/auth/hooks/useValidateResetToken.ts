import { useQuery } from '@tanstack/react-query'

import { authKeys } from '../constants/auth.keys'
import { authService } from '../services/auth.service'

/** Valida el token del enlace de restablecimiento al entrar a la página. */
export function useValidateResetToken(token: string) {
  return useQuery({
    queryKey: authKeys.resetToken(token),
    queryFn: () => authService.validateResetToken(token),
    retry: false,
    staleTime: Infinity,
  })
}
