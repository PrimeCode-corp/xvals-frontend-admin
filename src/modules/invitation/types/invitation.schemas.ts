import { z } from 'zod'

import {
  appSettingsSchema,
  DEFAULT_RESPONSE_FIELDS,
  type ResponseFieldsConfig,
  toResponseFields,
} from '@/modules/settings'

import { calculateAge } from '../utils/age'

export const DNI_REGEX = /^[0-9]{8}$/

// Respuestas de la API (GET /invitados/token/:token/)

export const invitationStatusSchema = z.enum(['pendiente', 'confirmado', 'rechazado', 'cancelado'])

export const invitationEventSchema = z.object({
  nombre_quinceanera: z.string().nullish(),
  fecha: z.string().nullish(),
  hora: z.string().nullish(),
  lugar_nombre: z.string().nullish(),
  lugar_maps_url: z.string().nullish(),
  codigo_vestimenta: z.string().nullish(),
})

export const companionSchema = z.object({
  nombre_completo: z.string().nullish(),
  dni: z.string().nullish(),
  fecha_nacimiento: z.string().nullish(),
})

export const invitationSchema = z
  .object({
    nombre_completo: z.string(),
    /** Pases extra (acompañantes). */
    pases_asignados: z.number(),
    /** Solo lectura: 1 (titular) + pases extra. */
    pases_totales: z.number().nullish(),
    pases_confirmados: z.number().nullish(),
    estado: invitationStatusSchema,
    respondido_en: z.string().nullish(),
    mensaje_para_quinceanera: z.string().nullish(),
    dni: z.string().nullish(),
    fecha_nacimiento: z.string().nullish(),
    restricciones_alimentarias: z.string().nullish(),
    consentimiento: z.boolean().nullish(),
    acompanantes: z.array(companionSchema).nullish(),
    evento: invitationEventSchema.nullish(),
    /** Configuración de campos del panel (la misma de `GET /configuracion/`). */
    configuracion: appSettingsSchema.nullish(),
    /** Alias antiguo de `configuracion.dni_activo`. */
    solicitar_dni: z.boolean().nullish(),
  })
  // Si el backend aún no envía `pases_totales`, se calcula: titular + pases extra.
  // Sin `solicitar_dni`, se asume `true` (comportamiento por defecto del backend).
  .transform((i) => ({
    ...i,
    pases_totales: i.pases_totales ?? i.pases_asignados + 1,
    /** Si se pide el DNI de los acompañantes (`null` en las respuestas si está inactivo). */
    solicitar_dni: i.configuracion?.dni_activo ?? i.solicitar_dni ?? true,
    /** Preguntas de confirmación (alergias y mensaje): si se preguntan y si son obligatorias. */
    preguntas: i.configuracion ? toResponseFields(i.configuracion) : DEFAULT_RESPONSE_FIELDS,
  }))

// Respuesta de POST /invitados/token/:token/

export const invitationResponseResultSchema = z.object({
  success: z.boolean(),
  estado: invitationStatusSchema.nullish(),
  pases_confirmados: z.number().nullish(),
  respondido_en: z.string().nullish(),
  error: z.string().nullish(),
})

// Formulario de confirmación

const companionFormSchema = z.object({
  nombre_completo: z.string().trim().max(150),
  dni: z.string().trim(),
  fecha_nacimiento: z.string(),
})

/**
 * Las reglas de "Confirmar asistencia". Para "No podré asistir" solo se envía el mensaje,
 * sin validar el resto.
 */
const buildInvitationFormSchema = (questions: ResponseFieldsConfig) =>
  z
    .object({
      pases: z.number().int().min(1),
      fecha_nacimiento: z.string(),
      restricciones_alimentarias: z.string().trim().max(255),
      mensaje: z.string().trim(),
      consentimiento: z.boolean(),
      acompanantes: z.array(companionFormSchema),
    })
    .superRefine((data, ctx) => {
      // El DNI del titular lo carga el anfitrión al registrarlo: aquí ya no se pide.
      if (!data.fecha_nacimiento) {
        ctx.addIssue({
          code: 'custom',
          path: ['fecha_nacimiento'],
          message: 'Ingresa tu fecha de nacimiento.',
          input: data.fecha_nacimiento,
        })
      } else if (calculateAge(data.fecha_nacimiento) === null) {
        ctx.addIssue({
          code: 'custom',
          path: ['fecha_nacimiento'],
          message: 'Fecha de nacimiento no válida.',
          input: data.fecha_nacimiento,
        })
      }
      if (!data.consentimiento) {
        ctx.addIssue({
          code: 'custom',
          path: ['consentimiento'],
          message: 'Debes aceptar el tratamiento de datos para confirmar.',
          input: data.consentimiento,
        })
      }
      // Preguntas obligatorias en Ajustes: no se puede confirmar sin responderlas
      if (questions.alergias.required && !data.restricciones_alimentarias) {
        ctx.addIssue({
          code: 'custom',
          path: ['restricciones_alimentarias'],
          message: 'Cuéntanos si tienes alergias o restricciones (escribe "Ninguna" si no tienes).',
          input: data.restricciones_alimentarias,
        })
      }
      if (questions.mensaje.required && !data.mensaje) {
        ctx.addIssue({
          code: 'custom',
          path: ['mensaje'],
          message: 'Escribe unas palabras para la quinceañera.',
          input: data.mensaje,
        })
      }
      // Solo cuentan los acompañantes de los pases elegidos (el titular usa el primero).
      data.acompanantes.slice(0, data.pases - 1).forEach((companion, i) => {
        if (companion.dni && !DNI_REGEX.test(companion.dni)) {
          ctx.addIssue({
            code: 'custom',
            path: ['acompanantes', i, 'dni'],
            message: 'DNI de 8 dígitos.',
            input: companion.dni,
          })
        }
      })
    })

/** Un schema por combinación de preguntas obligatorias (se arma una sola vez). */
const formSchemas = new Map<string, ReturnType<typeof buildInvitationFormSchema>>()

export function getInvitationFormSchema(questions: ResponseFieldsConfig) {
  const key = JSON.stringify(questions)
  let schema = formSchemas.get(key)
  if (!schema) {
    schema = buildInvitationFormSchema(questions)
    formSchemas.set(key, schema)
  }
  return schema
}

/** Con las preguntas por defecto (activas y opcionales). */
export const invitationFormSchema = getInvitationFormSchema(DEFAULT_RESPONSE_FIELDS)

// Requests

export interface IConfirmInvitationRequest {
  estado: 'confirmado'
  mensaje: string
  pases_confirmados: number
  fecha_nacimiento: string
  restricciones_alimentarias: string
  consentimiento: boolean
  acompanantes: { nombre_completo: string; dni: string; fecha_nacimiento: string | null }[]
}

export interface IDeclineInvitationRequest {
  estado: 'rechazado'
  mensaje: string
}

export type InvitationResponseRequest = IConfirmInvitationRequest | IDeclineInvitationRequest

export type InvitationStatus = z.infer<typeof invitationStatusSchema>
export type InvitationEvent = z.infer<typeof invitationEventSchema>
export type Invitation = z.infer<typeof invitationSchema>
export type InvitationResponseResult = z.infer<typeof invitationResponseResultSchema>
export type InvitationFormValues = z.infer<typeof invitationFormSchema>
