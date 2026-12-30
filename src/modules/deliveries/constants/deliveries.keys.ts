import type { EventId } from '@/modules/events'

/** Query key factory del módulo deliveries. */
export const deliveriesKeys = {
  all: ['deliveries'] as const,
  list: (eventId: EventId) => [...deliveriesKeys.all, 'list', eventId] as const,
  massSend: () => [...deliveriesKeys.all, 'mass-send'] as const,
} as const
