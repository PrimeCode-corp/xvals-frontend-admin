import { CalendarX, CircleAlert } from 'lucide-react'
import { Fragment, useEffect, useLayoutEffect } from 'react'
import { Link, Outlet, useLocation } from 'react-router'

import {
  EVENTS_ROUTES,
  eventSection,
  isEventNotFound,
  needsUnlinkAttention,
  selectRemember,
  UnlinkRequestNotice,
  useEvent,
  useEventId,
  useEventsLastEventStore,
} from '@/modules/events'
import { getErrorMessage } from '@/shared/api-client'
import { Callout } from '@/shared/components/callout'
import { EmptyState } from '@/shared/components/empty-state'
import { Button } from '@/shared/components/ui/button'
import { Spinner } from '@/shared/components/ui/spinner'

import { requirePermissionStyles as styles } from './RequirePermission.styles'
import { resetEventStores } from './reset-event-stores'

/**
 * Secciones de un evento (`/quinceanos/:eventId/…`). Si no existe o es de otro usuario, lo explica.
 * Espera al evento: sus permisos deciden qué secciones y acciones hay.
 */
export function EventScope() {
  const eventId = useEventId()
  const { pathname } = useLocation()
  const { data: event, error, refetch } = useEvent(eventId)
  const remember = useEventsLastEventStore(selectRemember)
  const isKnown = event !== undefined

  // Al pasar de un evento a otro. De layout: antes que los efectos de la página, que pueden fijar
  // un filtro desde la URL (`?incompletos=1`).
  useLayoutEffect(() => {
    if (useEventsLastEventStore.getState().lastEventId !== eventId) resetEventStores()
  }, [eventId])

  useEffect(() => {
    if (eventId !== null && isKnown) remember(eventId)
  }, [eventId, isKnown, remember])

  if (eventId === null || isEventNotFound(error)) {
    return (
      <EmptyState
        icon={CalendarX}
        title="No encontramos este quinceaños"
        description="Puede que se haya eliminado o que no tengas acceso a él."
        action={
          <Button nativeButton={false} render={<Link to={EVENTS_ROUTES.LIST} />}>
            Ver quinceaños
          </Button>
        }
      />
    )
  }

  if (!event) {
    return error ? (
      <Callout tone="danger" icon={CircleAlert} title={getErrorMessage(error)}>
        <Button variant="secondary" size="sm" onClick={() => void refetch()}>
          Reintentar
        </Button>
      </Callout>
    ) : (
      <p className={styles.pending}>
        <Spinner aria-hidden /> Cargando el quinceaños…
      </p>
    )
  }

  // A quien le toca atenderla la ve en todas las secciones; los demás, en el resumen
  const showRequest =
    event.solicitud_desvinculacion !== null &&
    (needsUnlinkAttention(event) || eventSection(pathname) === '/')

  // key: diálogos, selección y formularios no pasan de un evento a otro
  return (
    <Fragment key={eventId}>
      {showRequest && (
        <div className={styles.notice}>
          <UnlinkRequestNotice event={event} />
        </div>
      )}
      <Outlet />
    </Fragment>
  )
}
