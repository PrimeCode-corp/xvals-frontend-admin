import { isInvitationClosed, type Participant, wasSent } from '@/modules/participants'
import { countLabel } from '@/shared/utils/count-label'

import { MASS_SEND_AUDIENCES } from '../constants/deliveries.constants'
import type { MassSendAudience, MassSendFormValues } from '../types/deliveries.schemas'

/** Texto del diálogo de confirmación según los destinatarios y si se reenvía. */
export function getMassSendConfirmText({ audience, skipAlreadySent }: MassSendFormValues): string {
  const resend = skipAlreadySent
    ? ' que aún no la recibieron'
    : ', incluso a quienes ya la recibieron'
  return `¿Enviar la invitación por correo ${MASS_SEND_AUDIENCES[audience].confirm} los participantes con correo${resend}?`
}

const isInAudience = (p: Participant, audience: MassSendAudience) =>
  !isInvitationClosed(p) && (audience === 'todos' || p.estado === 'pendiente')

/** Destinatarios con la invitación bloqueada por datos faltantes: el backend los omite. */
export const countBlocked = (participants: Participant[], audience: MassSendAudience) =>
  participants.filter((p) => isInAudience(p, audience) && p.invitacion_bloqueada).length

/**
 * Destinatarios a los que les llegaría otra vez, según su último correo; `uncertain`, los que quizá
 * ya la tengan. Si el último falló no cuenta, aunque uno anterior hubiera llegado: la lista solo
 * trae el último.
 */
export function countResends(participants: Participant[], audience: MassSendAudience) {
  const reachable = participants.filter(
    (p) => isInAudience(p, audience) && !p.invitacion_bloqueada && p.correo,
  )
  return {
    sent: reachable.filter((p) => wasSent(p.ultimo_envio_correo)).length,
    uncertain: reachable.filter((p) => p.ultimo_envio_correo?.dudoso).length,
  }
}

/** Aviso de que el correo se repetirá. */
export function resendWarning({ sent, uncertain }: ReturnType<typeof countResends>): string {
  return [
    sent > 0 && sentWarning(sent),
    uncertain > 0 &&
      `De ${countLabel(uncertain, 'invitado', 'invitados')} no sabemos si ya la ${uncertain === 1 ? 'tiene' : 'tienen'}.`,
  ]
    .filter(Boolean)
    .join(' ')
}

const sentWarning = (count: number) =>
  `A ${countLabel(count, 'invitado', 'invitados')} que ya la ${count === 1 ? 'recibió' : 'recibieron'} ${
    count === 1 ? 'le' : 'les'
  } llegará otra vez.`
