import { useQuery } from '@tanstack/react-query'

import { seatingKeys } from '../constants/seating.keys'
import { seatingService } from '../services/seating.service'

/** Mesas del evento con su ocupación (`GET /mesas/`). */
export function useTables() {
  return useQuery({
    queryKey: seatingKeys.tables(),
    queryFn: seatingService.listTables,
  })
}
