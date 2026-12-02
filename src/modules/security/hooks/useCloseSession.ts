import { useMutation, useQueryClient } from '@tanstack/react-query'

import { securityKeys } from '../constants/security.keys'
import { securityService } from '../services/security.service'

/** Cierra una sesión de otro dispositivo. La tarjeta avisa del error (un 404 no es alarma). */
export function useCloseSession() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: securityKeys.closeSession(),
    mutationFn: securityService.closeSession,
    meta: { skipErrorToast: true },
    // También tras un 404 (ya estaba cerrada): la lista se vuelve a pedir.
    onSettled: () => queryClient.invalidateQueries({ queryKey: securityKeys.sessions() }),
  })
}
