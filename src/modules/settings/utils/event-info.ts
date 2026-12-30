import { monthName } from '@/shared/utils/event-info'

import { parseLocalDateTime } from './response-deadline'

/**
 * Fecha y hora del evento a partir de un ISO ("2026-12-20T18:00:00-05:00") como
 * "20 de diciembre de 2026, 6:00 p. m.". Usa la fecha y la hora tal como vienen escritas (hora
 * del evento), sin pasarlas a la zona del navegador. `null` si falta o no es válida.
 */
export function formatEventDateTime(iso: string | null | undefined): string | null {
  const parts = parseLocalDateTime(iso)
  if (!parts) return null
  const { year, month, day, hour, minute } = parts
  const date = new Date(year, month - 1, day)
  if (date.getMonth() !== month - 1 || date.getDate() !== day || hour > 23 || minute > 59) {
    return null
  }

  const hour12 = hour % 12 || 12
  const period = hour < 12 ? 'a. m.' : 'p. m.'
  return `${day} de ${monthName(date)} de ${year}, ${hour12}:${String(minute).padStart(2, '0')} ${period}`
}
