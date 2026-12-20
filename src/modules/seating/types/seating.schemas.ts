import { z } from 'zod'

// Respuestas de la API

/** Mesa del evento. Cada invitado ocupa un asiento: los pases extra no cuentan. */
export const seatingTableSchema = z.object({
  id: z.number(),
  numero: z.number(),
  nombre: z.string(),
  /** Asientos de la mesa. */
  capacidad: z.number(),
  /** Invitados sentados (sin pases extra). */
  ocupados: z.number(),
  disponibles: z.number(),
  /** Cuántos de los sentados confirmaron que asistirán. */
  confirmados: z.number(),
})

export const seatingTableListSchema = z.array(seatingTableSchema)

/** `POST /mesas/asignar/`: `mesa` es `null` cuando se les quitó la mesa. */
export const assignResultSchema = z.object({
  mesa: z.number().nullable(),
  /** Cambiaron de mesa en esta llamada. */
  asignados: z.number(),
  /** De esos, los que venían de otra mesa. */
  movidos: z.number(),
  sin_cambio: z.number(),
})

export const deleteTableResultSchema = z.object({
  /** Invitados que quedaron sin mesa. */
  liberados: z.number(),
})

// Formulario

export const MAX_TABLE_NUMBER = 9999
export const MAX_TABLE_CAPACITY = 500
export const MAX_TABLE_NAME_LENGTH = 60
export const DEFAULT_TABLE_CAPACITY = 10

const NUMBER_MESSAGE = `Indica un número de mesa entre 1 y ${MAX_TABLE_NUMBER}.`
const CAPACITY_MESSAGE = `Indica una capacidad entre 1 y ${MAX_TABLE_CAPACITY}.`

export const tableFormSchema = z.object({
  numero: z
    .number({ error: NUMBER_MESSAGE })
    .int(NUMBER_MESSAGE)
    .min(1, NUMBER_MESSAGE)
    .max(MAX_TABLE_NUMBER, NUMBER_MESSAGE),
  nombre: z
    .string()
    .trim()
    .max(MAX_TABLE_NAME_LENGTH, `Máximo ${MAX_TABLE_NAME_LENGTH} caracteres.`),
  capacidad: z
    .number({ error: CAPACITY_MESSAGE })
    .int(CAPACITY_MESSAGE)
    .min(1, CAPACITY_MESSAGE)
    .max(MAX_TABLE_CAPACITY, CAPACITY_MESSAGE),
})

// Tipos

export type SeatingTable = z.infer<typeof seatingTableSchema>
export type AssignResult = z.infer<typeof assignResultSchema>
export type TableFormValues = z.infer<typeof tableFormSchema>

export interface IUpdateTableRequest {
  id: number
  changes: Partial<TableFormValues>
}

export interface IAssignRequest {
  /** Mesa de destino; `null` les quita la mesa. */
  tableId: number | null
  participantIds: number[]
}
