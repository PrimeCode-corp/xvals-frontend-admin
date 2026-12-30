import { MASS_SEND_AUDIENCES } from '../constants/deliveries.constants'
import type { MassSendFormValues } from '../types/deliveries.schemas'

/** Texto del diálogo de confirmación según los destinatarios y si se reenvía. */
export function getMassSendConfirmText({ audience, skipAlreadySent }: MassSendFormValues): string {
  const resend = skipAlreadySent
    ? ' que aún no la recibieron'
    : ', incluso a quienes ya la recibieron'
  return `¿Enviar la invitación por correo ${MASS_SEND_AUDIENCES[audience].confirm} los participantes con correo${resend}?`
}
