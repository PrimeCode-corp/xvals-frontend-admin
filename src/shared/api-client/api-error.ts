import { z } from 'zod'

import { getErrorResponseData, parseFieldErrors } from './get-field-errors'

/** Motivos de error comunes a varias rutas de la API. */
export const API_ERROR_REASONS = {
  ACCOUNT_LOCKED: 'cuenta_bloqueada',
  TOO_MANY_REQUESTS: 'demasiadas_solicitudes',
} as const

/**
 * Cuerpo de error de la API: `{ error, motivo?, intentos_restantes?, reintentar_en?, errores? }`.
 * Los campos extra (p. ej. `detail` del 429) se ignoran.
 */
export const apiErrorSchema = z.object({
  error: z.string(),
  motivo: z.string().optional(),
  intentos_restantes: z.number().int().nonnegative().optional(),
  reintentar_en: z.number().int().nonnegative().optional(),
  errores: z.record(z.string(), z.unknown()).optional(),
})

export type ApiError = z.infer<typeof apiErrorSchema>

/** Cuerpo de error validado, o `null` si la respuesta no tiene esa forma. */
export function parseApiError(error: unknown): ApiError | null {
  const result = apiErrorSchema.safeParse(getErrorResponseData(error))
  return result.success ? result.data : null
}

/** Errores por campo anidados en `errores` (`{ errores: { password: ["…"] } }`). */
export function getNestedFieldErrors(error: unknown): Record<string, string> {
  return parseFieldErrors(parseApiError(error)?.errores)
}

/** Espera en segundos si el backend pidió esperar (bloqueo o límite de solicitudes). */
export function getRetryAfter(error: unknown): number | null {
  const seconds = parseApiError(error)?.reintentar_en
  return seconds !== undefined && seconds > 0 ? seconds : null
}
