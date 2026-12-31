import { type QueryClient, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router'

import { securityKeys } from '@/modules/security'

import { eventsKeys } from '../constants/events.keys'
import { EVENTS_ROUTES } from '../constants/events.routes'
import { eventsService } from '../services/events.service'
import type {
  EventKeeper,
  QuinceEvent,
  RestoreEventRequest,
  UpdateEventRequest,
} from '../types/events.schemas'
import { useEventId } from './useEventId'

/** Pone el evento que devolvió la API en su detalle y en la lista. */
export const replaceEvent = (queryClient: QueryClient, event: QuinceEvent) => {
  queryClient.setQueryData(eventsKeys.detail(event.id), event)
  queryClient.setQueryData<QuinceEvent[]>(eventsKeys.lists(), (list) =>
    list?.map((item) => (item.id === event.id ? event : item)),
  )
}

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
      replaceEvent(queryClient, event)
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
 * del selector del menú) y, si lo tenía abierto, vuelve a la lista. Quien lo usa muestra el error.
 */
export function useUnlinkEvent() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const openEventId = useEventId()

  return useMutation({
    mutationKey: eventsKeys.unlink(),
    mutationFn: ({ id, keeper }: IUnlinkEventVariables) => eventsService.unlink(id, keeper),
    meta: { skipErrorToast: true },
    onSuccess: ({ evento }, { id }) => {
      if (evento) replaceEvent(queryClient, evento)
      else {
        if (openEventId === id) void navigate(EVENTS_ROUTES.LIST, { replace: true })
        queryClient.setQueryData<QuinceEvent[]>(eventsKeys.lists(), (list) =>
          list?.filter((item) => item.id !== id),
        )
        // El abierto aún está en pantalla: quitarlo ahora impide que termine el cambio de página
        queryClient.removeQueries({ queryKey: eventsKeys.detail(id), type: 'inactive' })
      }
      // Cambian los permisos, el cupo del planner y qué anfitriones están libres
      return queryClient.invalidateQueries()
    },
    // P. ej. `sin_vinculo`: otra persona los separó antes. También el evento abierto
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: eventsKeys.all })
      void queryClient.invalidateQueries({ queryKey: securityKeys.account() })
    },
  })
}

/** Paso de la solicitud de desvinculación que se envía con un texto. */
export type UnlinkRequestStep = 'request' | 'report' | 'reject'

const SEND_STEP = {
  request: eventsService.requestUnlink,
  report: eventsService.reportUnlink,
  reject: eventsService.rejectUnlink,
} as const satisfies Record<UnlinkRequestStep, unknown>

interface IUnlinkRequestVariables {
  id: number
  step: UnlinkRequestStep
  text: string
}

/** Pide la desvinculación, la reporta o la rechaza. Quien lo usa muestra el error. */
export function useUnlinkRequest() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: eventsKeys.unlinkRequest(),
    mutationFn: ({ id, step, text }: IUnlinkRequestVariables) => SEND_STEP[step](id, text),
    meta: { skipErrorToast: true },
    onSuccess: (event) => replaceEvent(queryClient, event),
    // Otra persona pudo actuar antes, o la respuesta se perdió: se vuelve a traer
    onError: () => void queryClient.invalidateQueries({ queryKey: eventsKeys.all }),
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
    // P. ej. el anfitrión pidió desvincularse mientras tanto
    onError: (_error, id) =>
      void queryClient.invalidateQueries({ queryKey: eventsKeys.detail(id) }),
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
