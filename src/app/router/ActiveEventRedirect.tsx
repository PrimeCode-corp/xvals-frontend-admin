import { Navigate, useLocation } from 'react-router'

import { EVENTS_ROUTES, eventPath, useActiveEvent } from '@/modules/events'
import { Spinner } from '@/shared/components/ui/spinner'

import { requirePermissionStyles as styles } from './RequirePermission.styles'

/**
 * Rutas sin evento en la URL (`/` y los enlaces guardados de antes, como `/participantes`): llevan
 * a la misma sección del evento activo. Sin ninguno, o con varios y sin elegir, a la lista.
 */
export function ActiveEventRedirect() {
  const { pathname, search, hash } = useLocation()
  const { eventId, isResolving } = useActiveEvent()

  if (isResolving) {
    return (
      <p className={styles.pending}>
        <Spinner aria-hidden /> Cargando tus quinceaños…
      </p>
    )
  }

  const to =
    eventId === null ? EVENTS_ROUTES.LIST : eventPath(eventId, `${pathname}${search}${hash}`)
  return <Navigate to={to} replace />
}
