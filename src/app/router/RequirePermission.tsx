import type { ReactNode } from 'react'

import { NoAccessPage } from '@/app/pages/no-access'
import { type PanelCapability, useEventPermissions } from '@/modules/events'
import { Spinner } from '@/shared/components/ui/spinner'

import { requirePermissionStyles as styles } from './RequirePermission.styles'

interface IRequirePermissionProps {
  capability: PanelCapability
  children: ReactNode
}

/**
 * Guard de rutas, por rol o por los permisos en el evento: sin la capacidad muestra "No tienes acceso" (dentro del layout, con
 * enlace al resumen). Mientras el rol no se conoce espera, para no negar ni mostrar de más.
 */
export function RequirePermission({ capability, children }: IRequirePermissionProps) {
  const { can, isPending } = useEventPermissions()

  if (isPending) {
    return (
      <p className={styles.pending}>
        <Spinner aria-hidden /> Cargando permisos…
      </p>
    )
  }

  return can(capability) ? children : <NoAccessPage />
}
