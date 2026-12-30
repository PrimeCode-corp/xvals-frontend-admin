import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import { useEventId } from '@/modules/events'
import { useInvalidateParticipants } from '@/modules/participants'

import { DELIVERY_CHANNELS } from '../constants/deliveries.constants'
import { deliveriesKeys } from '../constants/deliveries.keys'
import { deliveriesService } from '../services/deliveries.service'
import type { MassSendFormValues } from '../types/deliveries.schemas'

/** Envío masivo por WhatsApp o correo. El resultado queda en `data` para mostrar el resumen. */
export function useMassSend() {
  const queryClient = useQueryClient()
  const eventId = useEventId()
  const invalidateParticipants = useInvalidateParticipants()

  return useMutation({
    mutationKey: deliveriesKeys.massSend(),
    mutationFn: (values: MassSendFormValues) => deliveriesService.massSend(eventId, values),
    onSuccess: (result, { channel }) => {
      const message = `${DELIVERY_CHANNELS[channel].label}: ${result.enviados_exitosos} enviados, ${result.fallidos} fallidos`
      if (result.fallidos === 0) toast.success(message)
      else toast.warning(message)
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: deliveriesKeys.all }),
        invalidateParticipants(),
      ]),
  })
}
