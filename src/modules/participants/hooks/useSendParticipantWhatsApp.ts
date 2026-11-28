import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'

import { participantsKeys } from '../constants/participants.keys'
import { participantsService } from '../services/participants.service'
import type { Participant } from '../types/participants.schemas'
import { useInvalidateParticipants } from './useInvalidateParticipants'

/** Envía la invitación oficial (plantilla de Meta) por WhatsApp a un invitado. */
export function useSendParticipantWhatsApp() {
  const invalidate = useInvalidateParticipants()

  return useMutation({
    mutationKey: participantsKeys.sendWhatsApp(),
    mutationFn: (participant: Participant) => participantsService.sendWhatsApp(participant.id),
    onSuccess: (_result, participant) => {
      toast.success(`Invitación enviada por WhatsApp a ${participant.nombre_completo}`)
    },
    // El intento queda registrado aunque falle: se refresca igual.
    onSettled: () => invalidate(),
  })
}
