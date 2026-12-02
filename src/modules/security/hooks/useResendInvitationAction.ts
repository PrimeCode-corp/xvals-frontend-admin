import { toast } from 'sonner'

import { getErrorMessage, getRetryAfter, parseApiError } from '@/shared/api-client'
import { formatCountdown } from '@/shared/utils/format-countdown'

import { SECURITY_ERROR_REASONS } from '../constants/security.constants'
import { useResendInvitation } from './useUserMutations'

interface IInvitedUser {
  id: string
  name: string
}

/**
 * Reenvía la invitación y avisa del resultado: enviada, envío fallido (con "Reintentar"),
 * 429 (espera en m:ss) o 409 `ya_activo` (ya creó su contraseña).
 */
export function useResendInvitationAction() {
  const resendInvitation = useResendInvitation()

  const resend = (user: IInvitedUser) => {
    resendInvitation.mutate(user.id, {
      onSuccess: ({ enviada, destino }) => {
        if (enviada) {
          toast.success('Reenviamos la invitación.', {
            description: destino ? `Le llegará a ${destino}.` : undefined,
          })
        } else {
          toast.warning('No pudimos enviar la invitación.', {
            description: 'El enlace anterior ya no sirve. Vuelve a intentarlo en un momento.',
            action: { label: 'Reintentar', onClick: () => resend(user) },
          })
        }
      },
      onError: (error) => {
        const seconds = getRetryAfter(error)
        if (seconds !== null) {
          toast.error(`Espera ${formatCountdown(seconds)} para volver a enviarla.`)
        } else if (parseApiError(error)?.motivo === SECURITY_ERROR_REASONS.ALREADY_ACTIVE) {
          toast.info(`${user.name} ya creó su contraseña.`)
        } else {
          toast.error(getErrorMessage(error))
        }
      },
    })
  }

  return { resend, isPending: resendInvitation.isPending }
}
