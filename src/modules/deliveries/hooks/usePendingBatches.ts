import { useQuery } from '@tanstack/react-query'

import { useEventId } from '@/modules/events'

import { deliveriesKeys } from '../constants/deliveries.keys'
import { deliveriesService } from '../services/deliveries.service'

/** Envíos por tandas que quedaron a medias. Se consulta al entrar, no mientras se continúa uno. */
export function usePendingBatches() {
  const eventId = useEventId()

  return useQuery({
    queryKey: deliveriesKeys.pendingBatches(eventId),
    queryFn: () => deliveriesService.pendingBatches(eventId),
    staleTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })
}
