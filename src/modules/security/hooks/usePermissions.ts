import { selectUser, useAuthSessionStore } from '@/modules/auth'
import { type Capability, type Role, roleCan } from '@/shared/permissions'

import { useAccount } from './useAccount'

export interface IPermissions {
  /** Rol vigente, o `null` mientras no se conoce. */
  role: Role | null
  /** Aún no se conoce el rol (sesión anterior a los roles y cuenta cargando). */
  isPending: boolean
  can: (capability: Capability) => boolean
}

/**
 * Permisos del usuario con sesión. La fuente de verdad es la cuenta (`GET /cuenta/`); mientras
 * carga se usa el `rol` que guardó el login. Sin ninguno de los dos, nada está permitido.
 */
export function usePermissions(): IPermissions {
  const sessionRole = useAuthSessionStore(selectUser)?.rol ?? null
  const { data: account, isError } = useAccount()
  const role = account?.rol ?? sessionRole

  return {
    role,
    isPending: role === null && !isError,
    can: (capability) => roleCan(role, capability),
  }
}
