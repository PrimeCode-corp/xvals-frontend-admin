import { skipToken, useQuery, useQueryClient } from '@tanstack/react-query'

import { eventsKeys } from '../constants/events.keys'
import { eventsService } from '../services/events.service'
import type { EventId, QuinceEvent } from '../types/events.schemas'
import { isEventNotFound } from '../utils/event-errors'

/** Eventos que el usuario puede ver (`GET /eventos/`). */
export function useEvents({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: eventsKeys.lists(),
    queryFn: eventsService.list,
    enabled,
  })
}

/** Eventos eliminados (`GET /eventos/eliminados/`): solo con `puede_restaurar_eventos`. */
export function useDeletedEvents() {
  return useQuery({ queryKey: eventsKeys.deleted(), queryFn: eventsService.listDeleted })
}

/** Un evento (`GET /eventos/:id/`). Parte de la lista si ya está cargada. Sin id, no carga. */
export function useEvent(id: EventId) {
  const queryClient = useQueryClient()

  return useQuery({
    queryKey: eventsKeys.detail(id),
    queryFn: id === null ? skipToken : () => eventsService.get(id),
    // Un 404 es definitivo: se avisa enseguida
    retry: (failures, error) => !isEventNotFound(error) && failures < 1,
    initialData: () =>
      queryClient.getQueryData<QuinceEvent[]>(eventsKeys.lists())?.find((e) => e.id === id),
    initialDataUpdatedAt: () => queryClient.getQueryState(eventsKeys.lists())?.dataUpdatedAt,
  })
}
