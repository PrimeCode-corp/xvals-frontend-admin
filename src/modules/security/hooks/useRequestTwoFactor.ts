import { useMutation } from '@tanstack/react-query'

import { securityKeys } from '../constants/security.keys'
import { securityService } from '../services/security.service'

/** Envía (o reenvía) el código para activar la verificación en dos pasos. */
export function useRequestTwoFactor() {
  return useMutation({
    mutationKey: securityKeys.requestTwoFactor(),
    mutationFn: securityService.requestTwoFactor,
    meta: { skipErrorToast: true },
  })
}
