import { ToneBadge } from '@/shared/components/tone-badge'

import { PARTICIPANT_STATUS } from '../constants/participants.status'
import type { ParticipantStatus } from '../types/participants.schemas'

interface IParticipantStatusBadgeProps {
  status: ParticipantStatus
  size?: 'default' | 'sm'
}

/** Estado de confirmación de un invitado. */
export function ParticipantStatusBadge({ status, size }: IParticipantStatusBadgeProps) {
  const config = PARTICIPANT_STATUS[status]
  return (
    <ToneBadge tone={config.tone} icon={config.icon} size={size}>
      {config.label}
    </ToneBadge>
  )
}
