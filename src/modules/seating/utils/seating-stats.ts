import type { Participant } from '@/modules/participants'
import { matchesReference } from '@/shared/utils/reference'

import type { SeatingTable } from '../types/seating.schemas'

/** Ya no viene: dijo que no asistirá o su invitación está cancelada. Sigue ocupando su asiento. */
export function willNotAttend(participant: Participant): boolean {
  return participant.estado === 'rechazado' || participant.estado === 'cancelado'
}

const byName = (a: Participant, b: Participant) =>
  a.nombre_visible.localeCompare(b.nombre_visible, 'es', { sensitivity: 'base' })

/** Invitados de cada mesa (`{ idMesa: invitados }`), por nombre. Cada invitado está en una sola. */
export function groupByTable(participants: Participant[]): Map<number, Participant[]> {
  const groups = new Map<number, Participant[]>()
  for (const p of participants) {
    if (!p.mesa) continue
    const group = groups.get(p.mesa.id)
    if (group) group.push(p)
    else groups.set(p.mesa.id, [p])
  }
  for (const group of groups.values()) group.sort(byName)
  return groups
}

/** Invitados sin mesa que todavía pueden asistir (sin los que dijeron que no ni los cancelados). */
export function unseatedParticipants(participants: Participant[]): Participant[] {
  return participants.filter((p) => !p.mesa && !willNotAttend(p)).sort(byName)
}

export interface ISeatingSummary {
  tables: number
  /** Asientos de todas las mesas. */
  seats: number
  /** Invitados sentados (cada uno un asiento; los pases extra no cuentan). */
  seated: number
  free: number
  /** Sentados que confirmaron que asistirán. */
  seatedConfirmed: number
  /** Sin mesa y que todavía pueden asistir. */
  unseated: number
  /** De esos, los que ya confirmaron. */
  unseatedConfirmed: number
  /** Sentados que ya no vienen: sus asientos se pueden liberar. */
  notAttendingSeated: Participant[]
}

export function summarizeSeating(
  tables: SeatingTable[],
  participants: Participant[],
): ISeatingSummary {
  const unseated = unseatedParticipants(participants)
  return {
    tables: tables.length,
    seats: tables.reduce((total, t) => total + t.capacidad, 0),
    seated: tables.reduce((total, t) => total + t.ocupados, 0),
    free: tables.reduce((total, t) => total + t.disponibles, 0),
    seatedConfirmed: tables.reduce((total, t) => total + t.confirmados, 0),
    unseated: unseated.length,
    unseatedConfirmed: unseated.filter((p) => p.estado === 'confirmado').length,
    notAttendingSeated: participants.filter((p) => p.mesa && willNotAttend(p)),
  }
}

/** Siguiente número de mesa: uno más que el mayor. */
export function nextTableNumber(tables: SeatingTable[]): number {
  return tables.reduce((max, t) => Math.max(max, t.numero), 0) + 1
}

interface ICandidateOptions {
  search: string
  /** También los que ya están en otra mesa (se moverían). */
  includeSeated: boolean
  /** Para buscar también por la referencia completa. */
  eventReference?: string
}

/**
 * A quién se puede sentar en la mesa: quienes pueden asistir y no están ya en ella. Primero los
 * confirmados; dentro de cada grupo, por nombre.
 */
export function assignCandidates(
  participants: Participant[],
  tableId: number,
  { search, includeSeated, eventReference = '' }: ICandidateOptions,
): Participant[] {
  const q = search.trim().toLowerCase()
  return participants
    .filter((p) => {
      if (willNotAttend(p) || p.mesa?.id === tableId) return false
      if (p.mesa && !includeSeated) return false
      return (
        !q ||
        p.nombre_visible.toLowerCase().includes(q) ||
        matchesReference(p.referencia, search, eventReference)
      )
    })
    .sort(
      (a, b) =>
        Number(b.estado === 'confirmado') - Number(a.estado === 'confirmado') || byName(a, b),
    )
}

/** "Mesa 5" o "Mesa 5 · Familia". */
export function tableLabel(table: Pick<SeatingTable, 'numero' | 'nombre'>): string {
  return table.nombre ? `Mesa ${table.numero} · ${table.nombre}` : `Mesa ${table.numero}`
}
