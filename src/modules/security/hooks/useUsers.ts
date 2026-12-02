import { useQuery } from '@tanstack/react-query'

import { securityKeys } from '../constants/security.keys'
import { usersService } from '../services/users.service'

/** Usuarios que quien mira puede gestionar (`GET /usuarios/`). */
export function useUsers() {
  return useQuery({
    queryKey: securityKeys.users(),
    queryFn: usersService.getUsers,
  })
}
