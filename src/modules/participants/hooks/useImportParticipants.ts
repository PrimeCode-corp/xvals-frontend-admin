import { useMutation } from '@tanstack/react-query'

import { participantsKeys } from '../constants/participants.keys'
import { participantsService } from '../services/participants.service'
import type { ImportFixRow } from '../types/participants.schemas'
import { useInvalidateParticipants } from './useInvalidateParticipants'

/** Un Excel nuevo o las filas corregidas en la vista previa. */
export type ImportParticipantsInput = { file: File } | { rows: ImportFixRow[] }

/** Importa participantes desde Excel. El resumen trae las filas que no se pudieron importar. */
export function useImportParticipants() {
  const invalidate = useInvalidateParticipants()

  return useMutation({
    mutationKey: participantsKeys.importExcel(),
    mutationFn: (input: ImportParticipantsInput) =>
      'file' in input
        ? participantsService.importExcel(input.file)
        : participantsService.importRows(input.rows),
    onSuccess: (result) => (result.importados > 0 ? invalidate() : undefined),
  })
}
