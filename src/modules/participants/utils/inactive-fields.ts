import {
  type ParticipantFieldsConfig,
  TOGGLEABLE_FIELDS,
  type ToggleableField,
} from '@/modules/settings'

type WithToggleable = Partial<Record<ToggleableField, unknown>>

/**
 * Quita del envío los datos desactivados en Ajustes (apellido materno, DNI): un campo inactivo no
 * aparece, no se valida y tampoco se manda al backend.
 */
export function omitInactiveFields<T extends WithToggleable>(
  values: T,
  fields: ParticipantFieldsConfig,
): Omit<T, ToggleableField> & Partial<Pick<T, ToggleableField & keyof T>> {
  const payload = { ...values }
  for (const field of TOGGLEABLE_FIELDS) {
    if (!fields[field].active) delete payload[field]
  }
  return payload
}
