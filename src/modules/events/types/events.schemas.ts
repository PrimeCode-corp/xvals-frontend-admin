import { z } from 'zod'

export const MAX_EVENT_NAME_LENGTH = 150
const MAX_VENUE_LENGTH = 150
const MAX_ADDRESS_LENGTH = 255
const MAX_MAPS_URL_LENGTH = 500
const MAX_DRESS_CODE_LENGTH = 150

export const MAX_UNLINK_TEXT_LENGTH = 500

const tooLong = (max: number) => `Usa como máximo ${max} caracteres`

// Respuestas de la API (los campos extra se ignoran)

/** `finalizado` se muestra como "Archivado": se pone y se quita a mano. */
export const eventStatusSchema = z.enum(['activo', 'finalizado'])

/**
 * Qué puede hacer en ese evento el usuario con sesión: lo calcula el backend. Un permiso que no
 * llega (backend anterior) no está concedido.
 */
export const eventPermissionsSchema = z.object({
  /** Sus datos, archivarlo y reabrirlo. */
  editar: z.boolean().default(false),
  eliminar: z.boolean().default(false),
  /** Cambiar los ajustes (leerlos siempre se puede). */
  configurar: z.boolean().default(false),
  gestionar_invitados: z.boolean().default(false),
  /** Ver a los invitados eliminados y restaurarlos. */
  restaurar_invitados: z.boolean().default(false),
  gestionar_mesas: z.boolean().default(false),
  registrar_asistencia: z.boolean().default(false),
  exportar: z.boolean().default(false),
  ver_envios: z.boolean().default(false),
  enviar: z.boolean().default(false),
  /** Invitar a mano desde el WhatsApp de quien opera el panel (no pasa por `enviar`). */
  invitar_manual: z.boolean().default(false),
  /** También `false` cuando el chat está apagado para todo el panel. */
  chat: z.boolean().default(false),
  asistente: z.boolean().default(false),
  asignar_planner: z.boolean().default(false),
  asignar_anfitrion: z.boolean().default(false),
  desvincular_anfitrion: z.boolean().default(false),
  /** Elegir si lo conserva el planner o el anfitrión (`false` si no tiene a los dos). */
  desvincular: z.boolean().default(false),
  /** Al desvincular, dejárselo al planner: no si lo pidió el anfitrión, que entonces lo conserva. */
  conservar_planner: z.boolean().default(false),
  /** Dar de alta a su anfitrión (`false` si ya tiene uno). */
  crear_anfitrion: z.boolean().default(false),
  /** Los tres dependen del estado de la solicitud: dicen qué se puede hacer con ella ahora. */
  solicitar_desvinculacion: z.boolean().default(false),
  reportar_desvinculacion: z.boolean().default(false),
  rechazar_desvinculacion: z.boolean().default(false),
  /** Publicar o retirar su invitación web. */
  gestionar_invitacion_web: z.boolean().default(false),
  /** Ver, generar, rotar y revocar la credencial que usa su tarjeta. */
  gestionar_credencial: z.boolean().default(false),
})

/** Si su tarjeta está en el sitio de invitaciones. Lo cambia a mano el equipo de XVals. */
export const webInvitationStatusSchema = z.enum(['sin_tarjeta', 'publicada', 'retirada'])

/** Lo que pidió el anfitrión para separarse de su planner. `null` si no hay o ya se atendió. */
export const unlinkRequestSchema = z.object({
  id: z.number().int().positive(),
  estado: z.enum(['pendiente', 'rechazada', 'reportada']),
  motivo: z.string().nullish(),
  /** La del planner. */
  respuesta: z.string().nullish(),
  /** `null` para el planner: no ve qué se reportó. */
  reporte: z.string().nullish(),
  /** La de los administradores. */
  respuesta_equipo: z.string().nullish(),
  creado_en: z.string(),
  /** De la última respuesta. */
  respondida_en: z.string().nullish(),
  /** Se conserva si después los administradores la rechazan. */
  reportada_en: z.string().nullish(),
})

const eventPersonSchema = z.object({ id: z.coerce.string(), name: z.string() })

export const eventSchema = z.object({
  id: z.number().int().positive(),
  /** Identificador público, el que llevan los enlaces nuevos de sus invitados. */
  uuid_publico: z.string().nullish(),
  nombre_quinceanera: z.string(),
  /** `YYYY-MM-DD`. */
  fecha: z.string().nullable(),
  /** `HH:MM:SS`. */
  hora: z.string().nullable(),
  zona_horaria: z.string(),
  lugar_nombre: z.string(),
  lugar_direccion: z.string(),
  lugar_maps_url: z.string(),
  codigo_vestimenta: z.string(),
  estado: eventStatusSchema,
  planner: eventPersonSchema.nullable(),
  anfitrion: eventPersonSchema.nullable(),
  /** Sin eliminados ni cancelados, como en `/status/`. */
  total_invitados: z.number().int().nonnegative(),
  /** Pasó la fecha: los enlaces de los invitados ya no abren. No depende de `estado`. */
  invitacion_expirada: z.boolean().default(false),
  /** Ausente (backend anterior): sin tarjeta. */
  invitacion_web: webInvitationStatusSchema
    .nullish()
    .transform((status) => status ?? 'sin_tarjeta'),
  /** `token`: sus enlaces ya tienen un sitio propio, así que abren aunque no tenga tarjeta. */
  formato_enlace: z.string().nullish(),
  /**
   * `false`: sus enlaces no abren (tarjeta sin publicar o retirada) y el backend no deja invitar.
   * Ausente: disponibles.
   */
  enlace_disponible: z
    .boolean()
    .nullish()
    .transform((available) => available ?? true),
  permisos: eventPermissionsSchema
    .nullish()
    .transform((permissions) => permissions ?? eventPermissionsSchema.parse({})),
  solicitud_desvinculacion: unlinkRequestSchema.nullish().transform((request) => request ?? null),
  creado_en: z.string(),
  actualizado_en: z.string(),
})

export const eventListSchema = z.array(eventSchema)

/** Evento eliminado que el equipo de XVals puede restaurar. */
export const deletedEventSchema = z.object({
  id: z.number().int().positive(),
  nombre_quinceanera: z.string(),
  fecha: z.string().nullable(),
  estado: eventStatusSchema,
  total_invitados: z.number().int().nonnegative(),
  planner: eventPersonSchema.nullable(),
  anfitrion: eventPersonSchema.nullable(),
  eliminado_en: z.string(),
  eliminado_por: eventPersonSchema.nullable(),
})

export const deletedEventListSchema = z.array(deletedEventSchema)

/** Quién se queda con un quinceaños que tenían un planner y un anfitrión. */
export const eventKeeperSchema = z.enum(['planner', 'anfitrion'])

export const unlinkResultSchema = z.object({
  conserva: eventKeeperSchema,
  /** `null`: quien lo pidió ya no lo ve (el planner que lo entregó). */
  evento: eventSchema.nullable(),
})

// Formularios

export const unlinkFormSchema = z.object({
  /** Vacío: aún sin elegir. */
  conserva: z.union([eventKeeperSchema, z.literal('')]),
})

/** Motivo de la solicitud, reporte o respuesta: solo la respuesta es obligatoria. */
export const getUnlinkTextFormSchema = (required: boolean) =>
  z.object({
    texto: z
      .string()
      .trim()
      .min(required ? 1 : 0, 'Escribe por qué la rechazas')
      .max(MAX_UNLINK_TEXT_LENGTH, tooLong(MAX_UNLINK_TEXT_LENGTH)),
  })

/** Responsables del evento: id del usuario, o vacío para ninguno. */
export const eventPeopleFormSchema = z.object({ planner_id: z.string(), anfitrion_id: z.string() })

const normalizeName = (text: string) => text.trim().replace(/\s+/g, ' ').toLocaleLowerCase('es-PE')

/** Confirmar el borrado escribiendo el nombre (sin distinguir mayúsculas ni espacios de más). */
export const getDeleteEventFormSchema = (name: string) =>
  z.object({
    nombre: z.string().refine((value) => normalizeName(value) === normalizeName(name), {
      error: 'El nombre no coincide',
    }),
  })

export const eventFormSchema = z.object({
  nombre_quinceanera: z
    .string()
    .trim()
    .min(1, 'Ingresa el nombre de la quinceañera')
    .max(MAX_EVENT_NAME_LENGTH, tooLong(MAX_EVENT_NAME_LENGTH)),
  fecha: z.union([z.iso.date({ error: 'Ingresa una fecha válida' }), z.literal('')]),
  hora: z.union([
    z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Ingresa una hora válida'),
    z.literal(''),
  ]),
  zona_horaria: z.string().min(1, 'Elige la zona horaria'),
  lugar_nombre: z.string().trim().max(MAX_VENUE_LENGTH, tooLong(MAX_VENUE_LENGTH)),
  lugar_direccion: z.string().trim().max(MAX_ADDRESS_LENGTH, tooLong(MAX_ADDRESS_LENGTH)),
  lugar_maps_url: z.union([
    z.literal(''),
    z
      .url({ protocol: /^https?$/, error: 'Ingresa un enlace que empiece con https://' })
      .max(MAX_MAPS_URL_LENGTH, tooLong(MAX_MAPS_URL_LENGTH)),
  ]),
  codigo_vestimenta: z.string().trim().max(MAX_DRESS_CODE_LENGTH, tooLong(MAX_DRESS_CODE_LENGTH)),
})

export type EventKeeper = z.infer<typeof eventKeeperSchema>
export type UnlinkResult = z.infer<typeof unlinkResultSchema>
export type UnlinkFormValues = z.infer<typeof unlinkFormSchema>
export type UnlinkRequest = z.infer<typeof unlinkRequestSchema>
export type UnlinkTextFormValues = z.infer<ReturnType<typeof getUnlinkTextFormSchema>>
export type WebInvitationStatus = z.infer<typeof webInvitationStatusSchema>
export type EventStatus = z.infer<typeof eventStatusSchema>
export type QuinceEvent = z.infer<typeof eventSchema>
export type EventPermissions = z.infer<typeof eventPermissionsSchema>
export type DeletedEvent = z.infer<typeof deletedEventSchema>
export type DeleteEventFormValues = z.infer<ReturnType<typeof getDeleteEventFormSchema>>
export type EventPeopleFormValues = z.infer<typeof eventPeopleFormSchema>
export type EventFormValues = z.infer<typeof eventFormSchema>

/** Alta: lo que falta (fecha, hora) va en `null`. */
export type CreateEventRequest = Omit<EventFormValues, 'fecha' | 'hora'> & {
  fecha: string | null
  hora: string | null
}

export type UpdateEventRequest = Partial<
  CreateEventRequest & {
    estado: EventStatus
    planner_id: string | null
    anfitrion_id: string | null
  }
>

/** Sin un campo, vuelve con quien tenía; `null`, sin nadie. */
export type RestoreEventRequest = Pick<UpdateEventRequest, 'planner_id' | 'anfitrion_id'>

/** Evento de una petición. `null`: fuera de un evento, el backend usa el único visible. */
export type EventId = number | null
