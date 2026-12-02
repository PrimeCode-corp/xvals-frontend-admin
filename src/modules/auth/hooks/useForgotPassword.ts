import { useMutation } from '@tanstack/react-query'

import { authKeys } from '../constants/auth.keys'
import { authService } from '../services/auth.service'

/** Pide el enlace para restablecer la contraseña. Devuelve el mensaje genérico del backend. */
export function useForgotPassword() {
  return useMutation({
    mutationKey: authKeys.forgotPassword(),
    mutationFn: authService.forgotPassword,
  })
}
