import { AxiosError } from 'axios'

import { authService } from '../services/auth.service'
import { AUTH_STORAGE_KEY, useAuthSessionStore } from '../stores/auth.store'

/** Nombre del lock que serializa la renovación entre pestañas. */
const REFRESH_LOCK = 'xvals-auth-refresh'
/** Respuestas de `/auth/refresh` que significan que la sesión ya no se puede renovar. */
const SESSION_GONE_STATUSES = new Set([400, 401, 403, 410])

async function refreshWithLatestState(failedToken: string | null): Promise<string | null> {
  // Otra pestaña pudo renovar (o cerrar) la sesión mientras esperábamos: se relee lo persistido.
  await useAuthSessionStore.persist.rehydrate()
  const { token, refreshToken, login } = useAuthSessionStore.getState()

  if (!refreshToken) return null
  // El token ya no es el que falló: alguien lo renovó antes. Se reusa sin gastar el refresh.
  if (token && token !== failedToken) return token

  try {
    const session = await authService.refresh(refreshToken)
    login(session)
    return session.token
  } catch (error) {
    // 401/400/403/410: el refresh venció o fue revocado. Red, 429 o 5xx son transitorios:
    // la sesión se conserva y la petición original falla.
    const status = error instanceof AxiosError ? error.response?.status : undefined
    if (status !== undefined && SESSION_GONE_STATUSES.has(status)) return null
    throw error
  }
}

/**
 * Renueva la sesión con el refresh token (rotado: el anterior deja de servir). Devuelve el token
 * vigente, `null` si la sesión no se puede renovar, o lanza si falló la red.
 *
 * Con `navigator.locks` solo una pestaña renueva a la vez; las demás esperan y reusan el token nuevo.
 */
export function refreshSession(failedToken: string | null): Promise<string | null> {
  if (typeof navigator !== 'undefined' && navigator.locks) {
    return navigator.locks.request(REFRESH_LOCK, () => refreshWithLatestState(failedToken))
  }
  return refreshWithLatestState(failedToken)
}

/**
 * Mantiene el store al día con lo que otras pestañas escriben en `localStorage`: un login,
 * una renovación o un logout en una pestaña se reflejan en las demás. Devuelve la función que
 * deja de escuchar.
 */
export function syncSessionAcrossTabs(): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== AUTH_STORAGE_KEY && event.key !== null) return
    if (event.newValue === null) {
      useAuthSessionStore.getState().reset()
      return
    }
    void useAuthSessionStore.persist.rehydrate()
  }
  window.addEventListener('storage', onStorage)
  return () => window.removeEventListener('storage', onStorage)
}
