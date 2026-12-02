import { z } from 'zod'

/** Campos del participante que el anfitrión configura en Ajustes. */
export const configurableFieldSchema = z.enum(['dni', 'ap_materno', 'correo', 'telefono'])

/**
 * Configuración general del evento (`GET/PATCH /configuracion/`). Por cada campo configurable:
 * `<campo>_activo` (se pide y se muestra) y `<campo>_obligatorio` (solo cuenta si está activo).
 * Un campo inactivo llega en `null` en las respuestas; lo guardado no se borra.
 */
export const appSettingsSchema = z
  .object({
    dni_activo: z.boolean().optional(),
    dni_obligatorio: z.boolean().default(true),
    ap_materno_activo: z.boolean().default(true),
    ap_materno_obligatorio: z.boolean().default(false),
    correo_activo: z.boolean().default(true),
    correo_obligatorio: z.boolean().default(true),
    telefono_activo: z.boolean().default(true),
    telefono_obligatorio: z.boolean().default(true),
    /** Alias antiguo de `dni_activo`. */
    solicitar_dni: z.boolean().nullish(),
    actualizado_en: z.string().nullish(),
    /**
     * Participantes con datos faltantes: una clave por campo obligatorio hoy (cuántos no lo
     * tienen) y `total` (con al menos uno faltante).
     */
    faltantes: z.record(z.string(), z.number()).nullish(),
  })
  .transform(({ solicitar_dni, dni_activo, ...settings }) => ({
    ...settings,
    dni_activo: dni_activo ?? solicitar_dni ?? true,
  }))

export const CONTACT_RULE_MESSAGE =
  'El correo o el celular (al menos uno) debe estar activo y ser obligatorio.'

/** Formulario de Ajustes: los 8 interruptores. Siempre debe quedar un medio de contacto exigido. */
export const fieldsSettingsFormSchema = z
  .object({
    dni_activo: z.boolean(),
    dni_obligatorio: z.boolean(),
    ap_materno_activo: z.boolean(),
    ap_materno_obligatorio: z.boolean(),
    correo_activo: z.boolean(),
    correo_obligatorio: z.boolean(),
    telefono_activo: z.boolean(),
    telefono_obligatorio: z.boolean(),
  })
  .refine(
    (s) =>
      (s.correo_activo && s.correo_obligatorio) || (s.telefono_activo && s.telefono_obligatorio),
    { error: CONTACT_RULE_MESSAGE, path: ['correo_obligatorio'] },
  )

export type ConfigurableField = z.infer<typeof configurableFieldSchema>
export type AppSettings = z.infer<typeof appSettingsSchema>
export type FieldsSettingsFormValues = z.infer<typeof fieldsSettingsFormSchema>
export type UpdateAppSettingsRequest = Partial<FieldsSettingsFormValues>

/** Estado efectivo de un campo: un campo inactivo nunca es obligatorio. */
export interface IFieldConfig {
  active: boolean
  required: boolean
}

export type ParticipantFieldsConfig = Record<ConfigurableField, IFieldConfig>
