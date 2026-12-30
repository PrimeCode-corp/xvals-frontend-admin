import { apiClient } from '@/shared/api-client'

import {
  type CreateEventRequest,
  type DeletedEvent,
  deletedEventListSchema,
  type EventKeeper,
  eventListSchema,
  eventSchema,
  type QuinceEvent,
  type RestoreEventRequest,
  type UnlinkResult,
  unlinkResultSchema,
  type UpdateEventRequest,
} from '../types/events.schemas'

export const eventsService = {
  /** Los eventos que el usuario puede ver, del más reciente al más antiguo. */
  async list(): Promise<QuinceEvent[]> {
    const { data } = await apiClient.get<unknown>('/eventos/')
    return eventListSchema.parse(data)
  },

  async get(id: number): Promise<QuinceEvent> {
    const { data } = await apiClient.get<unknown>(`/eventos/${id}/`)
    return eventSchema.parse(data)
  },

  async create(payload: CreateEventRequest): Promise<QuinceEvent> {
    const { data } = await apiClient.post<unknown>('/eventos/', payload)
    return eventSchema.parse(data)
  },

  /** Cambia los datos, lo archiva o lo reabre (`estado`). */
  async update(id: number, changes: UpdateEventRequest): Promise<QuinceEvent> {
    const { data } = await apiClient.patch<unknown>(`/eventos/${id}/`, changes)
    return eventSchema.parse(data)
  },

  /** Quita al planner o al anfitrión; `keeper` conserva el evento. No se puede pasar a otra persona. */
  async unlink(id: number, keeper: EventKeeper): Promise<UnlinkResult> {
    const { data } = await apiClient.post<unknown>(`/eventos/${id}/desvincular/`, {
      conserva: keeper,
    })
    return unlinkResultSchema.parse(data)
  },

  /** Con o sin datos. El equipo de XVals lo puede restaurar. */
  async remove(id: number): Promise<void> {
    await apiClient.delete(`/eventos/${id}/`)
  },

  /** Los eliminados, del más reciente al más antiguo. */
  async listDeleted(): Promise<DeletedEvent[]> {
    const { data } = await apiClient.get<unknown>('/eventos/eliminados/')
    return deletedEventListSchema.parse(data)
  },

  async restore(id: number, people: RestoreEventRequest): Promise<QuinceEvent> {
    const { data } = await apiClient.post<unknown>(`/eventos/${id}/restaurar/`, people)
    return eventSchema.parse(data)
  },
}
