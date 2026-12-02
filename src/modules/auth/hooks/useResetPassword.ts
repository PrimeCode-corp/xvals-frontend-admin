import { useMutation } from '@tanstack/react-query'

import { authKeys } from '../constants/auth.keys'
import { authService } from '../services/auth.service'

/** Restablece la contraseña. El error se muestra en el formulario (por campo o enlace vencido). */
export function useResetPassword() {
  return useMutation({
    mutationKey: authKeys.resetPassword(),
    mutationFn: authService.resetPassword,
    meta: { skipErrorToast: true },
  })
}
