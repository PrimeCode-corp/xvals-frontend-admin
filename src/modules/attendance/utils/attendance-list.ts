import { countLabel } from '@/shared/utils/count-label'
import { matchesReference } from '@/shared/utils/reference'

import type { AttendanceGuest } from '../types/attendance.schemas'

export type AttendanceFilter = 'todos' | 'por_llegar' | 'ingresaron'

export function hasEntered(guest: AttendanceGuest): boolean {
  return guest.ingreso_en !== null
}

/** Confirmado que aún no llega. */
export function isAwaited(guest: AttendanceGuest): boolean {
  return guest.puede_ingresar && !hasEntered(guest)
}

/** Sin tildes ni mayúsculas: "Díaz" se encuentra escribiendo "diaz". */
function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

function matchesSearch(guest: AttendanceGuest, query: string): boolean {
  if (!query) return true
  // Cada palabra debe estar en el nombre: "ana ruiz" encuentra a "Ana María Ruiz"
  const name = normalize(guest.nombre_visible)
  if (query.split(/\s+/).every((word) => name.includes(word))) return true
  const digits = query.replace(/\D/g, '')
  return digits.length >= 3 && (guest.telefono ?? '').replace(/\D/g, '').includes(digits)
}

const FILTERS: Record<AttendanceFilter, (guest: AttendanceGuest) => boolean> = {
  todos: () => true,
  por_llegar: isAwaited,
  ingresaron: hasEntered,
}

/**
 * Invitados del filtro que coinciden con la búsqueda (por nombre, celular o referencia, sola o con la
 * del quinceaños), en el orden recibido.
 */
export function filterAttendance(
  guests: AttendanceGuest[],
  filter: AttendanceFilter,
  search: string,
  eventReference = '',
): AttendanceGuest[] {
  const query = normalize(search)
  return guests.filter(
    (guest) =>
      FILTERS[filter](guest) &&
      (matchesSearch(guest, query) || matchesReference(guest.referencia, search, eventReference)),
  )
}

/** Cuántos invitados hay en cada filtro. */
export function attendanceCounts(guests: AttendanceGuest[]): Record<AttendanceFilter, number> {
  return {
    todos: guests.length,
    por_llegar: guests.filter(isAwaited).length,
    ingresaron: guests.filter(hasEntered).length,
  }
}

/** "Mesa 7" o "Mesa 7 · Familia"; "Sin mesa" si no tiene. */
export function tableText(guest: Pick<AttendanceGuest, 'mesa'>): string {
  if (!guest.mesa) return 'Sin mesa'
  return guest.mesa.nombre
    ? `Mesa ${guest.mesa.numero} · ${guest.mesa.nombre}`
    : `Mesa ${guest.mesa.numero}`
}

/** "Ingresa solo" o "Ingresa con 2 acompañantes": quiénes entran con el invitado. */
export function companionsText(extras: number): string {
  return extras === 0 ? 'solo' : `con ${countLabel(extras, 'acompañante', 'acompañantes')}`
}
