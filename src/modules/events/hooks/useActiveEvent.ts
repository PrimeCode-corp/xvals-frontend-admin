import { usePermissions } from '@/modules/security'

import { selectLastEventId, useEventsLastEventStore } from '../stores/events.store'
import type { EventId, QuinceEvent } from '../types/events.schemas'
import { isEventNotFound } from '../utils/event-errors'
import { useEventId } from './useEventId'
import { useEvent, useEvents } from './useEvents'

export interface IActiveEvent {
  /** Evento activo, o `null` si no hay ninguno (o hay varios y aún no se eligió). */
  eventId: EventId
  /** Sus datos; `undefined` mientras cargan. */
  event: QuinceEvent | undefined
  /** Aún no se sabe cuál es el evento activo. */
  isResolving: boolean
}

/**
 * Evento activo en cualquier página: el de la URL y, en las que no tienen evento (Seguridad,
 * Integraciones…), el último abierto o el único que hay. Con varios y sin uno abierto antes no se
 * elige por el usuario: `null`.
 */
export function useActiveEvent(): IActiveEvent {
  const { can, isPending } = usePermissions()
  const { data: events, isLoading } = useEvents({ enabled: can('events.view') })
  const lastId = useEventsLastEventStore(selectLastEventId)
  const routeId = useEventId()
  const { data: routeEvent, error } = useEvent(routeId)

  if (routeId !== null && !isEventNotFound(error)) {
    return { eventId: routeId, event: routeEvent, isResolving: false }
  }

  const event =
    events?.find(({ id }) => id === lastId) ?? (events?.length === 1 ? events[0] : undefined)
  return { eventId: event?.id ?? null, event, isResolving: isPending || isLoading }
}
