import { formatDateTime } from '@/shared/utils/format-date'

import type { Participant } from '../types/participants.schemas'

/** "Marcada como enviada a mano por Ana Pérez el … (2 veces)". Es una declaración, no una entrega. */
export function describeManualInvitation({
  registrada_en,
  registrada_por,
  total,
}: NonNullable<Participant['invitacion_manual']>): string {
  const author = registrada_por ? ` por ${registrada_por}` : ''
  const times = total > 1 ? ` (${total} veces)` : ''
  return `Marcada como enviada a mano${author} el ${formatDateTime(registrada_en)}${times}`
}
