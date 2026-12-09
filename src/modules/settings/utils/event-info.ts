const MONTH_FORMAT = new Intl.DateTimeFormat('es-PE', { month: 'long' })

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/

/**
 * Cómo se nombra a la quinceañera ("XV de Amanda", "señorita Amanda"): la primera palabra del
 * nombre completo que manda el backend (`nombre_quinceanera`). Vacío si no hay nombre. Para usar el
 * nombre completo, devuelve `fullName.trim()`.
 *
 * Limitación conocida: un nombre compuesto ("María José") queda solo en "María".
 */
export function quinceaneraFirstName(fullName: string | null | undefined): string {
  return (fullName ?? '').trim().split(/\s+/)[0] ?? ''
}

/** Título corto del evento: "XV de Amanda", o "XV años" si aún no se conoce el nombre. */
export function eventTitle(firstName: string | null | undefined): string {
  return firstName ? `XV de ${firstName}` : 'XV años'
}

/**
 * Fecha del evento (`YYYY-MM-DD`) como "21 de diciembre, 2026". `null` si falta o no es válida.
 *
 * Se arma con sus componentes en hora local: `new Date('2026-12-21')` la tomaría como medianoche
 * UTC y en Perú (UTC-5) saldría un día antes.
 */
export function formatEventDate(isoDate: string | null | undefined): string | null {
  const match = ISO_DATE.exec(isoDate ?? '')
  if (!match) return null

  const year = Number(match[1])
  const month = Number(match[2]) - 1
  const day = Number(match[3])
  const date = new Date(year, month, day)
  // Descarta fechas imposibles ("2026-02-30" pasaría a marzo)
  if (date.getMonth() !== month || date.getDate() !== day) return null

  // El mes suelto puede salir con mayúscula ("Diciembre") según la versión de ICU
  const monthName = MONTH_FORMAT.format(date).toLocaleLowerCase('es-PE')
  return `${day} de ${monthName}, ${year}`
}
