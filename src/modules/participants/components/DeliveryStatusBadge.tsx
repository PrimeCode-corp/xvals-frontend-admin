import { Minus } from 'lucide-react'

import { ToneBadge } from '@/shared/components/tone-badge'

import { DELIVERY_STATUS } from '../constants/participants.status'
import type { DeliveryStatus } from '../types/participants.schemas'

interface IDeliveryStatusBadgeProps {
  status: DeliveryStatus | null | undefined
  size?: 'default' | 'sm'
  title?: string
}

/** Estado de un envío. Sin estado = todavía no se envió. */
export function DeliveryStatusBadge({ status, size, title }: IDeliveryStatusBadgeProps) {
  if (!status) {
    return (
      <ToneBadge icon={Minus} size={size} title={title}>
        Sin enviar
      </ToneBadge>
    )
  }
  const config = DELIVERY_STATUS[status]
  return (
    <ToneBadge tone={config.tone} icon={config.icon} size={size} title={title}>
      {config.label}
    </ToneBadge>
  )
}
