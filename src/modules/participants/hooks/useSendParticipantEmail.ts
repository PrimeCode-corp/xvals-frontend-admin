import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'

import { participantsKeys } from '../constants/participants.keys'
import { participantsService } from '../services/participants.service'
import type { Participant } from '../types/participants.schemas'
import { useInvalidateParticipants } from './useInvalidateParticipants'

/** Envía la invitación por correo (Mailtrap) a un invitado. */
export function useSendParticipantEmail() {
  const invalidate = useInvalidateParticipants()

  return useMutation({
    mutationKey: participantsKeys.sendEmail(),
    mutationFn: (participant: Participant) => participantsService.sendEmail(participant.id),
    onSuccess: (result, participant) => {
      toast.success(
        `Correo enviado a ${participant.nombre_completo}${result.sandbox ? ' (Mailtrap Sandbox)' : ''}`,
      )
    },
    // El intento queda registrado aunque falle: se refresca igual.
    onSettled: () => invalidate(),
  })
}
