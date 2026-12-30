import { z } from 'zod'

import { DNI_REGEX, type ParticipantPass } from './participants.schemas'

/** Un acompañante en el formulario. Todos sus datos son opcionales. */
export interface ICompanionRow {
  /** `null`: aún no existe en el servidor. */
  companionId: number | null
  nombres: string
  apellidos: string
  dni: string
  fecha_nacimiento: string
}

export interface ICompanionsFormValues {
  rows: ICompanionRow[]
}

/** Lo que se envía de cada uno. Un campo ausente no cambia; vacío, se borra. */
export type CompanionPayload = { id?: number } & Partial<Omit<ICompanionRow, 'companionId'>>

/** Límite del backend para nombres y apellidos juntos. */
const NAME_MAX_LENGTH = 150
const MAX_AGE_YEARS = 120

/** Fecha local en `AAAA-MM-DD`, como la da un `<input type="date">`. */
function toDateValue(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export function getBirthDateRange(now = new Date()): { min: string; max: string } {
  const oldest = new Date(now.getFullYear() - MAX_AGE_YEARS, now.getMonth(), now.getDate())
  return { min: toDateValue(oldest), max: toDateValue(now) }
}

/**
 * Lo que ya estaba guardado y no se toca no se valida: un dato antiguo no debe impedir corregir los
 * demás.
 */
export function getCompanionsFormSchema(saved: ParticipantPass[], dniActive: boolean) {
  const savedById = new Map(saved.map((pass) => [pass.id, pass]))
  const rowSchema = z
    .object({
      companionId: z.number().nullable(),
      nombres: z.string().trim(),
      apellidos: z.string().trim(),
      dni: z.string().trim(),
      fecha_nacimiento: z.string(),
    })
    .superRefine((row, ctx) => {
      const fail = (field: keyof ICompanionRow, message: string) =>
        ctx.addIssue({ code: 'custom', path: [field], message })
      const before = savedById.get(row.companionId ?? undefined)

      if (`${row.nombres} ${row.apellidos}`.trim().length > NAME_MAX_LENGTH) {
        fail('nombres', `Nombres y apellidos: hasta ${NAME_MAX_LENGTH} caracteres entre los dos`)
      }
      if (dniActive && row.dni && row.dni !== before?.dni && !DNI_REGEX.test(row.dni)) {
        fail('dni', 'El DNI debe tener 8 dígitos')
      }
      if (row.fecha_nacimiento && row.fecha_nacimiento !== before?.fecha_nacimiento) {
        const { min, max } = getBirthDateRange()
        if (row.fecha_nacimiento > max) fail('fecha_nacimiento', 'La fecha no puede ser futura')
        else if (row.fecha_nacimiento < min) fail('fecha_nacimiento', 'Revisa el año')
      }
    })
  return z.object({ rows: z.array(rowSchema) })
}
