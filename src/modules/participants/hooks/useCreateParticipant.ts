import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'

import { participantsKeys } from '../constants/participants.keys'
import { participantsService } from '../services/participants.service'
import { useInvalidateParticipants } from './useInvalidateParticipants'

/** Registra un invitado. El backend genera su enlace único de confirmación. */
export function useCreateParticipant() {
  const invalidate = useInvalidateParticipants()

  return useMutation({
    mutationKey: participantsKeys.create(),
    mutationFn: participantsService.create,
    onSuccess: (participant) => {
      toast.success(`"${participant.nombre_completo}" registrado con éxito`)
      return invalidate()
    },
  })
}
