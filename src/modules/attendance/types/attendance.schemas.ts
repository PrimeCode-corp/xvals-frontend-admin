import { z } from 'zod'

import { participantStatusSchema } from '@/modules/participants'

/** Un invitado en la puerta: si ya ingresó y con cuántos de sus pases extra. */
export const attendanceGuestSchema = z
  .object({
    id: z.number(),
    nombre_completo: z.string(),
    telefono: z.string().nullish(),
    estado: participantStatusSchema,
    /** Solo ingresa quien está confirmado. */
    puede_ingresar: z.boolean(),
    /** Pases extra que tiene (acompañantes), sin contar el suyo. */
    pases_extra: z.number(),
    mesa: z.object({ id: z.number(), numero: z.number(), nombre: z.string().nullish() }).nullable(),
    /** Cuándo ingresó el invitado; `null` si aún no llega. */
    ingreso_en: z.string().nullable(),
    /** Cuántos de sus pases extra ya ingresaron. */
    extras_ingresados: z.number(),
    /** Se le retiraron los datos personales. Con un backend anterior no llega. */
    anonimizado: z.boolean().default(false),
    /** Referencia corta para soporte. Con un backend anterior no llega. */
    referencia: z.string().default(''),
  })
  .transform((guest) => ({
    ...guest,
    /** Nombre para mostrar: sin nombre registrado se identifica por su celular. */
    nombre_visible:
      guest.nombre_completo.trim() || ['Sin nombre', guest.telefono].filter(Boolean).join(' · '),
  }))

/** Personas = el invitado + sus pases extra. Se espera a los confirmados. */
export const attendanceSummarySchema = z.object({
  invitados: z.number(),
  invitados_ingresados: z.number(),
  personas: z.number(),
  personas_ingresadas: z.number(),
})

export const attendanceSchema = z.object({
  resumen: attendanceSummarySchema,
  invitados: z.array(attendanceGuestSchema),
})

export type AttendanceGuest = z.infer<typeof attendanceGuestSchema>
export type AttendanceSummary = z.infer<typeof attendanceSummarySchema>
export type Attendance = z.infer<typeof attendanceSchema>

export interface ISetEntryRequest {
  id: number
  /** `true` registra el ingreso; `false` lo deshace (también el de sus pases extra). */
  entered: boolean
  /** Cuántos de sus pases extra ingresan. Sin enviarlo, se quedan los que ya tenía. */
  extras?: number
}
