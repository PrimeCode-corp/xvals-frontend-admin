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
  async listTables(): Promise<SeatingTable[]> {
    const { data } = await apiClient.get<unknown>('/mesas/')
    return seatingTableListSchema.parse(data)
  },

  async createTable(payload: TableFormValues): Promise<SeatingTable> {
    const { data } = await apiClient.post<unknown>('/mesas/', payload)
    return seatingTableSchema.parse(data)
  },

  async updateTable({ id, changes }: IUpdateTableRequest): Promise<SeatingTable> {
    const { data } = await apiClient.patch<unknown>(`/mesas/${id}/`, changes)
    return seatingTableSchema.parse(data)
  },

  /** Elimina la mesa; sus invitados quedan sin mesa. Devuelve cuántos. */
  async deleteTable(id: number): Promise<number> {
    const { data } = await apiClient.delete<unknown>(`/mesas/${id}/`)
    return deleteTableResultSchema.parse(data).liberados
  },

  /**
   * Sienta a los invitados en la mesa o, con `tableId: null`, les quita la mesa. Todo o nada: si
   * no caben, el backend responde 409 `mesa_llena` y no sienta a ninguno.
   */
  async assign({ tableId, participantIds }: IAssignRequest): Promise<AssignResult> {
    const { data } = await apiClient.post<unknown>('/mesas/asignar/', {
      mesa: tableId,
      invitado_ids: participantIds,
    })
    return assignResultSchema.parse(data)
  },
}
