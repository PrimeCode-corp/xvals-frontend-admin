import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { invitationKeys } from '../constants/invitation.keys'
import { invitationService } from '../services/invitation.service'
import type { Invitation, InvitationResponseRequest } from '../types/invitation.schemas'

/** Invitación pública de un invitado por su token. Un enlace inválido no se reintenta. */
export function useInvitation(token: string) {
  return useQuery({
    queryKey: invitationKeys.detail(token),
    queryFn: () => invitationService.getByToken(token),
    retry: false,
  })
}

/** Registra la respuesta del invitado y actualiza su estado en la caché. */
export function useRespondInvitation(token: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: invitationKeys.respond(),
    mutationFn: (payload: InvitationResponseRequest) => invitationService.respond(token, payload),
    onSuccess: (result) => {
      queryClient.setQueryData<Invitation>(invitationKeys.detail(token), (prev) =>
        prev
          ? {
              ...prev,
              estado: result.estado ?? prev.estado,
              pases_confirmados: result.pases_confirmados ?? prev.pases_confirmados,
              respondido_en: result.respondido_en ?? prev.respondido_en,
            }
          : prev,
      )
    },
  })
}
