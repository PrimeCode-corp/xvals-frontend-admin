import { useQuery } from '@tanstack/react-query'

import { useEventId } from '@/modules/events'

import { deliveriesKeys } from '../constants/deliveries.keys'
import { deliveriesService } from '../services/deliveries.service'

/**
 * Historial de envíos (`GET /envios/`).
 * `staleTime: 0`: los envíos individuales se lanzan desde otros módulos, así que se refresca al entrar.
 */
export function useDeliveries() {
  const eventId = useEventId()

  return useQuery({
    queryKey: deliveriesKeys.list(eventId),
    queryFn: () => deliveriesService.list(eventId),
    staleTime: 0,
  })
}
