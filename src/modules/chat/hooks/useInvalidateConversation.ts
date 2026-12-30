import { useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

import { useEventId } from '@/modules/events'

import { chatKeys } from '../constants/chat.keys'

/** Refresca la conversación de un invitado (p. ej. tras enviarle la plantilla oficial). */
export function useInvalidateConversation() {
  const queryClient = useQueryClient()
  const eventId = useEventId()
  return useCallback(
    (participantId: number) =>
      queryClient.invalidateQueries({ queryKey: chatKeys.conversation(eventId, participantId) }),
    [queryClient, eventId],
  )
}
