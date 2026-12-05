import { useQuery } from '@tanstack/react-query'

import { securityKeys } from '../constants/security.keys'
import { securityService } from '../services/security.service'

/** Sesiones abiertas del usuario (la actual primero). */
export function useActiveSessions() {
  return useQuery({
    queryKey: securityKeys.sessions(),
    queryFn: securityService.getSessions,
  })
}
