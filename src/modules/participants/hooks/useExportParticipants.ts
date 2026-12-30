import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import { useEventId } from '@/modules/events'
import { parseApiError } from '@/shared/api-client'
import { downloadBlob } from '@/shared/utils/download-file'

import { participantsKeys } from '../constants/participants.keys'
import { PARTICIPANT_STATUS } from '../constants/participants.status'
import { participantsService } from '../services/participants.service'
import type { IExportRequest } from '../types/participants.schemas'

/** Descarga el Excel de participantes con las columnas elegidas. */
export function useExportParticipants() {
  const eventId = useEventId()
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: participantsKeys.exportExcel(),
    mutationFn: (request: IExportRequest) => participantsService.exportExcel(eventId, request),
    onSuccess: ({ blob, filename }, { onlyIncomplete, status }) => {
      downloadBlob(blob, filename)
      const group = status ? PARTICIPANT_STATUS[status].group : 'participantes'
      toast.success(`Excel de ${group}${onlyIncomplete ? ' con datos faltantes' : ''} descargado`)
    },
    onError: (error) => {
      // El catálogo cambió con el diálogo abierto (p. ej. un campo desactivado en Ajustes)
      if (parseApiError(error)?.motivo !== 'columnas_invalidas') return
      void queryClient.invalidateQueries({ queryKey: participantsKeys.exportColumns(eventId) })
    },
  })
}
