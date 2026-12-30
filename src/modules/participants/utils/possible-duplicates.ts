import { getErrorResponseData } from '@/shared/api-client'

import { type PossibleDuplicate, possibleDuplicateSchema } from '../types/participants.schemas'

/** Los invitados idénticos al que se quiso registrar, o `null` si el error es otro. */
export function getPossibleDuplicates(error: unknown): PossibleDuplicate[] | null {
  const result = possibleDuplicateSchema.safeParse(getErrorResponseData(error))
  return result.success ? result.data.duplicados : null
}
