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
  notSent: number
}

/** Último intento por invitado en un canal: enviados, fallidos y sin enviar. */
export function summarizeChannel(
  participants: Participant[],
  getDelivery: (p: Participant) => LastDelivery | null | undefined,
): IChannelSummary {
  const summary = { sent: 0, failed: 0, notSent: 0 }
  for (const p of participants) {
    const status = getDelivery(p)?.estado
    if (!status) summary.notSent++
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
