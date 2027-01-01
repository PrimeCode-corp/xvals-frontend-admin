import { z } from 'zod'

import {
  DEFAULT_PARTICIPANT_FIELDS,
  type IFieldConfig,
  type ParticipantFieldsConfig,
  toPanelFields,
} from '@/modules/settings'

import { emailOutcomeSchema, sendBatchShape } from './send-batch.schemas'

// Estados

export const participantStatusSchema = z.enum(['pendiente', 'confirmado', 'rechazado', 'cancelado'])

/** Estado de un envío (WhatsApp o correo). */
export const deliveryStatusSchema = z.enum(['en_cola', 'enviado', 'entregado', 'leido', 'fallido'])

// Respuestas de la API

export const lastDeliverySchema = z.object({
  estado: deliveryStatusSchema.nullish(),
  /** Por qué falló, como en `/envios/` (`""` si no hubo error). */
  error_codigo: z.union([z.string(), z.number()]).nullish(),
  error_detalle: z.string().nullish(),
  proveedor_id: z.string().nullish(),
  /** No se sabe si llegó. Lo decide el backend: no se deduce de `estado`. */
  dudoso: z.boolean().nullish(),
})

/** Asistente registrado en un pase (titular o acompañante). */
export const participantPassSchema = z.object({
  /** Estable: identifica al acompañante al editarlo. Con un backend anterior no llega. */
  id: z.number().nullish(),
  /** Se reutiliza al quitar a alguien: no lo identifica. */
  numero: z.number(),
  es_titular: z.boolean().nullish(),
  nombre_completo: z.string().nullish(),
  /** `null` los dos: el titular, o un acompañante antiguo que solo tiene nombre completo. */
  nombres: z.string().nullish(),
  apellidos: z.string().nullish(),
  dni: z.string().nullish(),
  fecha_nacimiento: z.string().nullish(),
  edad: z.number().nullish(),
  /**
   * Ingreso registrado en este pase. La puerta anota cuántos acompañantes entran, no quiénes: puede
   * haber entrado otra persona del grupo.
   */
  ingreso_en: z.string().nullish(),
})

/** Mesa donde se sienta un invitado (la asigna el módulo `seating`). */
export const participantTableSchema = z.object({
  id: z.number(),
  numero: z.number(),
  nombre: z.string().nullish(),
})

/** Última marca de "enviada a mano" y cuántas veces se marcó. */
export const manualInvitationMarkSchema = z.object({
  registrada_en: z.string(),
  /** Nombre de quien la marcó (`null` si fue una aplicación). */
  registrada_por: z.string().nullish(),
  total: z.number(),
})

export const participantSchema = z
  .object({
    id: z.number(),
    token: z.string(),
    /** Enlace del invitado, armado por el backend: única fuente (el formato depende del evento). */
    enlace_invitacion: z.string().min(1),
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
    /** La que dio al confirmar (sale de su respuesta vigente); `null` si no ha confirmado. */
    edad: z.number().nullish(),
    /**
     * Se le puede corregir la edad al editarlo: está confirmado con su inscripción. Lo decide el
     * backend; con uno anterior no llega y el campo no se muestra.
     */
    puede_editar_edad: z.boolean().nullish(),
    pases: z.array(participantPassSchema).nullish(),
    /**
     * Obligatorios del formulario del invitado que le faltan a quien ya confirmó. Lo calcula el
     * backend (el panel no lo deduce); nunca incluye campos inactivos.
     */
    datos_faltantes: z.array(z.string()).nullish(),
    /**
     * Con datos faltantes la invitación queda bloqueada: el enlace muestra que aún no está lista y
     * no se le envían invitaciones (sí "Pedir datos faltantes"). Lo decide el backend.
     */
    invitacion_bloqueada: z.boolean().nullish(),
    /** `false`: el enlace de su invitación no abre (anulado, o cancelado si `estado` lo dice). */
    activa: z.boolean().nullish(),
    /**
     * `correo` y/o `telefono` si no los tiene (invitados anteriores a que fueran obligatorios). Solo
     * se señala: no bloquea la invitación ni cuenta como dato faltante.
     */
    contacto_faltante: z.array(z.string()).nullish(),
    /**
     * Invitación que alguien marcó como enviada a mano por WhatsApp. Es lo que declaró esa persona,
     * no una entrega comprobada: no está en `/envios/` ni cuenta como enviada.
     */
    invitacion_manual: manualInvitationMarkSchema.nullish(),
    /**
     * Historial de respuestas (fuente de verdad del estado): id de la respuesta vigente (`null`
     * sin vigente), si hay una anterior a la que revertir y cuántas respuestas tiene en total.
     */
    respuesta_vigente_id: z.number().nullish(),
    puede_revertir: z.boolean().nullish(),
    total_respuestas: z.number().nullish(),
    /**
     * Ya tiene los datos de una confirmación (la hizo él en el formulario público o el anfitrión
     * con "Inscribir"). Lo decide el backend: el panel no lo deduce del estado ni de las respuestas.
     */
    inscripcion_registrada: z.boolean().nullish(),
    /**
     * Se le puede registrar una inscripción desde el panel (no está cancelado ni inscrito). Lo
     * decide el backend; con uno anterior vale `false` y el panel se comporta como antes.
     */
    puede_inscribir: z.boolean().nullish(),
    /**
     * Su mesa (una sola; `null` sin mesa). Ocupa un asiento él, no sus pases extra. Solo lectura
     * aquí: se cambia en "Mesas" (`POST /mesas/asignar/`). Con un backend anterior no llega.
     */
    mesa: participantTableSchema.nullish(),
    /**
     * Se le retiraron los datos personales; quedan su respuesta, sus pases y su asistencia. Su enlace
     * no abre y el backend rechaza (409 `invitado_anonimizado`) inscribirlo o volver a escribirlos.
     * Con un backend anterior no llega.
     */
    anonimizado: z.boolean().default(false),
    /**
     * Referencia corta para soporte ("4F2K"), única en el quinceaños. Solo lectura; no es un secreto
     * ni abre nada. Se conserva al retirar los datos. Con un backend anterior no llega.
     */
    referencia: z.string().default(''),
  })
  // Si el backend aún no envía `pases_totales`, se calcula: titular + pases extra.
  .transform((p) => ({
    ...p,
    pases_totales: p.pases_totales ?? p.pases_asignados + 1,
    inscripcion_registrada: p.inscripcion_registrada ?? false,
    puede_inscribir: p.puede_inscribir ?? false,
    datos_faltantes: p.datos_faltantes ?? [],
    invitacion_bloqueada: p.invitacion_bloqueada ?? false,
    /**
     * Para mostrar: el nombre completo o, si aún no lo tiene (lo completa al confirmar), su contacto:
     * "Sin nombre · +51 987 654 321".
     */
    nombre_visible:
      p.nombre_completo.trim() ||
      ['Sin nombre', p.telefono || p.correo].filter(Boolean).join(' · '),
  }))

export const participantListSchema = z.array(participantSchema)

/** Resultado de enviar la invitación a un participante (WhatsApp o correo). */
export const sendInvitationResultSchema = z.object({
  success: z.boolean(),
  error: z.string().nullish(),
  sandbox: z.boolean().nullish(),
})

/** Lo necesario para invitar a mano (`GET /invitados/:id/invitacion-manual/`). Leerlo no registra nada. */
export const manualInvitationSchema = z.object({
  telefono: z.string(),
  texto: z.string(),
  enlace: z.string(),
  /** Abre WhatsApp con el mensaje escrito. */
  url: z.url({ protocol: /^https$/ }),
})

/** 409 al registrar a alguien idéntico a otro invitado. Se crea igual con `confirmar_duplicado`. */
export const possibleDuplicateSchema = z.object({
  motivo: z.literal('posible_duplicado'),
  duplicados: z.array(z.object({ id: z.number(), nombre: z.string() })),
})

// Aviso al invitado (invitación cancelada o datos actualizados)

/** El aviso sale siempre por correo: solo se elige si se envía. */
export const noticeFormSchema = z.object({ avisar: z.boolean() })

/** Un fallo de envío no es un error HTTP: llega en `fallidos` y la acción no se revierte. */
export const noticeResultSchema = z.object({
  ...sendBatchShape,
  omitidos_sin_contacto: z.number(),
  /** Cancelación: nunca recibió la invitación ni respondió. */
  omitidos_sin_invitacion: z.number(),
  /** Ya tenían la invitación cancelada (o anulada): no se les avisa, o no otra vez al eliminarlos. */
  omitidos_cancelados: z.number(),
  detalles: z.array(
    z.object({
      invitado_id: z.number(),
      nombre: z.string(),
      /** El canal por el que salió o el último intentado. */
      canal: z.string().nullish(),
      resultado: emailOutcomeSchema.nullish(),
    }),
  ),
})

/** Sin nadie a quien avisar. */
export const EMPTY_NOTICE: NoticeResult = noticeResultSchema.parse({
  total_procesados: 0,
  enviados_exitosos: 0,
  fallidos: 0,
  omitidos_sin_contacto: 0,
  omitidos_sin_invitacion: 0,
  omitidos_cancelados: 0,
  detalles: [],
})

export const cancelInvitationResultSchema = z.object({
  invitado: participantSchema,
  /** `null` si no se pidió avisar. */
  aviso: noticeResultSchema.nullish().transform((notice) => {
    // No es un lote: aquí un dudoso viene contado entre los fallidos
    const uncertain = notice?.detalles.filter((d) => d.resultado?.dudoso).length ?? 0
    return notice && { ...notice, dudosos: uncertain, fallidos: notice.fallidos - uncertain }
  }),
})

/** Resultado de eliminar varios participantes. */
export const deleteManyResultSchema = z.object({
  eliminados: z.number(),
  /** `null` si no se pidió avisar. */
  aviso: noticeResultSchema.nullish(),
})

// Formularios

// Cada campo valida su formato según `{ active, required }`. Los formularios del panel los arman
// con `toPanelFields` (`panelPersonFields`), que solo exige el correo y el celular: "Obligatorio" en
// Ajustes rige el formulario del invitado.
function nombresFieldSchema({ required }: IFieldConfig) {
  const base = z.string().trim().max(60)
  return required ? base.min(1, 'Los nombres son obligatorios') : base
}

const EMAIL_REQUIRED_MESSAGE = 'El correo es obligatorio'
const PHONE_REQUIRED_MESSAGE = 'El celular es obligatorio'

const emailFormat = z.email()
export const DNI_REGEX = /^[0-9]{8}$/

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

function apPaternoFieldSchema({ active, required }: IFieldConfig) {
  if (!active) return inactiveFieldSchema
  const base = z.string().trim().max(40)
  return required ? base.min(1, 'El apellido paterno es obligatorio') : base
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
    return base.min(1, EMAIL_REQUIRED_MESSAGE).pipe(z.email({ error: 'Ingresa un correo válido' }))
  }
  return base.refine((value) => value === '' || emailFormat.safeParse(value).success, {
    error: 'Ingresa un correo válido',
  })
}

/** El backend lo normaliza a E.164 (+51…). */
function telefonoFieldSchema({ active, required }: IFieldConfig) {
  if (!active) return inactiveFieldSchema
  const base = z.string().trim()
  return required ? base.min(1, PHONE_REQUIRED_MESSAGE) : base
}

/** Pases extra (acompañantes): registrar al invitado ya le da su pase. */
export const MAX_EXTRA_PASSES = 19
const pasesAsignadosSchema = z
  .number({ error: 'Ingresa un número' })
  .int('Debe ser un número entero')
  .min(0, 'No puede ser negativo')
  .max(MAX_EXTRA_PASSES, `Máximo ${MAX_EXTRA_PASSES} pases extra`)

/** Pases extra como texto (celda del Excel): vacío (= 0) o un entero con las reglas del registro. */
const pasesAsignadosTextSchema = z
  .string()
  .trim()
  .superRefine((value, ctx) => {
    if (value === '') return
    const result = pasesAsignadosSchema.safeParse(Number(value))
    if (!result.success) {
      ctx.addIssue({ code: 'custom', message: result.error.issues[0].message })
    }
  })

/** Datos personales, según la configuración recibida (el panel pasa `toPanelFields`). */
function personFields(fields: ParticipantFieldsConfig) {
  return {
    nombres: nombresFieldSchema(fields.nombres),
    ap_paterno: apPaternoFieldSchema(fields.ap_paterno),
    ap_materno: apMaternoFieldSchema(fields.ap_materno),
    telefono: telefonoFieldSchema(fields.telefono),
    correo: correoFieldSchema(fields.correo),
    dni: dniFieldSchema(fields.dni),
  }
}

/** Un schema por configuración de Ajustes: se arma una sola vez y se reutiliza entre renders. */
function memoByFields<T, F = ParticipantFieldsConfig>(build: (fields: F) => T) {
  const cache = new Map<string, T>()
  return (fields: F): T => {
    const key = JSON.stringify(fields)
    let schema = cache.get(key)
    if (!schema) {
      schema = build(fields)
      cache.set(key, schema)
    }
    return schema
  }
}

/**
 * Datos del panel: correo y celular obligatorios; del resto, solo el formato de lo que se llene
 * (`toPanelFields`; "Obligatorio" en Ajustes rige el formulario del invitado).
 */
function panelPersonFields(fields: ParticipantFieldsConfig) {
  return personFields(toPanelFields(fields))
}

export const getCreateParticipantFormSchema = memoByFields((fields) =>
  z.object({
    ...panelPersonFields(fields),
    pases_asignados: pasesAsignadosSchema,
    notas_internas: z.string(),
  }),
)

/** Estados que se pueden asignar desde el panel. */
export const editableParticipantStatusSchema = participantStatusSchema.exclude(['cancelado'])

export const MAX_AGE = 120

/**
 * Edad al editar, como texto. Solo se valida si el formulario la muestra (`puede_editar_edad`): de
 * 1 a 120. El mínimo de 14 para quien confirmó sin tutor lo responde el backend (400 en `edad`).
 */
function edadFieldSchema(editable: boolean) {
  if (!editable) return inactiveFieldSchema
  return z
    .string()
    .trim()
    .min(1, 'Ingresa la edad')
    .refine((value) => /^\d{1,3}$/.test(value) && Number(value) >= 1 && Number(value) <= MAX_AGE, {
      error: `La edad debe estar entre 1 y ${MAX_AGE}`,
    })
}

type ContactValues = Pick<Participant, 'correo' | 'telefono'>

interface IEditFormRules {
  fields: ParticipantFieldsConfig
  /** `puede_editar_edad` del participante. */
  ageEditable: boolean
  /** Contacto guardado de un invitado antiguo al que le falta el correo o el celular. */
  incompleteContact: ContactValues | null
}

/**
 * A un invitado antiguo sin correo o sin celular se le puede editar lo demás sin completarlos. Si se
 * toca alguno de los dos, ambos deben quedar con valor (la misma regla del backend).
 */
function requireContactIfChanged(saved: ContactValues, field: 'correo' | 'telefono') {
  return (data: { correo: string; telefono: string }) => {
    const changed =
      data.correo.trim() !== (saved.correo ?? '') || data.telefono.trim() !== (saved.telefono ?? '')
    return !changed || data[field].trim() !== ''
  }
}

const editParticipantFormSchemaFor = memoByFields(
  ({ fields, ageEditable, incompleteContact }: IEditFormRules) => {
    const optional = { active: true, required: false }
    const person = panelPersonFields(fields)
    const schema = z
      .object({
        ...person,
        ...(incompleteContact && {
          correo: correoFieldSchema(optional),
          telefono: telefonoFieldSchema(optional),
        }),
        pases_asignados: pasesAsignadosSchema,
        estado: editableParticipantStatusSchema,
        pases_confirmados: z
          .number({ error: 'Ingresa un número' })
          .int()
          .min(0, 'No puede ser negativo'),
        edad: edadFieldSchema(ageEditable),
        notas_internas: z.string(),
      })
      // Total = titular + pases extra
      .refine((data) => data.pases_confirmados <= data.pases_asignados + 1, {
        error: 'No puede superar los pases totales (titular + extra)',
        path: ['pases_confirmados'],
      })
    if (!incompleteContact) return schema
    return schema
      .refine(requireContactIfChanged(incompleteContact, 'correo'), {
        error: EMAIL_REQUIRED_MESSAGE,
        path: ['correo'],
      })
      .refine(requireContactIfChanged(incompleteContact, 'telefono'), {
        error: PHONE_REQUIRED_MESSAGE,
        path: ['telefono'],
      })
  },
)

/** Las reglas para editar a este invitado: su contacto guardado y si se le puede corregir la edad. */
export function getEditParticipantFormSchema(
  fields: ParticipantFieldsConfig,
  participant?: ContactValues & Pick<Participant, 'puede_editar_edad'>,
) {
  const { correo, telefono, puede_editar_edad } = participant ?? {}
  return editParticipantFormSchemaFor({
    fields,
    ageEditable: puede_editar_edad === true,
    incompleteContact: participant && !(correo && telefono) ? { correo, telefono } : null,
  })
}

/** Con la configuración por defecto (todo activo): solo exigen el correo y el celular. */
export const createParticipantFormSchema = getCreateParticipantFormSchema(
  DEFAULT_PARTICIPANT_FIELDS,
)
export const editParticipantFormSchema = getEditParticipantFormSchema(DEFAULT_PARTICIPANT_FIELDS)

// Exportación a Excel

/**
 * Columna que el usuario puede exportar. El backend ya las filtra por rol y por Ajustes, y puede
 * agregar más: `clave` es texto opaco.
 */
export const exportColumnSchema = z.object({
  clave: z.string(),
  /** Texto de la casilla. */
  etiqueta: z.string(),
  /** Encabezado en el Excel. */
  titulo: z.string(),
  /** Título de la sección que la agrupa. */
  grupo: z.string(),
  preseleccionada: z.boolean(),
})

export const exportColumnsSchema = z.object({ columnas: z.array(exportColumnSchema) })

/** A quiénes: todos o solo los que tienen datos faltantes. */
export const exportScopeSchema = z.enum(['todos', 'incompletos'])

export const exportFormSchema = z.object({
  alcance: exportScopeSchema,
  columnas: z.array(z.string()).min(1, 'Marca al menos una columna'),
})

// Importación desde Excel (mismo formato que la exportación)

/** Datos de una fila del Excel, como los devuelve el backend (los campos inactivos, en `null`). */
export const importRowDataSchema = z.object({
  dni: z.string().nullish(),
  /** Puede venir vacío (lo completa el invitado al confirmar). */
  nombres: z.string().nullish(),
  ap_paterno: z.string().nullish(),
  ap_materno: z.string().nullish(),
  correo: z.string().nullish(),
  telefono: z.string().nullish(),
  /** Pases extra tal como vinieron en el archivo ("" o "dos" incluidos). */
  pases_asignados: z.union([z.string(), z.number()]).nullish(),
})

export const importResultSchema = z.object({
  total: z.number(),
  importados: z.number(),
  ids_importados: z.array(z.number()),
  /** Ya registrados (mismo DNI, o mismo nombre y correo o celular): no se duplican. */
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

/**
 * Corrección de las filas que no se importaron: las mismas reglas que el registro manual (correo
 * y celular, y el formato de lo que se llene). Los pases extra no dependen de Ajustes.
 */
export const getImportFixFormSchema = memoByFields((fields) =>
  z.object({
    filas: z.array(
      z.object({
        fila: z.number(),
        ...panelPersonFields(fields),
        pases_asignados: pasesAsignadosTextSchema,
      }),
    ),
  }),
)

export const importFixFormSchema = getImportFixFormSchema(DEFAULT_PARTICIPANT_FIELDS)

// Pedir datos faltantes (POST /invitados/pedir-datos/)

export const requestMissingDataResultSchema = z.object({
  ...sendBatchShape,
  omitidos_sin_contacto: z.number().nullish(),
  /** Aún no responden, así que no se les pide nada todavía. */
  omitidos_sin_responder: z
    .number()
    .nullish()
    .transform((value) => value ?? 0),
  /** Venían en `invitado_ids` pero respondieron que no asistirán: no se les pide nada. */
  omitidos_no_asistiran: z
    .number()
    .nullish()
    .transform((value) => value ?? 0),
  /** Con la invitación cancelada: no se les envía. */
  omitidos_cancelados: z
    .number()
    .nullish()
    .transform((value) => value ?? 0),
  detalles: z
    .array(
      z.object({
        invitado_id: z.number(),
        nombre: z.string(),
        canal: z.string().nullish(),
        faltantes: z.array(z.string()).nullish(),
        resultado: emailOutcomeSchema.nullish(),
      }),
    )
    .nullish(),
})

// Inscripción desde el panel (GET /invitados/:id/inscripcion/, POST /invitados/:id/inscribir/)

/**
 * Lo que el formulario de inscripción debe mostrar. Las reglas las calcula el backend con la
 * configuración de Ajustes: el panel solo las refleja.
 */
export const enrollmentInfoSchema = z.object({
  /** Lo que el invitado ya tiene (`null` si está vacío o el campo está inactivo). */
  invitado: z.object({
    nombres: z.string().nullish(),
    ap_paterno: z.string().nullish(),
    ap_materno: z.string().nullish(),
  }),
  /** Campos que existen en el formulario. */
  campos: z.object({ ap_materno: z.boolean(), alergias: z.boolean(), mensaje: z.boolean() }),
  campos_obligatorios: z.object({ alergias: z.boolean(), mensaje: z.boolean() }),
  /** Obligatorios que tiene vacíos: se exigen. */
  datos_faltantes_si_asiste: z.array(z.string()),
  /** Activos, no obligatorios y vacíos: se ofrecen sin exigirlos. */
  datos_opcionales: z.array(z.string()),
  /** Edad mínima para inscribir desde el panel: un menor confirma en su invitación, con su tutor. */
  edad_minima: z.number(),
  inscripcion_registrada: z.boolean().nullish(),
  puede_inscribir: z.boolean().nullish(),
})

export const MAX_ALLERGIES_LENGTH = 120
export const MAX_MESSAGE_LENGTH = 150

/** `off`: el campo no se pide (inactivo, o el invitado ya tiene el dato). */
export type EnrollmentFieldRule = 'required' | 'optional' | 'off'

export interface IEnrollmentRules {
  nombres: EnrollmentFieldRule
  ap_paterno: EnrollmentFieldRule
  ap_materno: EnrollmentFieldRule
  dni: EnrollmentFieldRule
  alergias: EnrollmentFieldRule
  mensaje: EnrollmentFieldRule
  /** `edad_minima` de la respuesta del backend. */
  minAge: number
}

/** A quien no llega a la edad mínima se le explica qué hacer (mismo texto que el 400 del backend). */
export const underAgeMessage = (minAge: number) =>
  `Los menores de ${minAge} años no se pueden inscribir desde el panel: deben confirmar desde su invitación, con la autorización de su madre, padre o tutor.`

/**
 * Formulario de inscripción según las reglas que devolvió el backend. Todo se valida en un solo
 * `superRefine` para marcar todos los campos a la vez.
 */
export const getEnrollmentFormSchema = memoByFields((rules: IEnrollmentRules) =>
  z
    .object({
      nombres: z.string().trim(),
      ap_paterno: z.string().trim(),
      ap_materno: z.string().trim(),
      dni: z.string().trim(),
      edad: z.string().trim(),
      alergias: z.string().trim(),
      mensaje: z.string().trim(),
      /** Declaración del anfitrión: el invitado autorizó el tratamiento de sus datos. */
      consentimiento: z.boolean(),
    })
    .superRefine((data, ctx) => {
      const fail = (path: keyof typeof data, message: string) =>
        ctx.addIssue({ code: 'custom', path: [path], message, input: data[path] })
      type TextField = Exclude<keyof IEnrollmentRules, 'dni' | 'minAge'>
      /** Obligatorio vacío o más largo que `max`. */
      const text = (path: TextField, max: number, requiredMessage: string) => {
        if (rules[path] === 'off') return
        if (rules[path] === 'required' && !data[path]) fail(path, requiredMessage)
        else if (data[path].length > max) fail(path, `Máximo ${max} caracteres`)
      }

      text('nombres', 60, 'Los nombres son obligatorios')
      text('ap_paterno', 40, 'El apellido paterno es obligatorio')
      text('ap_materno', 40, 'El apellido materno es obligatorio')
      text(
        'alergias',
        MAX_ALLERGIES_LENGTH,
        'Indica sus alergias o restricciones ("Ninguna" si no tiene)',
      )
      text('mensaje', MAX_MESSAGE_LENGTH, 'Escribe sus palabras para la quinceañera')

      if (rules.dni !== 'off') {
        if (rules.dni === 'required' && !data.dni) fail('dni', 'El DNI es obligatorio')
        else if (data.dni && !DNI_REGEX.test(data.dni)) fail('dni', 'El DNI debe tener 8 dígitos')
      }

      const age = /^\d{1,3}$/.test(data.edad) ? Number(data.edad) : null
      if (!data.edad) fail('edad', 'Ingresa la edad')
      else if (age === null || age < 1 || age > MAX_AGE) {
        fail('edad', `La edad debe estar entre 1 y ${MAX_AGE}`)
      } else if (age < rules.minAge) fail('edad', underAgeMessage(rules.minAge))

      if (!data.consentimiento) {
        fail('consentimiento', 'Marca la casilla para registrar la inscripción')
      }
    }),
)

/**
 * `null`: no se intentó enviar (no se pidió, el invitado no tiene ese medio de contacto o su
 * invitación está anulada). `enviada: false`: se intentó y falló; la inscripción quedó hecha.
 */
export const enrollmentConfirmationSchema = z.object({
  canal: z.string().nullish(),
  enviada: z.boolean(),
  /** Por qué no salió. Puede ser `null` aunque falle: si salió lo dice `enviada`. */
  code: z.union([z.string(), z.number()]).nullish(),
  /** No se sabe si llegó. */
  dudoso: z.boolean().nullish(),
})

export const enrollResultSchema = z.object({
  invitado: participantSchema,
  confirmacion: enrollmentConfirmationSchema.nullish(),
})

// Historial de respuestas (GET /invitados/:id/respuestas/)

/** Una respuesta del invitado. Alergias y mensaje llegan en `null` si están inactivos en Ajustes. */
export const participantResponseSchema = z.object({
  id: z.number(),
  asistencia: z.enum(['si', 'no']),
  edad: z.number().nullish(),
  alergias: z.string().nullish(),
  mensaje: z.string().nullish(),
  /** `on`: autoriza el titular; `tutor`: su tutor (con nombre, DNI y parentesco); `''`: nadie. */
  consentimiento: z.string().nullish(),
  tutor_parentesco: z.string().nullish(),
  tutor_nombre: z.string().nullish(),
  tutor_dni: z.string().nullish(),
  /** Canal con el que el invitado verificó su código, o `panel` si la registró el anfitrión. */
  verificado_por: z.string().nullish(),
  /** Usuario del panel que registró la inscripción (`null` si respondió el invitado). */
  registrado_por: z.string().nullish(),
  /** Canal por el que se le envió la confirmación y si llegó a enviarse. */
  canal_confirmacion: z.string().nullish(),
  confirmacion_enviada: z.boolean().nullish(),
  creado_en: z.string(),
  vigente: z.boolean(),
})

/** De la más reciente a la más antigua. */
export const participantResponseListSchema = z.array(participantResponseSchema)

// Requests

/** Apellido materno y DNI no se envían si están inactivos en Ajustes (`omitInactiveFields`). */
type InactiveOmitted<T> = Omit<T, 'ap_materno' | 'dni'> &
  Partial<Pick<T, ('ap_materno' & keyof T) | ('dni' & keyof T)>>

export type CreateParticipantRequest = InactiveOmitted<z.infer<typeof createParticipantFormSchema>>
/** `edad` va como número y solo si se corrigió (el backend la cambia en la respuesta vigente). */
export type UpdateParticipantRequest = Partial<
  Omit<z.infer<typeof editParticipantFormSchema>, 'edad'> & { edad: number }
>

export type ParticipantStatus = z.infer<typeof participantStatusSchema>
export type EditableParticipantStatus = z.infer<typeof editableParticipantStatusSchema>
export type DeliveryStatus = z.infer<typeof deliveryStatusSchema>
export type LastDelivery = z.infer<typeof lastDeliverySchema>
export type ParticipantTable = z.infer<typeof participantTableSchema>
export type ParticipantPass = z.infer<typeof participantPassSchema>
export type Participant = z.infer<typeof participantSchema>
export type ParticipantResponse = z.infer<typeof participantResponseSchema>
export type EnrollmentInfo = z.infer<typeof enrollmentInfoSchema>
export type EnrollmentFormValues = z.infer<ReturnType<typeof getEnrollmentFormSchema>>
export type EnrollmentConfirmation = z.infer<typeof enrollmentConfirmationSchema>
export type EnrollResult = z.infer<typeof enrollResultSchema>
/** Los textos van como texto (también `edad`), igual que en la invitación pública. */
export interface IEnrollRequest {
  edad: string
  nombres?: string
  ap_paterno?: string
  ap_materno?: string
  dni?: string
  alergias?: string
  mensaje?: string
  /** Siempre `on`: desde el panel no se inscribe a menores (irían con la autorización del tutor). */
  consentimiento: 'on'
  /** Le envía por correo la confirmación de su asistencia. */
  avisar?: boolean
}
export type ManualInvitation = z.infer<typeof manualInvitationSchema>
export type PossibleDuplicate = z.infer<typeof possibleDuplicateSchema>['duplicados'][number]
export type SendInvitationResult = z.infer<typeof sendInvitationResultSchema>
export type NoticeFormValues = z.infer<typeof noticeFormSchema>
export type NoticeResult = z.infer<typeof noticeResultSchema>
export type CancelInvitationResult = z.infer<typeof cancelInvitationResultSchema>
export type DeleteManyResult = z.infer<typeof deleteManyResultSchema>
export type CreateParticipantFormValues = z.infer<typeof createParticipantFormSchema>
export type EditParticipantFormValues = z.infer<typeof editParticipantFormSchema>
export type ExportColumn = z.infer<typeof exportColumnSchema>
export type ExportFormValues = z.infer<typeof exportFormSchema>
export interface IExportRequest {
  /** Claves del catálogo. */
  columns: string[]
  onlyIncomplete: boolean
  /** Solo los de este estado. Sin él, todos. */
  status?: ParticipantStatus
}
export type ImportRowData = z.infer<typeof importRowDataSchema>
export type ImportResult = z.infer<typeof importResultSchema>
export type ImportFixFormValues = z.infer<typeof importFixFormSchema>
export type ImportFixRow = InactiveOmitted<ImportFixFormValues['filas'][number]>
export type RequestMissingDataResult = z.infer<typeof requestMissingDataResultSchema>
export interface IRequestMissingDataRequest {
  /** Sin ids: todos los participantes con datos faltantes. */
  invitado_ids?: number[]
  /** Omite a quienes ya se les pidieron esos mismos datos. */
  omitir_enviados?: boolean
  /** Identifica el envío: repetir la petición con la misma no lo duplica. */
  clave?: string
}
