import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import { systemKeys } from '@/modules/system'

import { integrationsKeys } from '../constants/integrations.keys'
import { integrationsService } from '../services/integrations.service'
import type { MailtrapConfigResponse } from '../types/integrations.schemas'

/** Credenciales de Mailtrap del panel y la configuración efectiva (`GET /correo/config/`). */
export function useMailtrapConfig() {
  return useQuery({
    queryKey: integrationsKeys.mailtrapConfig(),
    queryFn: integrationsService.getMailtrapConfig,
  })
}

/** Guarda la respuesta del backend en la caché y refresca el estado del sistema. */
function useApplyMailtrapResponse() {
  const queryClient = useQueryClient()
  return (response: MailtrapConfigResponse) => {
    queryClient.setQueryData(integrationsKeys.mailtrapConfig(), response)
    return queryClient.invalidateQueries({ queryKey: systemKeys.statuses() })
  }
}

/** Guarda las credenciales de Mailtrap. Los errores por campo se marcan en el formulario. */
export function useSaveMailtrapConfig() {
  const apply = useApplyMailtrapResponse()

  return useMutation({
    mutationKey: integrationsKeys.mailtrapSave(),
    mutationFn: integrationsService.saveMailtrapConfig,
    onSuccess: (response) => {
      toast.success('Credenciales de Mailtrap guardadas')
      return apply(response)
    },
  })
}

/** Quita las credenciales del panel: el backend vuelve a usar las del archivo .env (si existen). */
export function useDeleteMailtrapConfig() {
  const apply = useApplyMailtrapResponse()

  return useMutation({
    mutationKey: integrationsKeys.mailtrapDelete(),
    mutationFn: integrationsService.deleteMailtrapConfig,
    onSuccess: (response) => {
      toast.info('Credenciales del panel eliminadas')
      return apply(response)
    },
  })
}

/** Envía un correo de prueba con las credenciales guardadas. */
export function useTestMailtrap() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: integrationsKeys.mailtrapTest(),
    mutationFn: integrationsService.testMailtrap,
    onSuccess: () => {
      toast.success('Correo de prueba enviado')
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: integrationsKeys.mailtrapConfig() }),
        queryClient.invalidateQueries({ queryKey: systemKeys.statuses() }),
      ]),
  })
}
