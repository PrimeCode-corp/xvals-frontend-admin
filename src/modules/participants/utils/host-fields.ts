import type { ParticipantFieldsConfig } from '@/modules/settings'

/**
 * Lo que el anfitrión debe llenar al registrar, importar o editar. En el registro externo no se le
 * exige ningún campo (solo correo o celular, que validan los schemas): lo
 * obligatorio que falte lo completa el invitado. En el registro interno, coincide con lo obligatorio.
 */
export function toHostFields(
  fields: ParticipantFieldsConfig,
  guestFormMode: boolean,
): ParticipantFieldsConfig {
  if (!guestFormMode) return fields
  const optional = (config: ParticipantFieldsConfig[keyof ParticipantFieldsConfig]) => ({
    ...config,
    required: false,
  })
  return {
    nombres: optional(fields.nombres),
    ap_paterno: optional(fields.ap_paterno),
    ap_materno: optional(fields.ap_materno),
    dni: optional(fields.dni),
    correo: optional(fields.correo),
    telefono: optional(fields.telefono),
  }
}
