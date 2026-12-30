import type { LastDelivery, Participant } from '@/modules/participants'

export function percent(part: number, total: number): number {
  return total ? Math.round((part / total) * 100) : 0
}

/** Pases extra de un grupo de invitados: cada uno lleva un pase de titular, el resto son extra. */
export function extraPasses(passes: number, guests: number): number {
  return passes - guests
}

export interface IChannelSummary {
  sent: number
  failed: number
  /** No se sabe si llegaron. */
  uncertain: number
  notSent: number
}

/** Último intento por invitado en un canal: enviados, fallidos, sin confirmar y sin enviar. */
export function summarizeChannel(
  participants: Participant[],
  getDelivery: (p: Participant) => LastDelivery | null | undefined,
): IChannelSummary {
  const summary = { sent: 0, failed: 0, uncertain: 0, notSent: 0 }
  for (const p of participants) {
    const delivery = getDelivery(p)
    const status = delivery?.estado
    if (!status) summary.notSent++
    else if (delivery.dudoso) summary.uncertain++
    else if (status === 'fallido') summary.failed++
    else summary.sent++
  }
  return summary
}

/** Últimas respuestas recibidas, de la más reciente a la más antigua. */
export function latestResponses(participants: Participant[], limit = 6): Participant[] {
  return participants
    .filter((p) => p.respondido_en)
    .sort(
      (a, b) => new Date(b.respondido_en ?? 0).getTime() - new Date(a.respondido_en ?? 0).getTime(),
    )
    .slice(0, limit)
}
