import { useMutation, useQueryClient } from '@tanstack/react-query'

import { securityKeys } from '../constants/security.keys'
import { securityService } from '../services/security.service'

/**
 * Cambia la contraseña. El backend cierra las demás sesiones (la actual sigue), así que se
 * refrescan la cuenta (`password_cambiada_en`) y la lista de sesiones.
 */
export function useChangePassword() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: securityKeys.changePassword(),
    mutationFn: securityService.changePassword,
    meta: { skipErrorToast: true },
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: securityKeys.account() }),
        queryClient.invalidateQueries({ queryKey: securityKeys.sessions() }),
      ]),
  })
}
