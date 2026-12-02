import { useQuery } from '@tanstack/react-query'

import { settingsKeys } from '../constants/settings.keys'
import { settingsService } from '../services/settings.service'

/** Configuración general del evento (`GET /configuracion/`). */
export function useAppSettings() {
  return useQuery({
    queryKey: settingsKeys.detail(),
    queryFn: settingsService.get,
    staleTime: 5 * 60_000,
  })
}

/**
 * Si el panel pide el DNI de los participantes. Mientras carga (o si falla) vale `true`,
 * que es el comportamiento por defecto del backend.
 */
export function useRequireDni(): boolean {
  const { data } = useAppSettings()
  return data?.solicitar_dni ?? true
}
