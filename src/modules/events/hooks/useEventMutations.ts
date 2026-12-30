import { type QueryClient, useMutation, useQueryClient } from '@tanstack/react-query'

import { securityKeys } from '@/modules/security'

import { eventsKeys } from '../constants/events.keys'
import { eventsService } from '../services/events.service'
import type {
  EventKeeper,
  QuinceEvent,
  RestoreEventRequest,
  UpdateEventRequest,
} from '../types/events.schemas'

/** La lista y la cuenta: si se puede crear otro evento y el cupo vienen en `/cuenta/`. */
const refreshList = (queryClient: QueryClient) =>
  Promise.all([
    queryClient.invalidateQueries({ queryKey: eventsKeys.lists() }),
    queryClient.invalidateQueries({ queryKey: securityKeys.account() }),
  ])

/** Crea un evento. Los errores se muestran en el formulario. */
export function useCreateEvent() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: eventsKeys.create(),
    mutationFn: eventsService.create,
    meta: { skipErrorToast: true },
    onSuccess: (event) => {
      queryClient.setQueryData(eventsKeys.detail(event.id), event)
    },
    // También si falla: p. ej. el cupo se llenó en otra pestaña
    onSettled: () => refreshList(queryClient),
  })
}

interface IUpdateEventVariables {
  id: number
  changes: UpdateEventRequest
}

/**
 * Edita, archiva o reabre un evento, o cambia a sus responsables. Refresca todo el panel: el nombre y la fecha también salen en
 * la configuración y en las invitaciones. Quien lo usa muestra el error.
 */
export function useUpdateEvent() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: eventsKeys.update(),
    mutationFn: ({ id, changes }: IUpdateEventVariables) => eventsService.update(id, changes),
    meta: { skipErrorToast: true },
    onSuccess: (event) => {
      queryClient.setQueryData(eventsKeys.detail(event.id), event)
      queryClient.setQueryData<QuinceEvent[]>(eventsKeys.lists(), (list) =>
        list?.map((item) => (item.id === event.id ? event : item)),
      )
      return queryClient.invalidateQueries()
    },
    // P. ej. un 404: la lista estaba desactualizada
    onError: () => refreshList(queryClient),
  })
}

interface IUnlinkEventVariables {
  id: number
  keeper: EventKeeper
}

/**
 * Separa al planner y al anfitrión de un evento. Si quien lo pide deja de verlo, sale de la lista (y
 * del selector del menú). Quien lo usa muestra el error.
 */
export function useUnlinkEvent() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: eventsKeys.unlink(),
    mutationFn: ({ id, keeper }: IUnlinkEventVariables) => eventsService.unlink(id, keeper),
    meta: { skipErrorToast: true },
    onSuccess: ({ evento }, { id }) => {
      queryClient.setQueryData<QuinceEvent[]>(eventsKeys.lists(), (list) =>
        evento
          ? list?.map((item) => (item.id === id ? evento : item))
          : list?.filter((item) => item.id !== id),
      )
      if (evento) queryClient.setQueryData(eventsKeys.detail(id), evento)
      else queryClient.removeQueries({ queryKey: eventsKeys.detail(id) })
      // Cambian los permisos, el cupo del planner y qué anfitriones están libres
      return queryClient.invalidateQueries()
    },
    // P. ej. `sin_vinculo`: la lista estaba desactualizada
    onError: () => refreshList(queryClient),
  })
}

/** Elimina un evento (recuperable). Quien lo usa muestra el error. */
export function useDeleteEvent() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: eventsKeys.remove(),
    mutationFn: eventsService.remove,
    meta: { skipErrorToast: true },
    onSuccess: (_data, id) => {
      queryClient.setQueryData<QuinceEvent[]>(eventsKeys.lists(), (list) =>
        list?.filter((item) => item.id !== id),
      )
      queryClient.removeQueries({ queryKey: eventsKeys.detail(id) })
      void queryClient.invalidateQueries({ queryKey: eventsKeys.deleted() })
      // Su anfitrión queda sin evento
      void queryClient.invalidateQueries({ queryKey: securityKeys.users() })
    },
    onSettled: () => refreshList(queryClient),
  })
}

interface IRestoreEventVariables {
  id: number
  people: RestoreEventRequest
}

/** Restaura un evento eliminado. Quien lo usa muestra el error y ofrece otro responsable. */
export function useRestoreEvent() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: eventsKeys.restore(),
    mutationFn: ({ id, people }: IRestoreEventVariables) => eventsService.restore(id, people),
    meta: { skipErrorToast: true },
    // También si falla: p. ej. otra persona ya lo restauró
    onSettled: () =>
      Promise.all([
        refreshList(queryClient),
        queryClient.invalidateQueries({ queryKey: eventsKeys.deleted() }),
        queryClient.invalidateQueries({ queryKey: securityKeys.users() }),
      ]),
  })
}
