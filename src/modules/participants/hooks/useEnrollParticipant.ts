import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'

import { useEventId } from '@/modules/events'

import { participantsKeys } from '../constants/participants.keys'
import { participantsService } from '../services/participants.service'
import type { IEnrollRequest, Participant } from '../types/participants.schemas'
import { toastEnrollment } from '../utils/enrollment'
import { useInvalidateParticipants } from './useInvalidateParticipants'

interface IEnrollParticipantVariables {
  participant: Participant
  payload: IEnrollRequest
}

/**
 * Registra la inscripción de un invitado desde el panel y, si se pide, le envía la confirmación de
 * asistencia. Si el mensaje no sale, la inscripción queda hecha: no es un error.
 */
export function useEnrollParticipant() {
  const eventId = useEventId()
  const invalidate = useInvalidateParticipants()

  return useMutation({
    mutationKey: participantsKeys.enroll(),
    mutationFn: ({ participant, payload }: IEnrollParticipantVariables) =>
      participantsService.enroll(eventId, participant.id, payload),
    onSuccess: ({ invitado, confirmacion }, { payload }) => {
      const done = `Inscripción de "${invitado.nombre_visible}" registrada`
      if (payload.avisar) toastEnrollment(done, confirmacion ?? null)
      else toast.success(done)
    },
    // También si falla: un 409 (`ya_inscrito`, `cancelado`) significa que la lista está desactualizada.
    onSettled: () => invalidate(),
  })
}
