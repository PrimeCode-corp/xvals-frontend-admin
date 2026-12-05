import { Clock } from 'lucide-react'

import { API_ERROR_REASONS } from '@/shared/api-client'
import { Callout } from '@/shared/components/callout'
import { formatCountdown } from '@/shared/utils/format-countdown'

interface IRetryAfterNoticeProps {
  /** `motivo` del 429. */
  reason: string | undefined
  /** Segundos que faltan. */
  remaining: number
}

/** Aviso de espera tras un bloqueo o un límite de solicitudes, con cuenta regresiva. */
export function RetryAfterNotice({ reason, remaining }: IRetryAfterNoticeProps) {
  const time = <strong>{formatCountdown(remaining)}</strong>

  if (reason === API_ERROR_REASONS.ACCOUNT_LOCKED) {
    return (
      <Callout tone="warning" icon={Clock} title="Cuenta bloqueada temporalmente">
        Hubo varios intentos fallidos. Podrás volver a intentarlo en {time}.
      </Callout>
    )
  }

  return (
    <Callout tone="warning" icon={Clock} title="Demasiados intentos">
      Espera {time} antes de volver a intentarlo.
    </Callout>
  )
}
