import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'

import { useEventId } from '@/modules/events'

import { participantsKeys } from '../constants/participants.keys'
import { participantsService } from '../services/participants.service'
import type { Participant } from '../types/participants.schemas'
import { isUncertainSend, sendErrorMessage } from '../utils/blocked-invitation'
import { useInvalidateParticipants } from './useInvalidateParticipants'

/** Envía la invitación por correo (Mailtrap) a un invitado. */
export function useSendParticipantEmail() {
  const eventId = useEventId()
  const invalidate = useInvalidateParticipants()

  return useMutation({
    mutationKey: participantsKeys.sendEmail(),
    mutationFn: (participant: Participant) =>
      participantsService.sendEmail(eventId, participant.id),
    onSuccess: (result, participant) => {
      toast.success(
        `Correo enviado a ${participant.nombre_visible}${result.sandbox ? ' (Mailtrap Sandbox)' : ''}`,
      )
    },
    // Error propio: si la invitación está bloqueada (409), explica qué falta y cómo desbloquearla
    meta: { skipErrorToast: true },
    onError: (error, participant) => {
      const notify = isUncertainSend(error) ? toast.warning : toast.error
      notify(sendErrorMessage(error, participant.nombre_visible))
    },
    // El intento queda registrado aunque falle: se refresca igual.
    onSettled: () => invalidate(),
  })
}
