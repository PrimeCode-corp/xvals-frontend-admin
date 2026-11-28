import { useQuery } from '@tanstack/react-query'

import { systemKeys } from '../constants/system.keys'
import { systemService } from '../services/system.service'

/**
 * Estado del backend y de las integraciones (`GET /status/`).
 * Si el request falla, la API se considera desconectada: sin reintentos para avisar enseguida.
 */
export function useSystemStatus() {
  const query = useQuery({
    queryKey: systemKeys.status(),
    queryFn: systemService.getStatus,
    retry: false,
    refetchInterval: 60_000,
  })

  return { ...query, apiOnline: !query.isError }
}
