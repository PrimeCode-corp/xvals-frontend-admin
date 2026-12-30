import { useMutation } from '@tanstack/react-query'

import { useActiveEvent } from '@/modules/events'

import { assistantKeys } from '../constants/assistant.constants'
import { assistantService } from '../services/assistant.service'

/**
 * Envía una consulta al asistente sobre el evento activo (`POST /chat/`).
 * El error se muestra como respuesta dentro del chat, así que no lanza el toast global.
 */
export function useAskAssistant() {
  const { eventId } = useActiveEvent()

  return useMutation({
    mutationKey: assistantKeys.ask(),
    mutationFn: (message: string) => assistantService.ask(eventId, message),
    meta: { skipErrorToast: true },
  })
}
