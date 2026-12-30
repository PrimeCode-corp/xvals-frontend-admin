import type { EventId } from '@/modules/events'

/** Query key factory del módulo chat. */
export const chatKeys = {
  all: ['chat'] as const,
  messages: () => [...chatKeys.all, 'messages'] as const,
  conversation: (eventId: EventId, participantId: number) =>
    [...chatKeys.messages(), eventId, participantId] as const,
  send: () => [...chatKeys.all, 'send'] as const,
  simulateReply: () => [...chatKeys.all, 'simulate-reply'] as const,
} as const
