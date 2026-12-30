import { type EventId, eventParams } from '@/modules/events'
import { apiClient } from '@/shared/api-client'

import {
  type AssignResult,
  assignResultSchema,
  deleteTableResultSchema,
  type IAssignRequest,
  type IUpdateTableRequest,
  type SeatingTable,
  seatingTableListSchema,
  seatingTableSchema,
  type TableFormValues,
} from '../types/seating.schemas'

/** Mesas del evento. Quién está en cada una sale de la lista de invitados (`mesa`). */
export const seatingService = {
  /** Todas las mesas, por número, con su ocupación. */
  async listTables(eventId: EventId): Promise<SeatingTable[]> {
    const { data } = await apiClient.get<unknown>('/mesas/', { params: eventParams(eventId) })
    return seatingTableListSchema.parse(data)
  },

  async createTable(eventId: EventId, payload: TableFormValues): Promise<SeatingTable> {
    const { data } = await apiClient.post<unknown>('/mesas/', payload, {
      params: eventParams(eventId),
    })
    return seatingTableSchema.parse(data)
  },

  async updateTable(eventId: EventId, { id, changes }: IUpdateTableRequest): Promise<SeatingTable> {
    const { data } = await apiClient.patch<unknown>(`/mesas/${id}/`, changes, {
      params: eventParams(eventId),
    })
    return seatingTableSchema.parse(data)
  },

  /** Elimina la mesa; sus invitados quedan sin mesa. Devuelve cuántos. */
  async deleteTable(eventId: EventId, id: number): Promise<number> {
    const { data } = await apiClient.delete<unknown>(`/mesas/${id}/`, {
      params: eventParams(eventId),
    })
    return deleteTableResultSchema.parse(data).liberados
  },

  /**
   * Sienta a los invitados en la mesa o, con `tableId: null`, les quita la mesa. Todo o nada: si
   * no caben, el backend responde 409 `mesa_llena` y no sienta a ninguno.
   */
  async assign(
    eventId: EventId,
    { tableId, participantIds }: IAssignRequest,
  ): Promise<AssignResult> {
    const { data } = await apiClient.post<unknown>(
      '/mesas/asignar/',
      {
        mesa: tableId,
        invitado_ids: participantIds,
      },
      { params: eventParams(eventId) },
    )
    return assignResultSchema.parse(data)
  },
}
