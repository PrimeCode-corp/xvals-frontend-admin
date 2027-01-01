import { matchesReference } from '@/shared/utils/reference'

import type { LastDelivery, Participant, ParticipantStatus } from '../types/participants.schemas'

export type ParticipantFilter = 'todos' | ParticipantStatus

/** Pases confirmados efectivos: solo cuentan si el invitado está confirmado. */
export function confirmedPasses(participant: Participant): number {
  return participant.estado === 'confirmado' ? (participant.pases_confirmados ?? 0) : 0
}

/** Los que siguen invitados: sin los cancelados. */
export function activeParticipants(participants: Participant[]): Participant[] {
  return participants.filter((p) => p.estado !== 'cancelado')
}

/** Pases extra confirmados: los confirmados sin contar el del titular. */
export function confirmedExtraPasses(participant: Participant): number {
  return Math.max(0, confirmedPasses(participant) - 1)
}

/** El último envío salió. Uno dudoso no cuenta: no se sabe si llegó. */
export const wasSent = (delivery: LastDelivery | null | undefined): boolean =>
  !!delivery?.estado && delivery.estado !== 'fallido' && !delivery.dudoso

/** Los cancelados solo cuentan en `counts` y `passCounts` (la tabla sí los lista). */
export interface IParticipantsSummary {
  total: number
  /** Invitados por estado. */
  counts: Record<ParticipantFilter, number>
  /** Pases asignados (titular + extra) por estado: los filtros de la tabla y el Resumen. */
  passCounts: Record<ParticipantFilter, number>
  totalPasses: number
  confirmedPasses: number
  sentWhatsApp: number
  sentEmail: number
}

export function summarizeParticipants(participants: Participant[]): IParticipantsSummary {
  const counts: Record<ParticipantFilter, number> = {
    todos: participants.length,
    confirmado: 0,
    pendiente: 0,
    rechazado: 0,
    cancelado: 0,
  }
  const passCounts: Record<ParticipantFilter, number> = {
    todos: 0,
    confirmado: 0,
    pendiente: 0,
    rechazado: 0,
    cancelado: 0,
  }
  const active = activeParticipants(participants)
  let totalPasses = 0
  let confirmed = 0
  let sentWhatsApp = 0
  let sentEmail = 0

  for (const p of participants) {
    counts[p.estado]++
    passCounts[p.estado] += p.pases_totales
    passCounts.todos += p.pases_totales
  }
  for (const p of active) {
    totalPasses += p.pases_totales
    confirmed += confirmedPasses(p)
    if (wasSent(p.ultimo_envio)) sentWhatsApp++
    if (wasSent(p.ultimo_envio_correo)) sentEmail++
  }

  return {
    total: active.length,
    counts,
    passCounts,
    totalPasses,
    confirmedPasses: confirmed,
    sentWhatsApp,
    sentEmail,
  }
}

/** Tiene algún campo obligatorio vacío (`datos_faltantes`). */
export function hasMissingData(participant: Participant): boolean {
  return participant.datos_faltantes.length > 0
}

/**
 * Filtra por estado (y, opcionalmente, solo los incompletos) y busca por nombre, teléfono,
 * correo, DNI o referencia (sola o con la del quinceaños). Los campos inactivos llegan en `null`, así que no se buscan.
 */
export function filterParticipants(
  participants: Participant[],
  filter: ParticipantFilter,
  search: string,
  onlyIncomplete = false,
  eventReference = '',
): Participant[] {
  const q = search.trim().toLowerCase()
  return participants.filter((p) => {
    if (filter !== 'todos' && p.estado !== filter) return false
    if (onlyIncomplete && !hasMissingData(p)) return false
    if (!q) return true
    return (
      p.nombre_completo.toLowerCase().includes(q) ||
      (p.telefono ?? '').includes(q) ||
      (p.correo ?? '').toLowerCase().includes(q) ||
      (p.dni ?? '').includes(q) ||
      matchesReference(p.referencia, search, eventReference)
    )
  })
}
