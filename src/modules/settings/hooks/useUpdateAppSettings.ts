import { useMutation, useQueryClient } from '@tanstack/react-query'

import { useEventId } from '@/modules/events'

import { settingsKeys } from '../constants/settings.keys'
import { settingsService } from '../services/settings.service'
import type { UpdateAppSettingsRequest } from '../types/settings.schemas'

/**
 * Guarda la configuración general. Refresca el resto de los datos del panel, porque el
 * backend cambia lo que devuelve (p. ej. el DNI llega en `null` si no se solicita).
 */
export function useUpdateAppSettings() {
  const queryClient = useQueryClient()
  const eventId = useEventId()

  return useMutation({
    mutationKey: settingsKeys.update(),
    mutationFn: (payload: UpdateAppSettingsRequest) => settingsService.update(eventId, payload),
    onSuccess: (settings) => {
      queryClient.setQueryData(settingsKeys.detail(eventId), settings)
      return queryClient.invalidateQueries({
        predicate: (query) => query.queryKey[0] !== settingsKeys.all[0],
      })
    },
  })
}
