import type {
  AppSettings,
  ConfigurableField,
  FieldsSettingsFormValues,
  ParticipantFieldsConfig,
} from '../types/settings.schemas'

/** Valores por defecto del backend: todo activo y obligatorio, salvo el apellido materno. */
export const DEFAULT_PARTICIPANT_FIELDS: ParticipantFieldsConfig = {
  dni: { active: true, required: true },
  ap_materno: { active: true, required: false },
  correo: { active: true, required: true },
  telefono: { active: true, required: true },
}

export const CONFIGURABLE_FIELDS: readonly ConfigurableField[] = [
  'dni',
  'ap_materno',
  'correo',
  'telefono',
]

/** Activo/obligatorio efectivo de cada campo (inactivo ⇒ no obligatorio). */
export function toParticipantFields(settings: AppSettings): ParticipantFieldsConfig {
  const field = (name: ConfigurableField) => {
    const active = settings[`${name}_activo`]
    return { active, required: active && settings[`${name}_obligatorio`] }
  }
  return {
    dni: field('dni'),
    ap_materno: field('ap_materno'),
    correo: field('correo'),
    telefono: field('telefono'),
  }
}

/** Valores del formulario de Ajustes a partir de la configuración guardada. */
export function toFieldsSettingsFormValues(settings: AppSettings): FieldsSettingsFormValues {
  return {
    dni_activo: settings.dni_activo,
    dni_obligatorio: settings.dni_obligatorio,
    ap_materno_activo: settings.ap_materno_activo,
    ap_materno_obligatorio: settings.ap_materno_obligatorio,
    correo_activo: settings.correo_activo,
    correo_obligatorio: settings.correo_obligatorio,
    telefono_activo: settings.telefono_activo,
    telefono_obligatorio: settings.telefono_obligatorio,
  }
}
