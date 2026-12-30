import { useLocation } from 'react-router'

import type { EventId } from '../types/events.schemas'
import { eventIdFromPath } from '../utils/event-path'

/**
 * Evento de la URL (`/quinceanos/:eventId/…`), o `null` fuera de un evento. Es el que usan las
 * secciones de un evento en sus peticiones y query keys: cada pestaña trabaja con el suyo.
 */
export function useEventId(): EventId {
  return eventIdFromPath(useLocation().pathname)
}
