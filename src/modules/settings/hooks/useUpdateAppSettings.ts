import { useMutation, useQueryClient } from '@tanstack/react-query'

import { settingsKeys } from '../constants/settings.keys'
import { settingsService } from '../services/settings.service'

/**
 * Guarda la configuración general. Refresca el resto de los datos del panel, porque el
 * backend cambia lo que devuelve (p. ej. el DNI llega en `null` si no se solicita).
 */
export function useUpdateAppSettings() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: settingsKeys.update(),
    mutationFn: settingsService.update,
    onSuccess: (settings) => {
      queryClient.setQueryData(settingsKeys.detail(), settings)
      return queryClient.invalidateQueries({
        predicate: (query) => query.queryKey[0] !== settingsKeys.all[0],
      })
    },
  })
}
