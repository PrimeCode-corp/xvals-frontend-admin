import { useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

import { chatKeys } from '../constants/chat.keys'

/** Refresca la conversación de un invitado (p. ej. tras enviarle la plantilla oficial). */
export function useInvalidateConversation() {
  const queryClient = useQueryClient()
  return useCallback(
    (participantId: number) =>
      queryClient.invalidateQueries({ queryKey: chatKeys.conversation(participantId) }),
    [queryClient],
  )
}
