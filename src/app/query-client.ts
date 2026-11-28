import { MutationCache, QueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import { getErrorMessage } from '@/shared/api-client'

declare module '@tanstack/react-query' {
  interface Register {
    mutationMeta: {
      /** La mutación muestra su propio error en la interfaz (p. ej. dentro de un chat): sin toast. */
      skipErrorToast?: boolean
    }
  }
}

export const queryClient = new QueryClient({
  mutationCache: new MutationCache({
    // Todo error de mutación se notifica con un toast, salvo las que lo muestran ellas mismas.
    onError: (error, _variables, _onMutateResult, mutation) => {
      if (mutation.meta?.skipErrorToast) return
      toast.error(getErrorMessage(error))
    },
  }),
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      retry: 1,
    },
  },
})
