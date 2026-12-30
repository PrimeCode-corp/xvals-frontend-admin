import { useQuery } from '@tanstack/react-query'

import { useEventId } from '@/modules/events'

import { ATTENDANCE_REFRESH_MS, attendanceKeys } from '../constants/attendance.keys'
import { attendanceService } from '../services/attendance.service'

/**
 * Asistencia (`GET /asistencia/`). Se vuelve a pedir cada pocos segundos mientras la página está a
 * la vista: lo que registra otra puerta aparece solo.
 */
export function useAttendance() {
  const eventId = useEventId()

  return useQuery({
    queryKey: attendanceKeys.list(eventId),
    queryFn: () => attendanceService.list(eventId),
    staleTime: 0,
    refetchInterval: ATTENDANCE_REFRESH_MS,
  })
}
