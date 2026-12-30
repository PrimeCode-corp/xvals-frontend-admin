import { useMutation, useQueryClient } from '@tanstack/react-query'

import { useEventId } from '@/modules/events'
import { participantsKeys } from '@/modules/participants'

import { seatingKeys } from '../constants/seating.keys'
import { seatingService } from '../services/seating.service'
import type { IAssignRequest, IUpdateTableRequest, TableFormValues } from '../types/seating.schemas'

/**
 * Refresca las mesas y la lista de invitados (su `mesa`): las claves de `seating` cuelgan de
 * `participantsKeys.all`, así que una sola invalidación cubre ambas.
 */
function useInvalidateSeating() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: participantsKeys.all })
}

/** Crea una mesa. Los errores se muestran en el formulario. */
export function useCreateTable() {
  const invalidate = useInvalidateSeating()
  const eventId = useEventId()

  return useMutation({
    mutationKey: seatingKeys.createTable(),
    mutationFn: (values: TableFormValues) => seatingService.createTable(eventId, values),
    meta: { skipErrorToast: true },
    onSuccess: () => invalidate(),
  })
}

/** Cambia número, nombre o capacidad. Los errores se muestran en el formulario. */
export function useUpdateTable() {
  const invalidate = useInvalidateSeating()
  const eventId = useEventId()

  return useMutation({
    mutationKey: seatingKeys.updateTable(),
    mutationFn: (request: IUpdateTableRequest) => seatingService.updateTable(eventId, request),
    meta: { skipErrorToast: true },
    onSuccess: () => invalidate(),
  })
}

/** Elimina una mesa: sus invitados quedan sin mesa. */
export function useDeleteTable() {
  const invalidate = useInvalidateSeating()
  const eventId = useEventId()

  return useMutation({
    mutationKey: seatingKeys.deleteTable(),
    mutationFn: (id: number) => seatingService.deleteTable(eventId, id),
    // También si falla (404): la lista estaba desactualizada.
    onSettled: () => invalidate(),
  })
}

/**
 * Sienta, mueve o quita invitados de una mesa. Si falla (409 `mesa_llena`, 400 por un invitado
 * que ya no existe), el toast global muestra el motivo y la lista se refresca.
 */
export function useAssignTable() {
  const invalidate = useInvalidateSeating()
  const eventId = useEventId()

  return useMutation({
    mutationKey: seatingKeys.assign(),
    mutationFn: (request: IAssignRequest) => seatingService.assign(eventId, request),
    onSettled: () => invalidate(),
  })
}
