import { useQuery } from '@tanstack/react-query'

import { deliveriesKeys } from '../constants/deliveries.keys'
import { deliveriesService } from '../services/deliveries.service'

/**
 * Historial de envíos (`GET /envios/`).
 * `staleTime: 0`: los envíos individuales se lanzan desde otros módulos, así que se refresca al entrar.
 */
export function useDeliveries() {
  return useQuery({
    queryKey: deliveriesKeys.lists(),
    queryFn: deliveriesService.list,
    staleTime: 0,
  })
}
