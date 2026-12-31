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

/**
 * El evento cambió mientras tanto (otra persona actuó antes o ya no se ve): lo que se intentaba ya no
 * procede. Que el anfitrión no esté disponible no cuenta: se puede elegir al planner.
 */
export const isOutdatedEventError = (error: unknown): boolean =>
  [403, 404, 409].includes(getErrorStatus(error) ?? 0) &&
  !hasEventReason(error, EVENT_ERROR_REASONS.HOST_UNAVAILABLE)

/** El backend no envió nada: la invitación web no está publicada, o la retiraron mientras tanto. */
export const isLinksUnavailableError = (error: unknown): boolean =>
  hasEventReason(error, EVENT_ERROR_REASONS.LINKS_UNAVAILABLE)

/** `/eventos/:id/` respondió 404: el evento no existe o es de otro usuario. */
export const isEventNotFound = (error: unknown): boolean => getErrorStatus(error) === 404
