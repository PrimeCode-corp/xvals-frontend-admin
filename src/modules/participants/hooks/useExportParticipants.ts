import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'

import { downloadBlob } from '@/shared/utils/download-file'

import { participantsKeys } from '../constants/participants.keys'
import { participantsService } from '../services/participants.service'

/** Descarga el Excel de participantes (columnas de los campos activos). `true`: solo los incompletos. */
export function useExportParticipants() {
  return useMutation({
    mutationKey: participantsKeys.exportExcel(),
    mutationFn: (onlyIncomplete: boolean = false) =>
      participantsService.exportExcel(onlyIncomplete),
    onSuccess: ({ blob, filename }, onlyIncomplete) => {
      downloadBlob(blob, filename)
      toast.success(
        onlyIncomplete
          ? 'Excel de participantes con datos faltantes descargado'
          : 'Excel de participantes descargado',
      )
    },
  })
}
