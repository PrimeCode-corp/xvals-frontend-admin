import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import { useEventId } from '@/modules/events'
import { useInvalidateParticipants, useSendBatch } from '@/modules/participants'

import { deliveriesKeys } from '../constants/deliveries.keys'
import { deliveriesService } from '../services/deliveries.service'
import { type MassSendFormValues, massSendResultSchema } from '../types/deliveries.schemas'

/** Envío masivo de la invitación por correo, por tandas. */
export function useMassSend() {
  const queryClient = useQueryClient()
  const eventId = useEventId()
  const invalidateParticipants = useInvalidateParticipants()

  const batch = useSendBatch({
    schema: massSendResultSchema,
    onFinish: ({ enviados_exitosos: sent, fallidos: failed, dudosos: uncertain }) => {
      if (sent + failed + uncertain === 0) {
        toast.info('No había a quién enviar la invitación')
        return
      }
      const message = `Correo: ${sent} enviados, ${failed} fallidos`
      if (failed === 0 && uncertain === 0) toast.success(message)
      else toast.warning(uncertain > 0 ? `${message}, ${uncertain} sin confirmar` : message)
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: deliveriesKeys.all }),
        queryClient.invalidateQueries({ queryKey: deliveriesKeys.pendingBatches(eventId) }),
        invalidateParticipants(),
      ]),
  })

  return {
    batch,
    send: (values: MassSendFormValues) =>
      batch.start((key) => deliveriesService.massSend(eventId, values, key)),
    /** Otra vez, solo a esos invitados. */
    sendTo: (ids: number[]) => batch.start((key) => deliveriesService.sendTo(eventId, ids, key)),
  }
}

export type MassSend = ReturnType<typeof useMassSend>
