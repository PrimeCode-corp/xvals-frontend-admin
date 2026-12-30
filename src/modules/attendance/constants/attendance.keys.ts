import type { EventId } from '@/modules/events'
import { participantsKeys } from '@/modules/participants'

/**
 * Query key factory del módulo attendance. Cuelga de `participantsKeys.all`: lo que cambia a un
 * invitado (su estado, sus pases extra, su mesa) cambia lo que se ve en la puerta, así que la
 * asistencia se refresca junto con la lista de invitados.
 */
export const attendanceKeys = {
  all: [...participantsKeys.all, 'attendance'] as const,
  list: (eventId: EventId) => [...attendanceKeys.all, 'list', eventId] as const,
  setEntry: () => [...attendanceKeys.all, 'set-entry'] as const,
} as const

/** Cada cuánto se vuelve a pedir la lista: varias puertas registran a la vez. */
export const ATTENDANCE_REFRESH_MS = 10_000
