import type {
  AppSettings,
  ConfigurableField,
  FieldsSettingsFormValues,
  ParticipantFieldsConfig,
  ToggleableField,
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

/** Campos con interruptor "Activo" (correo y celular siempre están activos). */
export const TOGGLEABLE_FIELDS: readonly ToggleableField[] = ['dni', 'ap_materno']

export function isToggleableField(field: ConfigurableField): field is ToggleableField {
  return (TOGGLEABLE_FIELDS as readonly string[]).includes(field)
}

/** Activo/obligatorio efectivo de cada campo (inactivo ⇒ no obligatorio). */
export function toParticipantFields(settings: AppSettings): ParticipantFieldsConfig {
  const toggleable = (name: ToggleableField) => {
    const active = settings[`${name}_activo`]
    return { active, required: active && settings[`${name}_obligatorio`] }
  }
  return {
    dni: toggleable('dni'),
    ap_materno: toggleable('ap_materno'),
    correo: { active: true, required: settings.correo_obligatorio },
    telefono: { active: true, required: settings.telefono_obligatorio },
  }
}

/** Valores del formulario de Ajustes a partir de la configuración guardada. */
export function toFieldsSettingsFormValues(settings: AppSettings): FieldsSettingsFormValues {
  return {
    dni_activo: settings.dni_activo,
    dni_obligatorio: settings.dni_obligatorio,
    ap_materno_activo: settings.ap_materno_activo,
    ap_materno_obligatorio: settings.ap_materno_obligatorio,
    correo_obligatorio: settings.correo_obligatorio,
    telefono_obligatorio: settings.telefono_obligatorio,
  }
}

/** Nombre de cada campo en minúsculas, para avisos como "Faltan datos: celular". */
export const PARTICIPANT_FIELD_NAMES: Record<ConfigurableField, string> = {
  dni: 'DNI',
  ap_materno: 'apellido materno',
  correo: 'correo',
  telefono: 'celular',
}

/** "celular", "DNI y correo", "DNI, correo y celular". Los nombres desconocidos van tal cual. */
export function formatFieldNames(fields: readonly string[]): string {
  const names = fields.map((f) => PARTICIPANT_FIELD_NAMES[f as ConfigurableField] ?? f)
  if (names.length <= 1) return names.join('')
  return `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}`
}
