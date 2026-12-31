import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import { getErrorMessage, getErrorStatus } from '@/shared/api-client'

import { eventsKeys } from '../constants/events.keys'
import { WEB_INVITATION_STATUS } from '../constants/web-invitation.constants'
import { webInvitationService } from '../services/web-invitation.service'
import type { WebInvitationStatus } from '../types/events.schemas'
import { isOutdatedEventError } from '../utils/event-errors'
import { toastOutdatedEvent } from '../utils/event-toasts'
import { replaceEvent } from './useEventMutations'

/** Publica o retira la invitación web: cambia si se puede invitar en ese evento. */
export function useChangeWebInvitation(eventId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: eventsKeys.changeWebInvitation(),
    mutationFn: (status: WebInvitationStatus) => webInvitationService.changeStatus(eventId, status),
    meta: { skipErrorToast: true },
    onSuccess: (event) => {
      replaceEvent(queryClient, event)
      toast.success(WEB_INVITATION_STATUS[event.invitacion_web].done)
    },
    onError: (error) => {
      if (isOutdatedEventError(error)) toastOutdatedEvent(error)
      else toast.error(getErrorMessage(error))
      void queryClient.invalidateQueries({ queryKey: eventsKeys.all })
    },
  })
}

/** La credencial de su tarjeta, sin el secret. `null` si nunca se generó. */
export function useEventCredential(eventId: number) {
  return useQuery({
    queryKey: eventsKeys.credential(eventId),
    queryFn: () => webInvitationService.getCredential(eventId),
    // "Último uso" cambia sin que el panel haga nada
    staleTime: 0,
  })
}

/** Sin respuesta válida, el cambio pudo hacerse igual (y el secret, perderse). */
function toastCredentialError(error: unknown) {
  if (isOutdatedEventError(error)) return toastOutdatedEvent(error)
  const status = getErrorStatus(error)
  return toast.error(getErrorMessage(error), {
    description:
      status == null || status >= 500
        ? 'Puede que el cambio sí se haya hecho: revisa las fechas de la credencial. Si no viste su secret, rótala.'
        : undefined,
  })
}

/**
 * Genera o rota la credencial. El secret queda solo en `data`: hay que llamar a `reset()` al cerrar
 * el diálogo que lo muestra. Con `gcTime: 0` no sobrevive en la caché de mutaciones.
 */
export function useIssueCredential(eventId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: eventsKeys.issueCredential(),
    mutationFn: (action: 'generate' | 'rotate') =>
      action === 'generate'
        ? webInvitationService.generateCredential(eventId)
        : webInvitationService.rotateCredential(eventId),
    gcTime: 0,
    meta: { skipErrorToast: true },
    onSuccess: ({ credencial }) =>
      queryClient.setQueryData(eventsKeys.credential(eventId), credencial),
    onError: (error) => {
      toastCredentialError(error)
      void queryClient.invalidateQueries({ queryKey: eventsKeys.all })
    },
  })
}

/** Revoca la credencial: su tarjeta deja de funcionar al momento. */
export function useRevokeCredential(eventId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: eventsKeys.revokeCredential(),
    mutationFn: () => webInvitationService.revokeCredential(eventId),
    meta: { skipErrorToast: true },
    onSuccess: (credential) => {
      queryClient.setQueryData(eventsKeys.credential(eventId), credential)
      toast.success('Credencial revocada')
    },
    onError: (error) => {
      toastCredentialError(error)
      void queryClient.invalidateQueries({ queryKey: eventsKeys.all })
    },
  })
}
