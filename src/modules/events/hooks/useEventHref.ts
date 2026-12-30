import { useCallback } from 'react'

import { eventPath } from '../utils/event-path'
import { useEventId } from './useEventId'

/**
 * Arma enlaces a otra sección del mismo evento: `href('/envios')`. Fuera de un evento devuelve la
 * sección sola, que el router lleva al evento activo.
 */
export function useEventHref() {
  const eventId = useEventId()
  return useCallback(
    (section: string) => (eventId === null ? section : eventPath(eventId, section)),
    [eventId],
  )
}
