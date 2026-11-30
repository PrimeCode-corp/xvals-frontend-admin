import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'

import { participantsKeys } from '../constants/participants.keys'
import { participantsService } from '../services/participants.service'
import { useInvalidateParticipants } from './useInvalidateParticipants'

/** Elimina (borrado lógico) los participantes seleccionados en la tabla. */
export function useDeleteParticipants() {
  const invalidate = useInvalidateParticipants()

  return useMutation({
    mutationKey: participantsKeys.removeMany(),
    mutationFn: (ids: number[]) => participantsService.removeMany(ids),
    onSuccess: ({ eliminados }) => {
      toast.info(
        eliminados === 1 ? '1 participante eliminado' : `${eliminados} participantes eliminados`,
      )
      return invalidate()
    },
  })
}
