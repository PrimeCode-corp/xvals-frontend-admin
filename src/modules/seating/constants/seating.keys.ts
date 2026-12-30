import type { EventId } from '@/modules/events'
import { participantsKeys } from '@/modules/participants'

/**
 * Query key factory del módulo seating. Cuelga de `participantsKeys.all`: lo que cambia a un
 * invitado (eliminarlo, su respuesta) cambia la ocupación de su mesa, así que las mesas se
 * refrescan junto con la lista de invitados.
 */
export const seatingKeys = {
  all: [...participantsKeys.all, 'seating'] as const,
  tables: (eventId: EventId) => [...seatingKeys.all, 'tables', eventId] as const,
  createTable: () => [...seatingKeys.all, 'create-table'] as const,
  updateTable: () => [...seatingKeys.all, 'update-table'] as const,
  deleteTable: () => [...seatingKeys.all, 'delete-table'] as const,
  assign: () => [...seatingKeys.all, 'assign'] as const,
} as const
