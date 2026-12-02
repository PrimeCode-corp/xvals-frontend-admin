import type { Participant, ParticipantStatus } from '../types/participants.schemas'

export type ParticipantFilter = 'todos' | Exclude<ParticipantStatus, 'cancelado'>

/** Pases confirmados efectivos: solo cuentan si el invitado está confirmado. */
export function confirmedPasses(participant: Participant): number {
  return participant.estado === 'confirmado' ? (participant.pases_confirmados ?? 0) : 0
}

/** Pases extra confirmados: los confirmados sin contar el del titular. */
export function confirmedExtraPasses(participant: Participant): number {
  return Math.max(0, confirmedPasses(participant) - 1)
}

export interface IParticipantsSummary {
  total: number
  counts: Record<ParticipantFilter, number>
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
  }
  let totalPasses = 0
  let confirmed = 0
  let sentWhatsApp = 0
  let sentEmail = 0

  for (const p of participants) {
    if (p.estado !== 'cancelado') counts[p.estado]++
    totalPasses += p.pases_totales
    confirmed += confirmedPasses(p)
    if (p.ultimo_envio?.estado && p.ultimo_envio.estado !== 'fallido') sentWhatsApp++
    if (p.ultimo_envio_correo?.estado && p.ultimo_envio_correo.estado !== 'fallido') sentEmail++
  }

  return {
    total: participants.length,
    counts,
    totalPasses,
    confirmedPasses: confirmed,
    sentWhatsApp,
    sentEmail,
  }
}

/** Filtra por estado y busca por nombre, teléfono, correo o DNI. */
export function filterParticipants(
  participants: Participant[],
  filter: ParticipantFilter,
  search: string,
): Participant[] {
  const q = search.trim().toLowerCase()
  return participants.filter((p) => {
    if (filter !== 'todos' && p.estado !== filter) return false
    if (!q) return true
    return (
      p.nombre_completo.toLowerCase().includes(q) ||
      (p.telefono ?? '').includes(q) ||
      (p.correo ?? '').toLowerCase().includes(q) ||
      (p.dni ?? '').includes(q)
    )
  })
}
