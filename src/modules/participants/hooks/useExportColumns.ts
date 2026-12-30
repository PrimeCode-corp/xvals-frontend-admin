import { useQuery } from '@tanstack/react-query'

import { useEventId } from '@/modules/events'

import { participantsKeys } from '../constants/participants.keys'
import { participantsService } from '../services/participants.service'

/**
 * Columnas que el usuario puede exportar. Se monta con el diálogo y no se guarda en caché: cada vez
 * que se abre se pide el catálogo vigente (depende del rol y de Ajustes).
 */
export function useExportColumns() {
  const eventId = useEventId()
  return useQuery({
    queryKey: participantsKeys.exportColumns(eventId),
    queryFn: () => participantsService.exportColumns(eventId),
    staleTime: 0,
    gcTime: 0,
    refetchOnWindowFocus: false,
  })
}
