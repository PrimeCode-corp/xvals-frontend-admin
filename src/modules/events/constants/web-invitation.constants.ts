import type { Tone } from '@/shared/types/tone'

import type { WebInvitationStatus } from '../types/events.schemas'

interface IWebInvitationStatusConfig {
  label: string
  tone: Tone
  /** Botón para pasar a este estado. */
  action: string
  /** Toast al terminar. */
  done: string
}

export const WEB_INVITATION_STATUS = {
  sin_tarjeta: {
    label: 'Sin tarjeta',
    tone: 'neutral',
    action: 'Marcar sin tarjeta',
    done: 'La invitación web quedó sin tarjeta',
  },
  publicada: {
    label: 'Publicada',
    tone: 'success',
    action: 'Marcar como publicada',
    done: 'La invitación web quedó publicada',
  },
  retirada: {
    label: 'Retirada',
    tone: 'danger',
    action: 'Retirar',
    done: 'La invitación web quedó retirada',
  },
} as const satisfies Record<WebInvitationStatus, IWebInvitationStatusConfig>
