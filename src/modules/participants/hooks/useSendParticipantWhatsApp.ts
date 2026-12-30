import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'

import { useEventId } from '@/modules/events'

import { participantsKeys } from '../constants/participants.keys'
import { participantsService } from '../services/participants.service'
import type { Participant } from '../types/participants.schemas'
import { sendErrorMessage } from '../utils/blocked-invitation'
import { useInvalidateParticipants } from './useInvalidateParticipants'

/** Envía la invitación oficial (plantilla de Meta) por WhatsApp a un invitado. Solo la usa Chat. */
export function useSendParticipantWhatsApp() {
  const eventId = useEventId()
  const invalidate = useInvalidateParticipants()

  return useMutation({
    mutationKey: participantsKeys.sendWhatsApp(),
    mutationFn: (participant: Participant) =>
      participantsService.sendWhatsApp(eventId, participant.id),
    onSuccess: (_result, participant) => {
      toast.success(`Invitación enviada por WhatsApp a ${participant.nombre_visible}`)
    },
    // Error propio: si la invitación está bloqueada (409), explica qué falta y cómo desbloquearla
    meta: { skipErrorToast: true },
    onError: (error, participant) => {
      toast.error(sendErrorMessage(error, participant.nombre_visible))
    },
    // El intento queda registrado aunque falle: se refresca igual.
    onSettled: () => invalidate(),
  })
}
