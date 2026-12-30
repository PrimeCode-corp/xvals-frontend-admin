import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'

import { useEventId } from '@/modules/events'

import { participantsKeys } from '../constants/participants.keys'
import { participantsService } from '../services/participants.service'
import type { CreateParticipantRequest } from '../types/participants.schemas'
import { useInvalidateParticipants } from './useInvalidateParticipants'

interface ICreateParticipantVariables {
  payload: CreateParticipantRequest
  /** Ya se avisó de que hay uno idéntico y se quiere crear de todos modos. */
  confirmDuplicate?: boolean
}

/** Registra un invitado. El backend genera su enlace único de confirmación. */
export function useCreateParticipant() {
  const eventId = useEventId()
  const invalidate = useInvalidateParticipants()

  return useMutation({
    mutationKey: participantsKeys.create(),
    mutationFn: ({ payload, confirmDuplicate }: ICreateParticipantVariables) =>
      participantsService.create(eventId, payload, confirmDuplicate),
    onSuccess: (participant) => {
      toast.success(`"${participant.nombre_visible}" registrado con éxito`)
      return invalidate()
    },
    // El diálogo muestra el error: en su campo, como pregunta (posible duplicado) o en un toast
    meta: { skipErrorToast: true },
  })
}
