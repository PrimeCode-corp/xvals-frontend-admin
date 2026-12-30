import type { EventId } from '@/modules/events'

/** Query key factory del módulo system. */
export const systemKeys = {
  all: ['system'] as const,
  /** De todos los eventos (para invalidar). */
  statuses: () => [...systemKeys.all, 'status'] as const,
  status: (eventId: EventId) => [...systemKeys.statuses(), eventId] as const,
} as const
