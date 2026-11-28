/** Edad en años a partir de una fecha `YYYY-MM-DD`. `null` si la fecha no es válida o está fuera de rango. */
export function calculateAge(birthDate: string, today: Date = new Date()): number | null {
  if (!birthDate) return null
  const birth = new Date(`${birthDate}T00:00:00`)
  if (Number.isNaN(birth.getTime())) return null
  let age = today.getFullYear() - birth.getFullYear()
  const monthDiff = today.getMonth() - birth.getMonth()
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) age--
  return age >= 0 && age <= 120 ? age : null
}

/** Fecha de hoy en formato `YYYY-MM-DD` (límite de los campos de fecha de nacimiento). */
export function todayIso(): string {
  return new Date().toISOString().slice(0, 10)
}
