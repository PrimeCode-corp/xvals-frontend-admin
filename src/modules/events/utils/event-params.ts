import type { EventId } from '../types/events.schemas'

/** Parámetro `?evento=<id>` de las peticiones de un evento. Sin evento, no se envía. */
export const eventParams = (eventId: EventId): { evento?: number } =>
  eventId === null ? {} : { evento: eventId }
