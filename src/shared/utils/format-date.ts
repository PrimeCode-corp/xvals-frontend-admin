const LOCALE = 'es-PE'

/** Fecha y hora media: "12 dic 2026, 18:30". */
export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return ''
  return new Date(iso).toLocaleString(LOCALE, { dateStyle: 'medium', timeStyle: 'short' })
}

/** Fecha y hora corta: "12/12/26, 18:30". */
export function formatShortDateTime(iso: string | null | undefined): string {
  if (!iso) return ''
  return new Date(iso).toLocaleString(LOCALE, { dateStyle: 'short', timeStyle: 'short' })
}

/** Solo la hora: "18:30". */
export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' })
}

/** Tiempo relativo: "hace 5 min", "hace 2 h" o la fecha corta si pasó más de un día. */
export function formatRelative(iso: string | null | undefined, now: number = Date.now()): string {
  if (!iso) return ''
  const diff = (now - new Date(iso).getTime()) / 1000
  if (diff < 60) return 'hace un momento'
  if (diff < 3600) return `hace ${Math.floor(diff / 60)} min`
  if (diff < 86400) return `hace ${Math.floor(diff / 3600)} h`
  return new Date(iso).toLocaleDateString(LOCALE, { day: 'numeric', month: 'short' })
}
