import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'

import { downloadBlob } from '@/shared/utils/download-file'

import { participantsKeys } from '../constants/participants.keys'
import { participantsService } from '../services/participants.service'

/** Descarga el Excel de participantes (DNI si se solicita, nombre, apellidos, correo y teléfono). */
export function useExportParticipants() {
  return useMutation({
    mutationKey: participantsKeys.exportExcel(),
    mutationFn: () => participantsService.exportExcel(),
    onSuccess: ({ blob, filename }) => {
      downloadBlob(blob, filename)
      toast.success('Excel de participantes descargado')
    },
  })
}
