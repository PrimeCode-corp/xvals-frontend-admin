import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import { systemKeys } from '@/modules/system'

import { integrationsKeys } from '../constants/integrations.keys'
import { integrationsService } from '../services/integrations.service'

/** Credenciales de WhatsApp Business guardadas en el backend (`GET /waba/config/`). */
export function useWabaConfig() {
  return useQuery({
    queryKey: integrationsKeys.wabaConfig(),
    queryFn: integrationsService.getWabaConfig,
  })
}

/** Guarda las credenciales de WhatsApp Business. */
export function useSaveWabaConfig() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: integrationsKeys.wabaSave(),
    mutationFn: integrationsService.saveWabaConfig,
    onSuccess: (config) => {
      toast.success('Credenciales de WhatsApp guardadas')
      if (config) queryClient.setQueryData(integrationsKeys.wabaConfig(), config)
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: integrationsKeys.wabaConfig() }),
        queryClient.invalidateQueries({ queryKey: systemKeys.statuses() }),
      ])
    },
  })
}

/** Prueba la conexión con Meta. El backend guarda si las credenciales quedaron verificadas. */
export function useTestWaba() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: integrationsKeys.wabaTest(),
    mutationFn: integrationsService.testWaba,
    onSuccess: () => {
      toast.success('Conexión con Meta verificada')
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: integrationsKeys.wabaConfig() }),
        queryClient.invalidateQueries({ queryKey: systemKeys.statuses() }),
      ]),
  })
}
