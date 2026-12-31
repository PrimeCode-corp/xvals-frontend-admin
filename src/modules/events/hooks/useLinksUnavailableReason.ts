import { guestLinkBlockedReason, linksUnavailableReason } from '../utils/web-invitation'
import { useEventId } from './useEventId'
import { useEvent } from './useEvents'

/** Por qué no se puede invitar en el evento abierto; `null` si se puede (o si aún no carga). */
export function useLinksUnavailableReason(): string | null {
  const { data: event } = useEvent(useEventId())
  return event ? linksUnavailableReason(event) : null
}

/** Por qué no se puede copiar ni abrir el enlace de un invitado en el evento abierto; `null` si se puede. */
export function useGuestLinkBlockedReason(): string | null {
  const { data: event } = useEvent(useEventId())
  return event ? guestLinkBlockedReason(event) : null
}
