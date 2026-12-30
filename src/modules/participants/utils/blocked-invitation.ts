import { z } from 'zod'

import { formatFieldNames } from '@/modules/settings'
import { getErrorMessage, getErrorResponseData, parseApiError } from '@/shared/api-client'

import { emailErrorMessage, UNCERTAIN_EMAIL_MESSAGE } from './email-errors'

/** Aviso para quien tiene la invitación bloqueada por datos faltantes. */
export const BLOCKED_INVITATION_HINT = 'Invitación bloqueada hasta completar los datos'

/** 409 del envío individual a un participante con la invitación bloqueada. */
const blockedResponseSchema = z.object({
  motivo: z.literal('datos_incompletos'),
  datos_faltantes: z.array(z.string()).nullish(),
})

/** 400: se intentó y no salió. */
const failedEmailSchema = z.object({
  success: z.literal(false),
  code: z.union([z.string(), z.number()]).nullish(),
})

const uncertainSendSchema = z.object({ dudoso: z.literal(true) })

/** 409: no se intentó. */
const NOT_SENT_MESSAGES: Record<string, string> = {
  cancelado: 'su invitación está cancelada. Reactívala para enviársela.',
  sin_correo: 'no tiene un correo registrado. Agrégalo al editar sus datos.',
}

/** El correo salió, pero no se sabe si llegó: no es un fallo. */
export const isUncertainSend = (error: unknown): boolean =>
  uncertainSendSchema.safeParse(getErrorResponseData(error)).success

/**
 * Mensaje del error de un envío individual: por `motivo` si no se intentó (si faltan datos, dice
 * cuáles y cómo desbloquearla), por `code` si el correo no salió, y si no, el mensaje habitual.
 */
export function sendErrorMessage(error: unknown, name: string): string {
  const data = getErrorResponseData(error)
  const blocked = blockedResponseSchema.safeParse(data)
  if (blocked.success) {
    const missing = blocked.data.datos_faltantes?.length
      ? ` (falta ${formatFieldNames(blocked.data.datos_faltantes)})`
      : ''
    return `No se envió: la invitación de ${name} está bloqueada${missing}. Completa sus datos o usa "Pedir datos faltantes".`
  }
  if (isUncertainSend(error)) return `Correo a ${name}: ${UNCERTAIN_EMAIL_MESSAGE}`
  const failed = failedEmailSchema.safeParse(data)
  if (failed.success) return `No se envió a ${name}. ${emailErrorMessage(failed.data.code)}`
  const reason = NOT_SENT_MESSAGES[parseApiError(error)?.motivo ?? '']
  return reason ? `No se envió a ${name}: ${reason}` : getErrorMessage(error)
}
