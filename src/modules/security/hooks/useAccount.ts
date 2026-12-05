import { useQuery } from '@tanstack/react-query'

import { securityKeys } from '../constants/security.keys'
import { securityService } from '../services/security.service'

/** Datos de la cuenta del usuario con sesión (`GET /cuenta/`). */
export function useAccount() {
  return useQuery({
    queryKey: securityKeys.account(),
    queryFn: securityService.getAccount,
    staleTime: 5 * 60_000,
  })
}
