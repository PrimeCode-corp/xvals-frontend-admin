import { matchesReference } from '@/shared/utils/reference'

import type { DeliveryChannelFilter, DeliveryResultFilter } from '../stores/deliveries.store'
import type { Delivery } from '../types/deliveries.schemas'

export function countByChannel(deliveries: Delivery[]): Record<DeliveryChannelFilter, number> {
  const counts = { todos: deliveries.length, whatsapp: 0, correo: 0 }
  for (const d of deliveries) counts[d.canal]++
  return counts
}

/** Filtra por canal y resultado, y busca por destinatario, destino o referencia (sola o completa). */
export function filterDeliveries(
  deliveries: Delivery[],
  channel: DeliveryChannelFilter,
  result: DeliveryResultFilter,
  search: string,
  eventReference = '',
): Delivery[] {
  const q = search.trim().toLowerCase()
  return deliveries.filter((d) => {
    if (channel !== 'todos' && d.canal !== channel) return false
    if (result === 'fallido' && d.estado !== 'fallido') return false
    if (result === 'exitoso' && (d.estado === 'fallido' || d.dudoso)) return false
    if (!q) return true
    return (
      (d.invitado_nombre ?? '').toLowerCase().includes(q) ||
      (d.destino ?? '').toLowerCase().includes(q) ||
      matchesReference(d.invitado_referencia, search, eventReference)
    )
  })
}
