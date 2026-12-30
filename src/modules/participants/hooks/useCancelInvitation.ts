import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'

import { useEventId } from '@/modules/events'

import { participantsKeys } from '../constants/participants.keys'
import { participantsService } from '../services/participants.service'
import type { Participant } from '../types/participants.schemas'
import { toastWithNotice } from '../utils/notice-toast'
import { useInvalidateParticipants } from './useInvalidateParticipants'

interface ICancelInvitationVariables {
  participant: Participant
  /** Avisa al invitado por correo. */
  notify: boolean
}

/** Cancela la invitación (anula su enlace) y, si se pide, avisa al invitado. */
export function useCancelInvitation() {
  const eventId = useEventId()
  const invalidate = useInvalidateParticipants()

  return useMutation({
    mutationKey: participantsKeys.cancelInvitation(),
    mutationFn: ({ participant, notify }: ICancelInvitationVariables) =>
      participantsService.cancelInvitation(eventId, participant.id, notify),
    onSuccess: ({ aviso }, { participant }) => {
      const done = `Invitación de "${participant.nombre_visible}" cancelada`
      if (aviso) toastWithNotice(done, aviso)
      else toast.success(done)
    },
    // También si falla: un 409 (`ya_cancelado`) significa que la lista está desactualizada.
    onSettled: () => invalidate(),
  })
}
