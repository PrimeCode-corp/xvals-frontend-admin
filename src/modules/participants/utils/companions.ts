import { z } from 'zod'

import { getErrorResponseData, parseApiError, parseFieldErrors } from '@/shared/api-client'
import { countLabel } from '@/shared/utils/count-label'

import type { CompanionPayload, ICompanionRow } from '../types/companions.schemas'
import type { Participant, ParticipantPass } from '../types/participants.schemas'

/** Un acompañante guardado: con un backend anterior no trae `id` y no se puede editar. */
export type SavedCompanion = ParticipantPass & { id: number }

const FIELDS = ['nombres', 'apellidos', 'dni', 'fecha_nacimiento'] as const

const isSavedCompanion = (pass: ParticipantPass): pass is SavedCompanion =>
  !pass.es_titular && pass.id != null

export const savedCompanions = ({ pases }: Participant): SavedCompanion[] =>
  (pases ?? []).filter(isSavedCompanion)

/** Hay dónde anotarlos (pases extra) o alguno que corregir. Con los datos retirados, no. */
export const canEditCompanions = (participant: Participant): boolean =>
  !participant.anonimizado &&
  participant.estado !== 'cancelado' &&
  (participant.pases_asignados > 0 || savedCompanions(participant).length > 0)

/** Los que se borran al limpiar la respuesta o volver a un "No asistirá": los que no tienen ingreso. */
export const countErasableCompanions = ({ pases }: Participant): number =>
  (pases ?? []).filter((pass) => !pass.es_titular && !pass.ingreso_en).length

/** "Se borrarán los datos de sus 2 acompañantes." Con uno con ingreso, solo cuenta a los demás. */
export function erasedCompanionsText(count: number): string {
  return `Se ${count === 1 ? 'borrará' : 'borrarán'} ${countLabel(count, 'acompañante', 'acompañantes')} con sus datos.`
}

/** Antiguo: solo se guardó su nombre completo, sin separar nombres y apellidos. */
export const hasUnsplitName = (pass: ParticipantPass): boolean =>
  pass.nombres == null && pass.apellidos == null && !!pass.nombre_completo

const toRow = (pass: SavedCompanion): ICompanionRow => ({
  companionId: pass.id,
  nombres: pass.nombres ?? '',
  apellidos: pass.apellidos ?? '',
  dni: pass.dni ?? '',
  fecha_nacimiento: pass.fecha_nacimiento ?? '',
})

export const emptyRow = (): ICompanionRow => ({
  companionId: null,
  nombres: '',
  apellidos: '',
  dni: '',
  fecha_nacimiento: '',
})

export const isBlankRow = (row: ICompanionRow): boolean => FIELDS.every((field) => !row[field])

/** Completa con bloques vacíos hasta uno por pase extra. */
function padRows(rows: ICompanionRow[], capacity: number): ICompanionRow[] {
  const missing = Math.max(0, capacity - rows.length)
  return [...rows, ...Array.from({ length: missing }, emptyRow)]
}

export const toRows = (saved: SavedCompanion[], capacity: number): ICompanionRow[] =>
  padRows(saved.map(toRow), capacity)

const changedFields = (row: ICompanionRow, saved: SavedCompanion) => {
  const before = toRow(saved)
  return FIELDS.filter((field) => row[field] !== before[field].trim())
}

export interface ICompanionsRequest {
  payload: CompanionPayload[]
  /** Posición en el formulario de cada elemento enviado: los errores llegan en ese orden. */
  rowIndexes: number[]
  hasChanges: boolean
}

/**
 * La lista que queda. De los guardados solo va lo que cambió: así no se altera a los antiguos, que
 * solo tienen nombre completo. Los bloques nuevos sin datos no se envían.
 */
export function buildCompanionsRequest(
  rows: ICompanionRow[],
  saved: SavedCompanion[],
): ICompanionsRequest {
  const savedById = new Map(saved.map((pass) => [pass.id, pass]))
  const payload: CompanionPayload[] = []
  const rowIndexes: number[] = []
  let hasChanges = false

  rows.forEach((row, index) => {
    const before = row.companionId === null ? undefined : savedById.get(row.companionId)
    if (!before) {
      if (isBlankRow(row)) return
      const filled = FIELDS.filter((field) => row[field]).map((field) => [field, row[field]])
      payload.push(Object.fromEntries(filled) as CompanionPayload)
      hasChanges = true
    } else {
      const changed = new Set<(typeof FIELDS)[number]>(changedFields(row, before))
      // Para separar un nombre antiguo hay que mandar los dos, aunque uno vaya vacío
      if (hasUnsplitName(before) && (changed.has('nombres') || changed.has('apellidos'))) {
        changed.add('nombres').add('apellidos')
      }
      const values = Object.fromEntries([...changed].map((field) => [field, row[field]]))
      payload.push({ id: before.id, ...values } as CompanionPayload)
      if (changed.size > 0) hasChanges = true
    }
    rowIndexes.push(index)
  })

  const kept = payload.filter(({ id }) => id !== undefined).length
  return { payload, rowIndexes, hasChanges: hasChanges || kept < saved.length }
}

/**
 * Pasa lo escrito a la lista actual del servidor, que otra persona cambió. Manda lo escrito; a quien
 * ya no existe se le conserva como nuevo solo si se había escrito algo en su bloque.
 */
export function mergeRows(
  rows: ICompanionRow[],
  saved: SavedCompanion[],
  latest: SavedCompanion[],
  capacity: number,
): ICompanionRow[] {
  const savedById = new Map(saved.map((pass) => [pass.id, pass]))
  const latestById = new Map(latest.map((pass) => [pass.id, pass]))
  const keptIds = new Set(rows.map(({ companionId }) => companionId))

  const merged = rows.flatMap((row): ICompanionRow[] => {
    if (isBlankRow(row) && row.companionId === null) return []
    const before = row.companionId === null ? undefined : savedById.get(row.companionId)
    if (!before) return [row]
    const changed = changedFields(row, before)
    const current = latestById.get(before.id)
    if (!current) {
      if (changed.length === 0 || isBlankRow(row)) return []
      // El nombre de uno antiguo no está en los campos: sin esto se volvería a crear sin nombre
      const keepsName = hasUnsplitName(before) && !row.nombres && !row.apellidos
      const nombres = keepsName ? (before.nombre_completo ?? '') : row.nombres
      return [{ ...row, nombres, companionId: null }]
    }
    const typed = Object.fromEntries(changed.map((field) => [field, row[field]]))
    return [{ ...toRow(current), ...typed }]
  })
  // Los que añadió otra persona, y los que se iban a quitar pero ya tienen un ingreso
  const missing = latest.filter(
    (pass) => !keptIds.has(pass.id) && (!savedById.has(pass.id) || pass.ingreso_en),
  )
  return padRows([...merged, ...missing.map(toRow)], capacity)
}

/** DNI que aparecen más de una vez en el grupo (con el del titular). Solo se advierte. */
export function repeatedDnis(rows: ICompanionRow[], holderDni?: string | null): string[] {
  const all = [holderDni, ...rows.map(({ dni }) => dni)].map((dni) => dni?.trim()).filter(Boolean)
  return [...new Set(all.filter((dni, index) => all.indexOf(dni) !== index))] as string[]
}

/** La lista del servidor ya no es la que se está editando: hay que actualizarla. */
const OUTDATED_MESSAGES: Record<string, string> = {
  acompanante_no_encontrado: 'Alguien quitó a un acompañante mientras editabas.',
  ingreso_registrado: 'Un pase que ibas a quitar ya tiene un ingreso registrado.',
  excede_pases: 'Hay más acompañantes que pases extra.',
}

export const outdatedMessage = (error: unknown): string | null =>
  OUTDATED_MESSAGES[parseApiError(error)?.motivo ?? ''] ?? null

const rowErrorsSchema = z.object({
  errores: z.object({ acompanantes: z.array(z.unknown()) }),
})

export interface ICompanionFieldError {
  rowIndex: number
  field: (typeof FIELDS)[number] | null
  message: string
}

/** Errores del 400, llevados a la fila del formulario. `field: null` si no es uno de los campos. */
export function companionErrors(error: unknown, rowIndexes: number[]): ICompanionFieldError[] {
  const parsed = rowErrorsSchema.safeParse(getErrorResponseData(error))
  if (!parsed.success) return []
  return parsed.data.errores.acompanantes.flatMap((row, index) => {
    const rowIndex = rowIndexes[index]
    if (rowIndex === undefined) return []
    return Object.entries(parseFieldErrors(row)).map(([key, message]) => ({
      rowIndex,
      field: FIELDS.find((field) => field === key) ?? null,
      message,
    }))
  })
}
