import { z } from 'zod'

import { DEADLINE_INPUT_PATTERN } from '../utils/response-deadline'

/**
 * Campos del participante. En Ajustes se configuran todos menos el correo y el celular, que son
 * datos de contacto: los registra el anfitrión en el panel y el formulario del invitado no los pide.
 */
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
 * importan, no cuentan como datos faltantes y no se piden al registrar). `mensaje` son las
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
 * - Obligatorio (`<campo>_obligatorio`): el invitado no puede confirmar su asistencia sin ese
 *   dato (rige solo su formulario). Nombres y apellido paterno siempre lo son.
 * - En el panel solo se exige el correo o el celular (al menos uno), que registra el anfitrión: el
 *   formulario del invitado no los pide. Los demás datos que queden vacíos sí se le piden.
 *
 * El backend puede mandar aún `correo_obligatorio` y `telefono_obligatorio` (ya sin efecto), y uno
 * anterior `modo_formulario`, `<campo>_formulario`, `nombres_obligatorio` o
 * `ap_paterno_activo/_obligatorio`: se descartan.
 */
export const appSettingsSchema = z
  .object({
    ap_materno_activo: z.boolean().default(true),
    ap_materno_obligatorio: z.boolean().default(false),
    dni_activo: z.boolean().optional(),
    dni_obligatorio: z.boolean().default(true),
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
    /**
     * Nombre completo de la quinceañera del evento. Solo lectura (el PATCH lo ignora). El backend
     * siempre lo manda, pero un backend anterior no lo trae: quien lo use debe tolerar que falte.
     */
    nombre_quinceanera: z.string().nullish(),
    /** Fecha del evento (`YYYY-MM-DD`). Solo lectura; `null` si el evento no tiene fecha. */
    fecha_evento: z.string().nullish(),
    /**
     * Hasta cuándo los invitados pueden responder desde su enlace. ISO con el desfase de la zona
     * del evento ("2026-12-20T18:00:00-05:00") o `null` (sin límite). El PATCH recibe la fecha y
     * la hora sin desfase ("2026-12-20T18:00"), que el backend interpreta en la zona del evento.
     */
    fecha_limite_respuesta: z.string().nullish(),
    /** Zona horaria del evento (IANA, "America/Lima"). Solo lectura; un backend anterior no la manda. */
    zona_horaria: z.string().nullish(),
  })
  .transform(({ solicitar_dni, dni_activo, ...settings }) => ({
    ...settings,
    dni_activo: dni_activo ?? solicitar_dni ?? true,
  }))

/**
 * Formulario de Ajustes. Correo y celular no se configuran: la regla "al menos uno" es por
 * invitado (la validan los formularios de participantes y el backend), no de la configuración.
 */
export const fieldsSettingsFormSchema = z.object({
  ap_materno_activo: z.boolean(),
  ap_materno_obligatorio: z.boolean(),
  dni_activo: z.boolean(),
  dni_obligatorio: z.boolean(),
  alergias_activo: z.boolean(),
  alergias_obligatorio: z.boolean(),
  mensaje_activo: z.boolean(),
  mensaje_obligatorio: z.boolean(),
})

/** Fecha límite para responder: vacía = sin límite. Mismo formato que el `datetime-local`. */
export const responseDeadlineFormSchema = z.object({
  fecha_limite_respuesta: z.union([
    z.literal(''),
    z.string().regex(DEADLINE_INPUT_PATTERN, { error: 'Ingresa una fecha y una hora válidas' }),
  ]),
})

export type ConfigurableField = z.infer<typeof configurableFieldSchema>
export type ToggleableField = z.infer<typeof toggleableFieldSchema>
export type ResponseField = z.infer<typeof responseFieldSchema>
export type AppSettings = z.infer<typeof appSettingsSchema>
export type FieldsSettingsFormValues = z.infer<typeof fieldsSettingsFormSchema>
export type ResponseDeadlineFormValues = z.infer<typeof responseDeadlineFormSchema>
export type UpdateAppSettingsRequest = Partial<FieldsSettingsFormValues> & {
  /** Sin desfase ("2026-12-20T18:00") o `null` para quitar el límite. */
  fecha_limite_respuesta?: string | null
}

/** Estado efectivo de un campo: un campo inactivo nunca es obligatorio. */
export interface IFieldConfig {
  active: boolean
  /** Todo invitado debe terminar teniendo este dato. */
  required: boolean
}

export type ParticipantFieldsConfig = Record<ConfigurableField, IFieldConfig>

/** Activo = el formulario de confirmación lo pregunta. Obligatorio = no se puede confirmar sin él. */
export type ResponseFieldsConfig = Record<ResponseField, IFieldConfig>
