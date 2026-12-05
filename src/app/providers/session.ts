import { queryClient } from '@/app/query-client'
import { refreshSession, syncSessionAcrossTabs, useAuthSessionStore } from '@/modules/auth'
import {
  setAuthTokenGetter,
  setSessionRefresher,
  setUnauthorizedHandler,
} from '@/shared/api-client'

let disconnect: (() => void) | null = null

/**
 * Conecta el api-client con la sesión del módulo auth:
 * - token en cada petición;
 * - ante un 401 fuera de `/auth/*`, una renovación compartida y un reintento;
 * - si la sesión no se puede renovar, logout con motivo "expired";
 * - al cerrarse la sesión (aquí o en otra pestaña), se limpia la caché de queries.
 *
 * Idempotente: llamarla de nuevo no duplica los listeners.
 */
export function connectSession() {
  setAuthTokenGetter(() => useAuthSessionStore.getState().token)
  setSessionRefresher(refreshSession)
  setUnauthorizedHandler(() => {
    // Sin sesión previa (p. ej. otra pestaña ya cerró) no hay nada que "expiró".
    if (useAuthSessionStore.getState().token) useAuthSessionStore.getState().logout('expired')
  })

  if (disconnect) return
  const stopSync = syncSessionAcrossTabs()
  const stopClearCache = useAuthSessionStore.subscribe((state, previous) => {
    if (previous.token && !state.token) queryClient.clear()
  })
  disconnect = () => {
    stopSync()
    stopClearCache()
    disconnect = null
  }
}
