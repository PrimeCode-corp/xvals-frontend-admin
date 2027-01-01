import { z } from 'zod'

import { participantStatusSchema } from './participants.schemas'

/**
 * Correo de cancelación que recibió al eliminarlo: `enviado`, `dudoso` (pudo llegar) o `pendiente`
 * (espera en un envío sin terminar). `null`: no salió, falló o después se le volvió a invitar.
 */
export const cancellationNoticeSchema = z.enum(['enviado', 'dudoso', 'pendiente']).nullable()

export const deletedParticipantSchema = z
  .object({
    id: z.number(),
    nombre_completo: z.string(),
    correo: z.string().nullish(),
    telefono: z.string().nullish(),
    tipo_doc: z.string().nullish(),
    /** No llega si el campo está inactivo en Ajustes. */
    documento: z.string().nullish(),
    estado: participantStatusSchema,
    /** `false`: el enlace de su invitación está anulado. */
    activa: z.boolean(),
    pases_asignados: z.number(),
    eliminado_en: z.string().nullable(),
    eliminado_por: z.object({ id: z.coerce.string(), name: z.string() }).nullable(),
    /** `desconocido`: se eliminó antes de que se guardara quién lo hizo. */
    eliminado_por_tipo: z.enum(['usuario', 'aplicacion', 'desconocido']),
    /** Número de la mesa que tenía. `null`: no tenía o no se guardó. */
    mesa_anterior: z.number().nullable(),
    aviso_cancelacion: cancellationNoticeSchema,
    /** Se le retiraron los datos personales. Con un backend anterior no llega. */
    anonimizado: z.boolean().default(false),
    /** Referencia corta para soporte: la misma que tenía en la lista. Con un backend anterior no llega. */
    referencia: z.string().default(''),
  })
  .transform((p) => ({
    ...p,
    /** Como en la lista de participantes: sin nombre, se le identifica por su contacto. */
    nombre_visible:
      p.nombre_completo.trim() ||
      ['Sin nombre', p.telefono || p.correo].filter(Boolean).join(' · '),
  }))

export const deletedParticipantListSchema = z.object({
  /** Todos los eliminados, aunque no quepan en la lista. */
  total: z.number(),
  invitados: z.array(deletedParticipantSchema),
})

export const restoredParticipantSchema = z.object({
  id: z.number(),
  nombre_completo: z.string(),
  estado: participantStatusSchema,
  mesa_anterior: z.number().nullable(),
  aviso_cancelacion: cancellationNoticeSchema,
  /**
   * Envíos sin terminar que lo incluyen (`invitacion`, `pedir_datos`, `avisar_datos`): si alguien los
   * continúa, le sale ese correo.
   */
  envios_pendientes: z.array(z.string()).default([]),
})

export const POSSIBLE_DUPLICATE = 'posible_duplicado'

export const notRestoredSchema = z.object({
  id: z.number(),
  nombre_completo: z.string().nullable(),
  /** `posible_duplicado`, `no_eliminado` o `no_encontrado`. Uno nuevo se explica con su `error`. */
  motivo: z.string(),
  error: z.string(),
  duplicados: z.array(
    z.object({ id: z.number(), nombre: z.string(), coincide: z.enum(['datos', 'documento']) }),
  ),
})

export const restoreResultSchema = z.object({
  restaurados: z.array(restoredParticipantSchema),
  no_restaurados: z.array(notRestoredSchema),
})

export type CancellationNotice = z.infer<typeof cancellationNoticeSchema>
export type DeletedParticipant = z.infer<typeof deletedParticipantSchema>
export type DeletedParticipantList = z.infer<typeof deletedParticipantListSchema>
export type NotRestored = z.infer<typeof notRestoredSchema>
export type RestoreResult = z.infer<typeof restoreResultSchema>
