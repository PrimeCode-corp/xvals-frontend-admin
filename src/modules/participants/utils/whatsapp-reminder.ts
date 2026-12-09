import { quinceaneraFirstName } from '@/modules/settings'

import type { Participant } from '../types/participants.schemas'

/** Pestaña con nombre fijo: los recordatorios reutilizan la misma en lugar de abrir una por clic. */
export const WHATSAPP_REMINDER_TARGET = 'xvals-whatsapp-web'

const WHATSAPP_WEB_SEND_URL = 'https://web.whatsapp.com/send'

type ReminderParticipant = Pick<Participant, 'nombres' | 'ap_paterno' | 'telefono'>

/** Nombres y apellido paterno, sin el materno. Vacío si no tiene ninguno de los dos. */
export function reminderName({ nombres, ap_paterno }: ReminderParticipant): string {
  return [nombres, ap_paterno]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(' ')
}

/**
 * Teléfono en formato internacional solo con dígitos, como lo pide WhatsApp (`51987654321`). El
 * backend ya lo guarda en E.164 (`+51…`): basta con quitar el "+", espacios y separadores.
 */
export function toWhatsAppPhone(phone: string | null | undefined): string {
  return (phone ?? '').replace(/\D/g, '')
}

/**
 * Texto del recordatorio para un invitado pendiente. La plantilla va tal cual la definió el cliente.
 * `quinceanera` es el nombre completo de la quinceañera (`nombre_quinceanera` de la configuración):
 * el mensaje usa solo su nombre de pila (`quinceaneraFirstName`).
 */
export function buildReminderMessage(
  participant: ReminderParticipant,
  quinceanera: string,
): string {
  const name = reminderName(participant)
  const greeting = name ? `Hola, buen dia ${name}.` : 'Hola, buen dia.'

  return (
    `${greeting} Nos comunicamos de parte de XVals - Invitaciones digitales. ` +
    `Para el XV años de la señorita ${quinceaneraFirstName(quinceanera)}. ` +
    'Por el momento su asistencia nos figura como pendiente ' +
    '¿Podria comentarnos si ha tenido algún inconveniente al momento de la confirmación? 😃'
  )
}

/**
 * Enlace de WhatsApp Web con el recordatorio ya escrito: lo envía la persona desde su propio
 * WhatsApp (no pasa por el WABA ni por el backend). `null` si el invitado no tiene teléfono.
 */
export function buildWhatsAppReminderUrl(
  participant: ReminderParticipant,
  quinceanera: string,
): string | null {
  const phone = toWhatsAppPhone(participant.telefono)
  if (!phone) return null

  const text = encodeURIComponent(buildReminderMessage(participant, quinceanera))
  return `${WHATSAPP_WEB_SEND_URL}?phone=${phone}&text=${text}`
}
