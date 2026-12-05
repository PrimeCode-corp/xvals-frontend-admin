import type { ReactNode } from 'react'

import { NoAccessPage } from '@/app/pages/no-access'
import { usePermissions } from '@/modules/security'
import { Spinner } from '@/shared/components/ui/spinner'
import type { Capability } from '@/shared/permissions'

import { requirePermissionStyles as styles } from './RequirePermission.styles'

interface IRequirePermissionProps {
  capability: Capability
  children: ReactNode
}

/**
 * Guard de rutas por rol: sin la capacidad muestra "No tienes acceso" (dentro del layout, con
 * enlace al resumen). Mientras el rol no se conoce espera, para no negar ni mostrar de más.
 */
export function RequirePermission({ capability, children }: IRequirePermissionProps) {
  const { can, isPending } = usePermissions()

  if (isPending) {
    return (
      <p className={styles.pending}>
        <Spinner aria-hidden /> Cargando permisos…
      </p>
    )
  }

  return can(capability) ? children : <NoAccessPage />
}
