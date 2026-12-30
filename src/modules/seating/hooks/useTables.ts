import { useQuery } from '@tanstack/react-query'

import { useEventId } from '@/modules/events'

import { seatingKeys } from '../constants/seating.keys'
import { seatingService } from '../services/seating.service'

/** Mesas del evento con su ocupación (`GET /mesas/`). */
export function useTables() {
  const eventId = useEventId()

  return useQuery({
    queryKey: seatingKeys.tables(eventId),
    queryFn: () => seatingService.listTables(eventId),
  })
}
