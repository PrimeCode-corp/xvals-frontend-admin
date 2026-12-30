import { useQuery } from '@tanstack/react-query'

import { isEventError, useActiveEvent, useEvents } from '@/modules/events'

import { systemKeys } from '../constants/system.keys'
import { systemService } from '../services/system.service'

/**
 * Estado del backend y de las integraciones (`GET /status/`), con los contadores del evento activo.
 * Sin evento activo se pide con cualquiera de los visibles: las integraciones son las mismas.
 * Si el request falla, la API se considera desconectada: sin reintentos para avisar enseguida. Un
 * error por el evento no cuenta: la API respondió.
 */
export function useSystemStatus() {
  const { eventId: activeId, isResolving } = useActiveEvent()
  // Ya cargados (o no permitidos) por `useActiveEvent`: aquí solo se leen
  const { data: events } = useEvents({ enabled: false })
  const eventId = activeId ?? events?.[0]?.id ?? null

  const query = useQuery({
    queryKey: systemKeys.status(eventId),
    queryFn: () => systemService.getStatus(eventId),
    enabled: !isResolving,
    retry: false,
    refetchInterval: 60_000,
  })

  return { ...query, apiOnline: !query.isError || isEventError(query.error) }
}
