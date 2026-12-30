import type { EventId } from '@/modules/events'

/** Query key factory del módulo settings. */
export const settingsKeys = {
  all: ['settings'] as const,
  detail: (eventId: EventId) => [...settingsKeys.all, 'detail', eventId] as const,
  update: () => [...settingsKeys.all, 'update'] as const,
} as const
