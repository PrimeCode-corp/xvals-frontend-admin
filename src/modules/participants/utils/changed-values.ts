import type { EditParticipantFormValues } from '../types/participants.schemas'

/** El estado y los pases se validan entre sí: si cambia uno, van los tres. */
const STATUS_FIELDS = ['estado', 'pases_asignados', 'pases_confirmados'] as const

/**
 * Solo lo que cambió respecto a lo guardado. Así se puede editar a un invitado antiguo sin correo o
 * sin celular: el backend exige los dos en cuanto llega alguno.
 */
export function changedValues(
  saved: EditParticipantFormValues,
  values: EditParticipantFormValues,
): Partial<EditParticipantFormValues> {
  const fields = Object.keys(values) as (keyof EditParticipantFormValues)[]
  const changed = new Set(fields.filter((field) => values[field] !== saved[field]))
  if (STATUS_FIELDS.some((field) => changed.has(field))) {
    for (const field of STATUS_FIELDS) changed.add(field)
  }
  return Object.fromEntries(fields.filter((f) => changed.has(f)).map((f) => [f, values[f]]))
}
