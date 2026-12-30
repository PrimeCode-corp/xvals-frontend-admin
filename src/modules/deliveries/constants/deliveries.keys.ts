import type { EventId } from '@/modules/events'

/** Query key factory del módulo deliveries. */
export const deliveriesKeys = {
  all: ['deliveries'] as const,
  list: (eventId: EventId) => [...deliveriesKeys.all, 'list', eventId] as const,
  /** Envíos a medias. Fuera de `all`: no se refrescan a mitad de uno, que los quitaría de la lista. */
  pendingBatches: (eventId: EventId) => ['deliveries-pending-batches', eventId] as const,
} as const
