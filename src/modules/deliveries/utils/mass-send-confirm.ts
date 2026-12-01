import { DELIVERY_CHANNELS, MASS_SEND_AUDIENCES } from '../constants/deliveries.constants'
import type { MassSendFormValues } from '../types/deliveries.schemas'

/** Texto del diálogo de confirmación según canal, destinatarios y si se reenvía. */
export function getMassSendConfirmText({
  channel,
  audience,
  skipAlreadySent,
}: Pick<MassSendFormValues, 'channel' | 'audience' | 'skipAlreadySent'>): string {
  const { label, recipients } = DELIVERY_CHANNELS[channel]
  const resend = skipAlreadySent
    ? ' que aún no la recibieron'
    : ', incluso a quienes ya la recibieron'
  return `¿Enviar la invitación por ${label} ${MASS_SEND_AUDIENCES[audience].confirm} ${recipients}${resend}?`
}
