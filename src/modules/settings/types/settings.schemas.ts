import { z } from 'zod'

/** Campos del participante que el anfitrión configura en Ajustes. */
export const configurableFieldSchema = z.enum(['dni', 'ap_materno', 'correo', 'telefono'])

/** Campos que además se pueden desactivar. Correo y celular siempre están activos. */
export const toggleableFieldSchema = configurableFieldSchema.extract(['dni', 'ap_materno'])

/**
 * Configuración general del evento (`GET/PATCH /configuracion/`). DNI y apellido materno tienen
 * `<campo>_activo` (se pide y se muestra) y `<campo>_obligatorio` (solo cuenta si está activo);
 * un campo inactivo llega en `null` y lo guardado no se borra. Correo y celular siempre están
 * activos: solo tienen `<campo>_obligatorio`.
 */
export const appSettingsSchema = z
  .object({
    dni_activo: z.boolean().optional(),
    dni_obligatorio: z.boolean().default(true),
    ap_materno_activo: z.boolean().default(true),
    ap_materno_obligatorio: z.boolean().default(false),
    correo_obligatorio: z.boolean().default(true),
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

export const CONTACT_RULE_MESSAGE = 'El correo o el celular (al menos uno) debe ser obligatorio.'

/** Formulario de Ajustes. Siempre debe quedar un medio de contacto obligatorio. */
export const fieldsSettingsFormSchema = z
  .object({
    dni_activo: z.boolean(),
    dni_obligatorio: z.boolean(),
    ap_materno_activo: z.boolean(),
    ap_materno_obligatorio: z.boolean(),
    correo_obligatorio: z.boolean(),
    telefono_obligatorio: z.boolean(),
  })
  .refine((s) => s.correo_obligatorio || s.telefono_obligatorio, {
    error: CONTACT_RULE_MESSAGE,
    path: ['correo_obligatorio'],
  })

export type ConfigurableField = z.infer<typeof configurableFieldSchema>
export type ToggleableField = z.infer<typeof toggleableFieldSchema>
export type AppSettings = z.infer<typeof appSettingsSchema>
export type FieldsSettingsFormValues = z.infer<typeof fieldsSettingsFormSchema>
export type UpdateAppSettingsRequest = Partial<FieldsSettingsFormValues>

/** Estado efectivo de un campo: un campo inactivo nunca es obligatorio. */
export interface IFieldConfig {
  active: boolean
  required: boolean
}

export type ParticipantFieldsConfig = Record<ConfigurableField, IFieldConfig>
