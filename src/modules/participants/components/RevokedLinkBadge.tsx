import { Unlink } from 'lucide-react'

import { ToneBadge } from '@/shared/components/tone-badge'

import type { ParticipantStatus } from '../types/participants.schemas'
import { isLinkRevoked } from '../utils/invitation-link'

interface IRevokedLinkBadgeProps {
  participant: { activa?: boolean | null; estado: ParticipantStatus }
}

/** Invitación anulada sin estar cancelada. A un cancelado ya se le ve en el estado. */
export function RevokedLinkBadge({ participant: p }: IRevokedLinkBadgeProps) {
  if (!isLinkRevoked(p)) return null
  return (
    <ToneBadge size="sm" icon={Unlink} title="El enlace de su invitación no abre">
      Enlace anulado
    </ToneBadge>
  )
}
