import { z } from 'zod'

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
  })
  // Si el backend aún no envía `pases_totales`, se calcula: titular + pases extra.
  .transform((p) => ({ ...p, pases_totales: p.pases_totales ?? p.pases_asignados + 1 }))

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

// Obligatorios: nombres, apellido paterno, correo o celular (al menos uno) y, si se solicita,
// el DNI (el materno es opcional). Cada formulario tiene dos variantes: con y sin DNI.
const nombresSchema = z.string().trim().min(1, 'Los nombres son obligatorios').max(60)
const apPaternoSchema = z.string().trim().min(1, 'El apellido paterno es obligatorio').max(40)
const apMaternoSchema = z.string().trim().max(40)
const emailFormat = z.email()
/** Opcional por separado: vacío o un correo válido. */
const correoSchema = z
  .string()
  .trim()
  .refine((value) => value === '' || emailFormat.safeParse(value).success, {
    error: 'Ingresa un correo válido',
  })
/** Opcional por separado. El backend lo normaliza a E.164 (+51…). */
const telefonoSchema = z.string().trim()

export const CONTACT_REQUIRED_MESSAGE = 'Ingresa el correo o el celular (al menos uno).'

/** Correo o celular: al menos uno con dato. */
function hasContact(data: unknown): boolean {
  const { correo, telefono } = data as { correo?: unknown; telefono?: unknown }
  const filled = (value: unknown) => typeof value === 'string' && value.trim() !== ''
  return filled(correo) || filled(telefono)
}

/**
 * Exige correo o celular y marca el error en ambos campos. `when` hace que se valide aunque
 * otros campos tengan errores, para mostrarlo junto con el resto.
 */
function requireContact<T extends z.ZodType>(schema: T) {
  const options = (path: 'correo' | 'telefono') => ({
    error: CONTACT_REQUIRED_MESSAGE,
    path: [path],
    when: () => true,
  })
  return schema.refine(hasContact, options('correo')).refine(hasContact, options('telefono'))
}
/** DNI del titular: lo carga el anfitrión (la invitación ya no lo pide). */
const dniSchema = z
  .string()
  .trim()
  .min(1, 'El DNI es obligatorio')
  .regex(/^[0-9]{8}$/, 'El DNI debe tener 8 dígitos')
/** Sin solicitar DNI (ajuste `solicitar_dni = false`): el campo se oculta y el backend lo ignora. */
const dniNotRequestedSchema = z.string()
type DniSchema = typeof dniSchema | typeof dniNotRequestedSchema
/** Pases extra (acompañantes): registrar al invitado ya le da su pase. */
export const MAX_EXTRA_PASSES = 19
const pasesAsignadosSchema = z
  .number({ error: 'Ingresa un número' })
  .int('Debe ser un número entero')
  .min(0, 'No puede ser negativo')
  .max(MAX_EXTRA_PASSES, `Máximo ${MAX_EXTRA_PASSES} pases extra`)

const buildCreateParticipantFormSchema = (dni: DniSchema) =>
  requireContact(
    z.object({
      nombres: nombresSchema,
      ap_paterno: apPaternoSchema,
      ap_materno: apMaternoSchema,
      telefono: telefonoSchema,
      correo: correoSchema,
      dni,
      pases_asignados: pasesAsignadosSchema,
      notas_internas: z.string(),
    }),
  )

export const createParticipantFormSchema = buildCreateParticipantFormSchema(dniSchema)
export const createParticipantFormSchemaWithoutDni =
  buildCreateParticipantFormSchema(dniNotRequestedSchema)

/** Estados que se pueden asignar desde el panel. */
export const editableParticipantStatusSchema = participantStatusSchema.exclude(['cancelado'])

const buildEditParticipantFormSchema = (dni: DniSchema) =>
  requireContact(
    z
      .object({
        nombres: nombresSchema,
        ap_paterno: apPaternoSchema,
        ap_materno: apMaternoSchema,
        telefono: telefonoSchema,
        correo: correoSchema,
        dni,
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

export const editParticipantFormSchema = buildEditParticipantFormSchema(dniSchema)
export const editParticipantFormSchemaWithoutDni =
  buildEditParticipantFormSchema(dniNotRequestedSchema)

// Importación desde Excel (mismo formato que la exportación)

/** Datos de una fila del Excel, como los devuelve el backend. */
export const importRowDataSchema = z.object({
  /** Falta (o llega en `null`) si no se solicita el DNI. */
  dni: z.string().nullish(),
  nombres: z.string(),
  ap_paterno: z.string(),
  ap_materno: z.string(),
  /** Pueden venir vacíos (basta uno de los dos). */
  correo: z.string().nullish(),
  telefono: z.string().nullish(),
})

export const importResultSchema = z.object({
  total: z.number(),
  importados: z.number(),
  ids_importados: z.array(z.number()),
  /** Ya registrados (mismo DNI, o mismo nombre y correo si no se solicita el DNI): no se duplican. */
  omitidos: z.array(z.object({ fila: z.number(), datos: importRowDataSchema, motivo: z.string() })),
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
const buildImportFixFormSchema = (dni: DniSchema) =>
  z.object({
    filas: z.array(
      requireContact(
        z.object({
          fila: z.number(),
          dni,
          nombres: nombresSchema,
          ap_paterno: apPaternoSchema,
          ap_materno: apMaternoSchema,
          correo: correoSchema,
          telefono: telefonoSchema,
        }),
      ),
    ),
  })

export const importFixFormSchema = buildImportFixFormSchema(dniSchema)
export const importFixFormSchemaWithoutDni = buildImportFixFormSchema(dniNotRequestedSchema)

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
