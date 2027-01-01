import { UserRoundX } from 'lucide-react'

import { ToneBadge } from '@/shared/components/tone-badge'

interface IAnonymizedBadgeProps {
  participant: { anonimizado: boolean }
}

/** Sus datos personales se retiraron: no es que falten. */
export function AnonymizedBadge({ participant: p }: IAnonymizedBadgeProps) {
  if (!p.anonimizado) return null
  return (
    <ToneBadge
      size="sm"
      icon={UserRoundX}
      title="Sus datos personales se retiraron 30 días después de la fiesta"
    >
      Datos retirados
    </ToneBadge>
  )
}
