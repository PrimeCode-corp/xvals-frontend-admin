import type {
  AppSettings,
  ConfigurableField,
  FieldsSettingsFormValues,
  ParticipantFieldsConfig,
  ResponseField,
  ResponseFieldsConfig,
  ToggleableField,
} from '../types/settings.schemas'

/** Valores por defecto del backend: todo activo y obligatorio, salvo el apellido materno. */
export const DEFAULT_PARTICIPANT_FIELDS: ParticipantFieldsConfig = {
  nombres: { active: true, required: true },
  ap_paterno: { active: true, required: true },
  ap_materno: { active: true, required: false },
  dni: { active: true, required: true },
  correo: { active: true, required: true },
  telefono: { active: true, required: true },
}

export const CONFIGURABLE_FIELDS: readonly ConfigurableField[] = [
  'nombres',
  'ap_paterno',
  'ap_materno',
  'dni',
  'correo',
  'telefono',
]

/** Campos con interruptor "Activo" (nombres, apellido paterno, correo y celular siempre lo están). */
export const TOGGLEABLE_FIELDS: readonly ToggleableField[] = ['ap_materno', 'dni']

export function isToggleableField(field: ConfigurableField): field is ToggleableField {
  return (TOGGLEABLE_FIELDS as readonly string[]).includes(field)
}

/** Siempre obligatorios: no tienen interruptor "Obligatorio" en Ajustes. */
export const ALWAYS_REQUIRED_FIELDS = ['nombres', 'ap_paterno'] as const

export function isAlwaysRequiredField(
  field: ConfigurableField,
): field is (typeof ALWAYS_REQUIRED_FIELDS)[number] {
  return (ALWAYS_REQUIRED_FIELDS as readonly string[]).includes(field)
}

/** Activo/obligatorio efectivo de cada campo. Inactivo ⇒ no obligatorio; nombres y apellido paterno, siempre. */
export function toParticipantFields(settings: AppSettings): ParticipantFieldsConfig {
  const toggleable = (name: ToggleableField) => {
    const active = settings[`${name}_activo`]
    return { active, required: active && settings[`${name}_obligatorio`] }
  }
  return {
    nombres: { active: true, required: true },
    ap_paterno: { active: true, required: true },
    ap_materno: toggleable('ap_materno'),
    dni: toggleable('dni'),
    correo: { active: true, required: settings.correo_obligatorio },
    telefono: { active: true, required: settings.telefono_obligatorio },
  }
}

/** Valores del formulario de Ajustes a partir de la configuración guardada. */
export function toFieldsSettingsFormValues(settings: AppSettings): FieldsSettingsFormValues {
  return {
    modo_formulario: settings.modo_formulario,
    ap_materno_activo: settings.ap_materno_activo,
    ap_materno_obligatorio: settings.ap_materno_obligatorio,
    dni_activo: settings.dni_activo,
    dni_obligatorio: settings.dni_obligatorio,
    correo_obligatorio: settings.correo_obligatorio,
    telefono_obligatorio: settings.telefono_obligatorio,
    alergias_activo: settings.alergias_activo,
    alergias_obligatorio: settings.alergias_obligatorio,
    mensaje_activo: settings.mensaje_activo,
    mensaje_obligatorio: settings.mensaje_obligatorio,
  }
}

/** Preguntas del formulario de confirmación, en el orden de Ajustes. */
export const RESPONSE_FIELDS: readonly ResponseField[] = ['alergias', 'mensaje']

/** Por defecto: se preguntan y son opcionales. */
export const DEFAULT_RESPONSE_FIELDS: ResponseFieldsConfig = {
  alergias: { active: true, required: false },
  mensaje: { active: true, required: false },
}

/** Activo/obligatorio efectivo de las preguntas de confirmación (inactiva ⇒ no obligatoria). */
export function toResponseFields(
  settings: Pick<
    AppSettings,
    'alergias_activo' | 'alergias_obligatorio' | 'mensaje_activo' | 'mensaje_obligatorio'
  >,
): ResponseFieldsConfig {
  const field = (name: ResponseField) => {
    const active = settings[`${name}_activo`]
    return { active, required: active && settings[`${name}_obligatorio`] }
  }
  return { alergias: field('alergias'), mensaje: field('mensaje') }
}

/** Nombre de cada campo en minúsculas, para avisos como "Faltan datos: celular". */
export const PARTICIPANT_FIELD_NAMES: Record<ConfigurableField, string> = {
  nombres: 'nombres',
  ap_paterno: 'apellido paterno',
  ap_materno: 'apellido materno',
  dni: 'DNI',
  correo: 'correo',
  telefono: 'celular',
}

/** "celular", "DNI y correo", "DNI, correo y celular". Los nombres desconocidos van tal cual. */
export function formatFieldNames(fields: readonly string[]): string {
  const names = fields.map((f) => PARTICIPANT_FIELD_NAMES[f as ConfigurableField] ?? f)
  if (names.length <= 1) return names.join('')
  return `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}`
}
