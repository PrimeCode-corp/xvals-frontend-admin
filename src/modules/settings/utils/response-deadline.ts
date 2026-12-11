/** Fecha y hora escritas en un ISO ("2026-12-20T18:00…"): los primeros 16 caracteres. */
const LOCAL_DATE_TIME = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/

/** Lo que espera el PATCH y el `<input type="datetime-local">`: "2026-12-20T18:00", sin desfase. */
export const DEADLINE_INPUT_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/

export interface ILocalDateTime {
  year: number
  /** 1-12 */
  month: number
  day: number
  hour: number
  minute: number
}

/** Componentes de la fecha y hora tal como vienen escritas (hora del evento), sin convertir de zona. */
export function parseLocalDateTime(iso: string | null | undefined): ILocalDateTime | null {
  const match = LOCAL_DATE_TIME.exec(iso ?? '')
  if (!match) return null
  const [year, month, day, hour, minute] = match.slice(1).map(Number)
  return { year, month, day, hour, minute }
}

/** Valor del campo a partir del ISO del backend: la hora del evento, no la del navegador. */
export function toDeadlineInputValue(iso: string | null | undefined): string {
  return parseLocalDateTime(iso) ? (iso ?? '').slice(0, 16) : ''
}

/** El plazo guardado ya pasó. Se comparan instantes: el ISO del backend trae su desfase. */
export function isDeadlinePassed(iso: string | null | undefined, now = Date.now()): boolean {
  if (!iso) return false
  const time = new Date(iso).getTime()
  return !Number.isNaN(time) && time <= now
}

/** "Ahora" escrito en la zona del evento ("2026-12-20T18:00"); sin zona válida, en la del navegador. */
function nowInTimeZone(timeZone: string | null | undefined, now: Date): string {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: timeZone ?? undefined,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(now)
    const part = (type: Intl.DateTimeFormatPartTypes) =>
      parts.find((p) => p.type === type)?.value ?? '00'
    return `${part('year')}-${part('month')}-${part('day')}T${part('hour')}:${part('minute')}`
  } catch {
    // Zona desconocida para el navegador
    return nowInTimeZone(undefined, now)
  }
}

/**
 * La fecha del campo (sin desfase, en hora del evento) ya pasó. No se convierte el valor: se
 * escribe "ahora" en la zona del evento y se comparan los textos, que tienen el mismo formato.
 */
export function isDeadlineInputPassed(
  value: string,
  timeZone: string | null | undefined,
  now = new Date(),
): boolean {
  return DEADLINE_INPUT_PATTERN.test(value) && value <= nowInTimeZone(timeZone, now)
}

/** "hora de Lima" a partir de la zona IANA ("America/Lima"); sin zona, "hora del evento". */
export function timeZoneLabel(timeZone: string | null | undefined): string {
  const city = timeZone?.split('/').pop()?.replaceAll('_', ' ')
  return city ? `hora de ${city}` : 'hora del evento'
}
