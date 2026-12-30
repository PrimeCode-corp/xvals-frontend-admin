import { Minus } from 'lucide-react'

import { ToneBadge } from '@/shared/components/tone-badge'

import { DELIVERY_STATUS, UNCERTAIN_DELIVERY } from '../constants/participants.status'
import type { DeliveryStatus } from '../types/participants.schemas'

interface IDeliveryStatusBadgeProps {
  status: DeliveryStatus | null | undefined
  /** No se sabe si llegó (`dudoso`). */
  uncertain?: boolean | null
  size?: 'default' | 'sm'
  title?: string
  /** Solo el ícono; el estado queda en el `title` y para lectores de pantalla. */
  iconOnly?: boolean
  /** Detalle extra para el `title` (p. ej. el error del proveedor). */
  detail?: string | null
}

/** Estado de un envío. Sin estado = todavía no se envió. */
export function DeliveryStatusBadge({
  status,
  uncertain,
  size,
  title,
  iconOnly,
  detail,
}: IDeliveryStatusBadgeProps) {
  const config = uncertain ? UNCERTAIN_DELIVERY : status ? DELIVERY_STATUS[status] : null
  const label = config?.label ?? 'Sin enviar'
  const tooltip =
    title ?? (iconOnly ? [label, detail].filter(Boolean).join(' · ') : detail || undefined)

  return (
    <ToneBadge
      tone={config?.tone}
      icon={config?.icon ?? Minus}
      size={size}
      iconOnly={iconOnly}
      title={tooltip}
    >
      {label}
    </ToneBadge>
  )
}
