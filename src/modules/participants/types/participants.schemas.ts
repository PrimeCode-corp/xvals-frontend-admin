import { z } from 'zod'

import {
  DEFAULT_PARTICIPANT_FIELDS,
  type IFieldConfig,
  type ParticipantFieldsConfig,
} from '@/modules/settings'

// Estados

export const participantStatusSchema = z.enum(['pendiente', 'confirmado', 'rechazado', 'cancelado'])

/** Estado de un envío (WhatsApp o correo). */
export const deliveryStatusSchema = z.enum(['en_cola', 'enviado', 'entregado', 'leido', 'fallido'])

// Respuestas de la API

export const lastDeliverySchema = z.object({
  estado: deliveryStatusSchema.nullish(),
  error_detalle: z.string().nullish(),
  proveedor_id: z.string().nullish(),
})

/** Asistente registrado en un pase (titular o acompañante). */
export const participantPassSchema = z.object({
  numero: z.number(),
  es_titular: z.boolean().nullish(),
  nombre_completo: z.string().nullish(),
  dni: z.string().nullish(),
  fecha_nacimiento: z.string().nullish(),
  edad: z.number().nullish(),
})

export const participantSchema = z
  .object({
    id: z.number(),
    token: z.string(),
    nombre_completo: z.string(),
    nombres: z.string().nullish(),
    ap_paterno: z.string().nullish(),
    ap_materno: z.string().nullish(),
    telefono: z.string().nullish(),
    correo: z.string().nullish(),
    dni: z.string().nullish(),
    /** Pases extra (acompañantes). El titular ya tiene su propio pase. */
    pases_asignados: z.number(),
    /** Solo lectura: 1 (titular) + pases extra. */
    pases_totales: z.number().nullish(),
    pases_confirmados: z.number().nullish(),
    estado: participantStatusSchema,
    notas_internas: z.string().nullish(),
    respondido_en: z.string().nullish(),
    ultimo_envio: lastDeliverySchema.nullish(),
    ultimo_envio_correo: lastDeliverySchema.nullish(),
    restricciones_alimentarias: z.string().nullish(),
    consentimiento: z.boolean().nullish(),
    consentimiento_en: z.string().nullish(),
    mensaje_para_quinceanera: z.string().nullish(),
    pases: z.array(participantPassSchema).nullish(),
    /**
     * Campos obligatorios hoy que el participante tiene vacíos (p. ej. se registró cuando el
     * campo estaba desactivado). Nunca incluye campos inactivos.
     */
    datos_faltantes: z.array(z.string()).nullish(),
  })
  // Si el backend aún no envía `pases_totales`, se calcula: titular + pases extra.
  .transform((p) => ({
    ...p,
    pases_totales: p.pases_totales ?? p.pases_asignados + 1,
    datos_faltantes: p.datos_faltantes ?? [],
  }))

export const participantListSchema = z.array(participantSchema)

/** Resultado de enviar la invitación a un participante (WhatsApp o correo). */
export const sendInvitationResultSchema = z.object({
  success: z.boolean(),
  error: z.string().nullish(),
  sandbox: z.boolean().nullish(),
})

/** Resultado de eliminar varios participantes. */
export const deleteManyResultSchema = z.object({ eliminados: z.number() })

// Formularios

// Siempre obligatorios: nombres y apellido paterno. DNI, apellido materno, correo y celular se
// configuran en Ajustes (activo/obligatorio): los schemas se arman según esa configuración.
const nombresSchema = z.string().trim().min(1, 'Los nombres son obligatorios').max(60)
const apPaternoSchema = z.string().trim().min(1, 'El apellido paterno es obligatorio').max(40)
const emailFormat = z.email()
const DNI_REGEX = /^[0-9]{8}$/

/** Un campo inactivo no se valida: se oculta y el backend lo ignora. */
const inactiveFieldSchema = z.string()

function dniFieldSchema({ active, required }: IFieldConfig) {
  if (!active) return inactiveFieldSchema
  const base = z.string().trim()
  if (required) {
    return base.min(1, 'El DNI es obligatorio').regex(DNI_REGEX, 'El DNI debe tener 8 dígitos')
  }
  return base.refine((value) => value === '' || DNI_REGEX.test(value), {
    error: 'El DNI debe tener 8 dígitos',
  })
}

function apMaternoFieldSchema({ active, required }: IFieldConfig) {
  if (!active) return inactiveFieldSchema
  const base = z.string().trim().max(40)
  return required ? base.min(1, 'El apellido materno es obligatorio') : base
}

function correoFieldSchema({ active, required }: IFieldConfig) {
  if (!active) return inactiveFieldSchema
  const base = z.string().trim()
  if (required) {
    return base
      .min(1, 'El correo es obligatorio')
      .pipe(z.email({ error: 'Ingresa un correo válido' }))
  }
  return base.refine((value) => value === '' || emailFormat.safeParse(value).success, {
    error: 'Ingresa un correo válido',
  })
}

/** El backend lo normaliza a E.164 (+51…). */
function telefonoFieldSchema({ active, required }: IFieldConfig) {
  if (!active) return inactiveFieldSchema
  const base = z.string().trim()
  return required ? base.min(1, 'El celular es obligatorio') : base
}

/** Pases extra (acompañantes): registrar al invitado ya le da su pase. */
export const MAX_EXTRA_PASSES = 19
const pasesAsignadosSchema = z
  .number({ error: 'Ingresa un número' })
  .int('Debe ser un número entero')
  .min(0, 'No puede ser negativo')
  .max(MAX_EXTRA_PASSES, `Máximo ${MAX_EXTRA_PASSES} pases extra`)

/** Datos personales configurables, según los campos activos y obligatorios. */
function personFields(fields: ParticipantFieldsConfig) {
  return {
    nombres: nombresSchema,
    ap_paterno: apPaternoSchema,
    ap_materno: apMaternoFieldSchema(fields.ap_materno),
    telefono: telefonoFieldSchema(fields.telefono),
    correo: correoFieldSchema(fields.correo),
    dni: dniFieldSchema(fields.dni),
  }
}

/** Un schema por configuración: se arma una sola vez y se reutiliza entre renders. */
function memoByFields<T>(build: (fields: ParticipantFieldsConfig) => T) {
  const cache = new Map<string, T>()
  return (fields: ParticipantFieldsConfig): T => {
    const key = JSON.stringify(fields)
    let schema = cache.get(key)
    if (!schema) {
      schema = build(fields)
      cache.set(key, schema)
    }
    return schema
  }
}

export const getCreateParticipantFormSchema = memoByFields((fields) =>
  z.object({
    ...personFields(fields),
    pases_asignados: pasesAsignadosSchema,
    notas_internas: z.string(),
  }),
)

/** Estados que se pueden asignar desde el panel. */
export const editableParticipantStatusSchema = participantStatusSchema.exclude(['cancelado'])

export const getEditParticipantFormSchema = memoByFields((fields) =>
  z
    .object({
      ...personFields(fields),
      pases_asignados: pasesAsignadosSchema,
      estado: editableParticipantStatusSchema,
      pases_confirmados: z
        .number({ error: 'Ingresa un número' })
        .int()
        .min(0, 'No puede ser negativo'),
      notas_internas: z.string(),
    })
    // Total = titular + pases extra
    .refine((data) => data.pases_confirmados <= data.pases_asignados + 1, {
      error: 'No puede superar los pases totales (titular + extra)',
      path: ['pases_confirmados'],
    }),
)

/** Con la configuración por defecto (todo activo; obligatorio salvo el apellido materno). */
export const createParticipantFormSchema = getCreateParticipantFormSchema(
  DEFAULT_PARTICIPANT_FIELDS,
)
export const editParticipantFormSchema = getEditParticipantFormSchema(DEFAULT_PARTICIPANT_FIELDS)

// Importación desde Excel (mismo formato que la exportación)

/** Datos de una fila del Excel, como los devuelve el backend (los campos inactivos, en `null`). */
export const importRowDataSchema = z.object({
  dni: z.string().nullish(),
  nombres: z.string(),
  ap_paterno: z.string(),
  ap_materno: z.string().nullish(),
  correo: z.string().nullish(),
  telefono: z.string().nullish(),
})

export const importResultSchema = z.object({
  total: z.number(),
  importados: z.number(),
  ids_importados: z.array(z.number()),
  /** Ya registrados (mismo DNI, o mismo nombre y correo o celular): no se duplican. */
  omitidos: z.array(z.object({ fila: z.number(), datos: importRowDataSchema, motivo: z.string() })),
  /** Modo "completar": participantes existentes a los que se les llenaron campos vacíos. */
  completados: z
    .array(z.object({ fila: z.number(), id: z.number(), campos: z.array(z.string()) }))
    .nullish(),
  /** Filas que no se importaron, con el error de cada campo (o `general`) para corregirlas. */
  errores: z.array(
    z.object({
      fila: z.number(),
      datos: importRowDataSchema,
      errores: z.record(z.string(), z.string()),
    }),
  ),
})

/** Corrección de las filas que no se importaron: las mismas reglas que el registro manual. */
export const getImportFixFormSchema = memoByFields((fields) =>
  z.object({
    filas: z.array(z.object({ fila: z.number(), ...personFields(fields) })),
  }),
)

export const importFixFormSchema = getImportFixFormSchema(DEFAULT_PARTICIPANT_FIELDS)

// Pedir datos faltantes (POST /invitados/pedir-datos/)

/** `auto`: correo si lo tiene y, si no, WhatsApp. Con un canal fijo se omite a quien no tiene el dato. */
export const requestDataChannelSchema = z.enum(['auto', 'correo', 'whatsapp'])

export const requestMissingDataFormSchema = z.object({ canal: requestDataChannelSchema })

export const requestMissingDataResultSchema = z.object({
  total_procesados: z.number(),
  enviados_exitosos: z.number(),
  fallidos: z.number(),
  omitidos_sin_contacto: z.number().nullish(),
  canal: requestDataChannelSchema.nullish(),
  detalles: z
    .array(
      z.object({
        invitado_id: z.number(),
        nombre: z.string(),
        canal: z.string().nullish(),
        faltantes: z.array(z.string()).nullish(),
        resultado: z.object({ success: z.boolean(), error: z.string().nullish() }).nullish(),
      }),
    )
    .nullish(),
})

// Requests

export type CreateParticipantRequest = z.infer<typeof createParticipantFormSchema>
export type UpdateParticipantRequest = Partial<z.infer<typeof editParticipantFormSchema>>

export type ParticipantStatus = z.infer<typeof participantStatusSchema>
export type EditableParticipantStatus = z.infer<typeof editableParticipantStatusSchema>
export type DeliveryStatus = z.infer<typeof deliveryStatusSchema>
export type LastDelivery = z.infer<typeof lastDeliverySchema>
export type ParticipantPass = z.infer<typeof participantPassSchema>
export type Participant = z.infer<typeof participantSchema>
export type SendInvitationResult = z.infer<typeof sendInvitationResultSchema>
export type DeleteManyResult = z.infer<typeof deleteManyResultSchema>
export type CreateParticipantFormValues = z.infer<typeof createParticipantFormSchema>
export type EditParticipantFormValues = z.infer<typeof editParticipantFormSchema>
export type ImportRowData = z.infer<typeof importRowDataSchema>
export type ImportResult = z.infer<typeof importResultSchema>
export type ImportFixFormValues = z.infer<typeof importFixFormSchema>
export type ImportFixRow = ImportFixFormValues['filas'][number]
export type RequestDataChannel = z.infer<typeof requestDataChannelSchema>
export type RequestMissingDataFormValues = z.infer<typeof requestMissingDataFormSchema>
export type RequestMissingDataResult = z.infer<typeof requestMissingDataResultSchema>
export interface IRequestMissingDataRequest {
  /** Sin ids: todos los participantes con datos faltantes. */
  invitado_ids?: number[]
  canal: RequestDataChannel
}
/** `registrar`: crea los nuevos (por defecto). `completar`: solo llena campos vacíos de existentes. */
export type ImportMode = 'registrar' | 'completar'
