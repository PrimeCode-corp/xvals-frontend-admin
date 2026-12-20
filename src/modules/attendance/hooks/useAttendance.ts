import { useQuery } from '@tanstack/react-query'

import { ATTENDANCE_REFRESH_MS, attendanceKeys } from '../constants/attendance.keys'
import { attendanceService } from '../services/attendance.service'

/**
 * Asistencia (`GET /asistencia/`). Se vuelve a pedir cada pocos segundos mientras la página está a
 * la vista: lo que registra otra puerta aparece solo.
 */
export function useAttendance() {
  return useQuery({
    queryKey: attendanceKeys.list(),
    queryFn: attendanceService.list,
    staleTime: 0,
    refetchInterval: ATTENDANCE_REFRESH_MS,
  })
}
