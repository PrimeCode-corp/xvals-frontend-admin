import { useMutation } from '@tanstack/react-query'

import { assistantKeys } from '../constants/assistant.constants'
import { assistantService } from '../services/assistant.service'

/**
 * Envía una consulta al asistente (`POST /chat/`).
 * El error se muestra como respuesta dentro del chat, así que no lanza el toast global.
 */
export function useAskAssistant() {
  return useMutation({
    mutationKey: assistantKeys.ask(),
    mutationFn: assistantService.ask,
    meta: { skipErrorToast: true },
  })
}
