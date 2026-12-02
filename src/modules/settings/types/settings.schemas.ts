import { z } from 'zod'

/** Campos del participante que el anfitrión configura en Ajustes. */
export const configurableFieldSchema = z.enum([
  'nombres',
  'ap_paterno',
  'ap_materno',
  'dni',
  'correo',
  'telefono',
])

/**
 * Preguntas del formulario de confirmación: las responde siempre el invitado (no se registran ni
 * importan, no cuentan como datos faltantes y el modo de registro no las afecta). `mensaje` son las
 * palabras para la quinceañera.
 */
export const responseFieldSchema = z.enum(['alergias', 'mensaje'])

/** Campos que se pueden desactivar. Nombres, apellido paterno, correo y celular siempre están activos. */
export const toggleableFieldSchema = configurableFieldSchema.extract(['ap_materno', 'dni'])

/**
 * Configuración general del evento (`GET/PATCH /configuracion/`).
 *
 * - Activo (`<campo>_activo`): el dato existe, se pide y se muestra. Apellido materno y DNI se
 *   pueden desactivar (llegan en `null` y lo guardado no se borra). Nombres, apellido paterno,
 *   correo y celular siempre están activos.
 * - Obligatorio (`<campo>_obligatorio`): todo invitado debe terminar teniendo ese dato. Nombres y
 *   apellido paterno siempre lo son. Correo y celular pueden ser ambos opcionales, pero cada
 *   invitado debe tener al menos uno de los dos (regla por invitado, siempre vigente).
 * - `modo_formulario` (false = registro interno, true = registro externo) solo cambia quién aporta el dato: en el externo, al
 *   registrar basta el correo o el celular, y lo obligatorio que falte lo completa el invitado.
 *
 * Un backend anterior puede mandar aún `<campo>_formulario`, `nombres_obligatorio` o
 * `ap_paterno_activo/_obligatorio`: se descartan.
 */
export const appSettingsSchema = z
  .object({
    modo_formulario: z.boolean().default(false),
    ap_materno_activo: z.boolean().default(true),
    ap_materno_obligatorio: z.boolean().default(false),
    dni_activo: z.boolean().optional(),
    dni_obligatorio: z.boolean().default(true),
    correo_obligatorio: z.boolean().default(true),
    telefono_obligatorio: z.boolean().default(true),
    // Preguntas del formulario de confirmación (activas y opcionales por defecto)
    alergias_activo: z.boolean().default(true),
    alergias_obligatorio: z.boolean().default(false),
    mensaje_activo: z.boolean().default(true),
    mensaje_obligatorio: z.boolean().default(false),
    /** Alias antiguo de `dni_activo`. */
    solicitar_dni: z.boolean().nullish(),
    actualizado_en: z.string().nullish(),
    /**
     * Participantes con datos faltantes: una clave por campo obligatorio (cuántos no lo tienen) y
     * `total` (con al menos uno faltante).
     */
    faltantes: z.record(z.string(), z.number()).nullish(),
  })
  .transform(({ solicitar_dni, dni_activo, ...settings }) => ({
    ...settings,
    dni_activo: dni_activo ?? solicitar_dni ?? true,
  }))

/**
 * Formulario de Ajustes. Correo y celular pueden ser ambos opcionales: la regla "al menos uno" es
 * por invitado (la validan los formularios de participantes y el backend), no de la configuración.
 */
export const fieldsSettingsFormSchema = z.object({
  modo_formulario: z.boolean(),
  ap_materno_activo: z.boolean(),
  ap_materno_obligatorio: z.boolean(),
  dni_activo: z.boolean(),
  dni_obligatorio: z.boolean(),
  correo_obligatorio: z.boolean(),
  telefono_obligatorio: z.boolean(),
  alergias_activo: z.boolean(),
  alergias_obligatorio: z.boolean(),
  mensaje_activo: z.boolean(),
  mensaje_obligatorio: z.boolean(),
})

export type ConfigurableField = z.infer<typeof configurableFieldSchema>
export type ToggleableField = z.infer<typeof toggleableFieldSchema>
export type ResponseField = z.infer<typeof responseFieldSchema>
export type AppSettings = z.infer<typeof appSettingsSchema>
export type FieldsSettingsFormValues = z.infer<typeof fieldsSettingsFormSchema>
export type UpdateAppSettingsRequest = Partial<FieldsSettingsFormValues>

/** Estado efectivo de un campo: un campo inactivo nunca es obligatorio. */
export interface IFieldConfig {
  active: boolean
  /** Todo invitado debe terminar teniendo este dato. */
  required: boolean
}

export type ParticipantFieldsConfig = Record<ConfigurableField, IFieldConfig>

/** Activo = el formulario de confirmación lo pregunta. Obligatorio = no se puede confirmar sin él. */
export type ResponseFieldsConfig = Record<ResponseField, IFieldConfig>
