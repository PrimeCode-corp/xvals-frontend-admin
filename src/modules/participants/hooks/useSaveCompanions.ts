import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'

import { useEventId } from '@/modules/events'

import { participantsKeys } from '../constants/participants.keys'
import { participantsService } from '../services/participants.service'
import type { CompanionPayload } from '../types/companions.schemas'
import { useInvalidateParticipants } from './useInvalidateParticipants'

interface ISaveCompanionsVariables {
  id: number
  companions: CompanionPayload[]
}

/** Reemplaza la lista de acompañantes de un invitado. No toca su estado, su respuesta ni sus pases. */
export function useSaveCompanions() {
  const eventId = useEventId()
  const invalidate = useInvalidateParticipants()

  return useMutation({
    mutationKey: participantsKeys.saveCompanions(),
    mutationFn: ({ id, companions }: ISaveCompanionsVariables) =>
      participantsService.saveCompanions(eventId, id, companions),
    onSuccess: ({ nombre_visible: name }) => {
      toast.success(`Acompañantes de "${name}" guardados`)
    },
    // El formulario muestra el error: en su campo, en un aviso o en un toast
    meta: { skipErrorToast: true },
    // También si falla: un 409 significa que la lista estaba desactualizada
    onSettled: () => invalidate(),
  })
}
