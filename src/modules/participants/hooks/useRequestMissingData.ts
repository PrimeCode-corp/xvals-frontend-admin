import { useEventId } from '@/modules/events'

import { participantsService } from '../services/participants.service'
import { requestMissingDataResultSchema } from '../types/participants.schemas'
import { useInvalidateParticipants } from './useInvalidateParticipants'
import { useSendBatch } from './useSendBatch'

interface IRequestMissingDataOptions {
  /** También a quienes ya se les pidieron esos mismos datos. */
  resend?: boolean
}

/** Pide por correo a los invitados sus datos faltantes, por tandas. Sin `ids`, a todos los incompletos. */
export function useRequestMissingData() {
  const eventId = useEventId()
  const batch = useSendBatch({
    schema: requestMissingDataResultSchema,
    onSettled: useInvalidateParticipants(),
  })

  const request = (
    ids: number[] | undefined,
    { resend = false }: IRequestMissingDataOptions = {},
  ) =>
    batch.start((key) =>
      participantsService.requestMissingData(eventId, {
        ...(ids && { invitado_ids: ids }),
        omitir_enviados: !resend,
        clave: key,
      }),
    )

  return { batch, request }
}
