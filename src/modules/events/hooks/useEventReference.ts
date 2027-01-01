import { useEventId } from './useEventId'
import { useEvent } from './useEvents'

/** Referencia del quinceaños abierto: la primera parte de la de sus invitados. `''` si no llega. */
export function useEventReference(): string {
  const { data: event } = useEvent(useEventId())
  return event?.referencia ?? ''
}
