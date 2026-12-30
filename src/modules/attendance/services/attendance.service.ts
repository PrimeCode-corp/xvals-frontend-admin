import { type EventId, eventParams } from '@/modules/events'
import { apiClient } from '@/shared/api-client'

import {
  type Attendance,
  type AttendanceGuest,
  attendanceGuestSchema,
  attendanceSchema,
  type ISetEntryRequest,
} from '../types/attendance.schemas'

/** Asistencia en la puerta del evento. */
export const attendanceService = {
  /** Todos los invitados, por nombre, con su ingreso, y el resumen de cuántos entraron. */
  async list(eventId: EventId): Promise<Attendance> {
    const { data } = await apiClient.get<unknown>('/asistencia/', {
      params: eventParams(eventId),
    })
    return attendanceSchema.parse(data)
  },

  /**
   * Registra el ingreso del invitado con `extras` de sus pases extra, corrige esa cantidad (se
   * vuelve a enviar) o lo deshace. 409 `no_confirmado` / `cancelado` si no puede ingresar.
   */
  async setEntry(
    eventId: EventId,
    { id, entered, extras }: ISetEntryRequest,
  ): Promise<AttendanceGuest> {
    const { data } = await apiClient.post<unknown>(
      `/invitados/${id}/ingreso/`,
      {
        ingreso: entered,
        ...(extras === undefined ? {} : { extras }),
      },
      { params: eventParams(eventId) },
    )
    return attendanceGuestSchema.parse(data)
  },
}
