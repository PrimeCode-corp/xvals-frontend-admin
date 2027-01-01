import { formatDateTime } from '@/shared/utils/format-date'
import { matchesReference } from '@/shared/utils/reference'

import type {
  CancellationNotice,
  DeletedParticipant,
  RestoreResult,
} from '../types/deleted-participants.schemas'

/** Recibió (o pudo recibir) el correo de cancelación: cree que ya no está invitado. */
export const wasToldCancelled = (notice: CancellationNotice): boolean =>
  notice === 'enviado' || notice === 'dudoso'

/** "Eliminado el 12 dic 2026, 18:30 por Ana Pérez", sin inventar quién si no se sabe. */
export function describeDeletion({
  eliminado_en: date,
  eliminado_por: person,
  eliminado_por_tipo: kind,
}: DeletedParticipant): string {
  const when = date ? `Eliminado el ${formatDateTime(date)}` : 'Eliminado'
  if (kind === 'aplicacion') return `${when} por una aplicación conectada`
  if (kind === 'usuario' && person) return `${when} por ${person.name}`
  return `${when} · No consta quién lo eliminó`
}

/** Busca por nombre, celular, correo, documento o referencia. */
export function searchDeleted(
  list: DeletedParticipant[],
  search: string,
  eventReference = '',
): DeletedParticipant[] {
  const q = search.trim().toLowerCase()
  if (!q) return list
  return list.filter(
    (p) =>
      [p.nombre_completo, p.telefono, p.correo, p.documento].some((value) =>
        value?.toLowerCase().includes(q),
      ) || matchesReference(p.referencia, search, eventReference),
  )
}

/** Suma la respuesta de confirmar duplicados (`ids`) a lo que ya se había restaurado. */
export function mergeRestoreResults(
  previous: RestoreResult | null,
  ids: number[],
  next: RestoreResult,
): RestoreResult {
  if (!previous) return next
  const sent = new Set(ids)
  return {
    restaurados: [...previous.restaurados, ...next.restaurados],
    no_restaurados: [
      ...previous.no_restaurados.filter(({ id }) => !sent.has(id)),
      ...next.no_restaurados,
    ],
  }
}
