import { useMutation } from '@tanstack/react-query'

import { participantsKeys } from '../constants/participants.keys'
import { participantsService } from '../services/participants.service'
import type { ImportFixRow, ImportMode } from '../types/participants.schemas'
import { useInvalidateParticipants } from './useInvalidateParticipants'

/** Un Excel nuevo o las filas corregidas en la vista previa, en modo registrar o completar. */
export type ImportParticipantsInput = ({ file: File } | { rows: ImportFixRow[] }) & {
  mode?: ImportMode
}

/** Importa participantes desde Excel. El resumen trae las filas que no se pudieron importar. */
export function useImportParticipants() {
  const invalidate = useInvalidateParticipants()

  return useMutation({
    mutationKey: participantsKeys.importExcel(),
    mutationFn: (input: ImportParticipantsInput) =>
      'file' in input
        ? participantsService.importExcel(input.file, input.mode)
        : participantsService.importRows(input.rows, input.mode),
    onSuccess: (result) =>
      result.importados > 0 || (result.completados?.length ?? 0) > 0 ? invalidate() : undefined,
  })
}
