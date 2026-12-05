import { useState } from 'react'

import { getRetryAfter, parseApiError } from '@/shared/api-client'
import { useCountdown } from '@/shared/hooks/use-countdown'

/**
 * Espera impuesta por un 429 (`reintentar_en`): `lockFrom(error)` la inicia si el error la trae y
 * devuelve si lo hizo. Mientras `isLocked`, el formulario no se puede enviar.
 */
export function useRetryLock() {
  const countdown = useCountdown()
  const [reason, setReason] = useState<string>()

  const lockFrom = (error: unknown): boolean => {
    const seconds = getRetryAfter(error)
    if (!seconds) return false
    setReason(parseApiError(error)?.motivo)
    countdown.start(seconds)
    return true
  }

  return { isLocked: countdown.isRunning, remaining: countdown.remaining, reason, lockFrom }
}
