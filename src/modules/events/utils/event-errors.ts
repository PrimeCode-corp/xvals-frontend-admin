import { getErrorStatus, parseApiError } from '@/shared/api-client'

import { EVENT_ERROR_REASONS } from '../constants/events.constants'

type EventErrorReason = (typeof EVENT_ERROR_REASONS)[keyof typeof EVENT_ERROR_REASONS]

export const hasEventReason = (error: unknown, reason: EventErrorReason): boolean =>
  parseApiError(error)?.motivo === reason

/** La API respondió, pero la petición no tenía un evento válido (no es una caída del backend). */
export function isEventError(error: unknown): boolean {
  return (
    hasEventReason(error, EVENT_ERROR_REASONS.REQUIRED) ||
    hasEventReason(error, EVENT_ERROR_REASONS.NOT_FOUND) ||
    hasEventReason(error, EVENT_ERROR_REASONS.NONE)
  )
}

/** `/eventos/:id/` respondió 404: el evento no existe o es de otro usuario. */
export const isEventNotFound = (error: unknown): boolean => getErrorStatus(error) === 404
