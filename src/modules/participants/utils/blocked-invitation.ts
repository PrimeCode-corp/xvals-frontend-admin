import { z } from 'zod'

import { formatFieldNames } from '@/modules/settings'
import { getErrorMessage, getErrorResponseData } from '@/shared/api-client'

/** Aviso para quien tiene la invitación bloqueada por datos faltantes. */
export const BLOCKED_INVITATION_HINT = 'Invitación bloqueada hasta completar los datos'

/** 409 del envío individual a un participante con la invitación bloqueada. */
const blockedResponseSchema = z.object({
  motivo: z.literal('datos_incompletos'),
  datos_faltantes: z.array(z.string()).nullish(),
})

/**
 * Mensaje del error de un envío individual. Si la invitación está bloqueada por datos faltantes,
 * explica qué falta y cómo desbloquearla; si no, el mensaje habitual.
 */
export function sendErrorMessage(error: unknown, name: string): string {
  const blocked = blockedResponseSchema.safeParse(getErrorResponseData(error))
  if (!blocked.success) return getErrorMessage(error)
  const missing = blocked.data.datos_faltantes?.length
    ? ` (falta ${formatFieldNames(blocked.data.datos_faltantes)})`
    : ''
  return `No se envió: la invitación de ${name} está bloqueada${missing}. Completa sus datos o usa "Pedir datos faltantes".`
}
