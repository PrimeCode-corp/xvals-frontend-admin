import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios'

import { env } from '@/shared/constants/env'

import { unwrapBlobError } from './blob-error'

export { getErrorMessage } from './get-error-message'
export {
  getErrorResponseData,
  getErrorStatus,
  getFieldErrors,
  parseFieldErrors,
} from './get-field-errors'
export {
  API_ERROR_REASONS,
  apiErrorSchema,
  getNestedFieldErrors,
  getRetryAfter,
  parseApiError,
} from './api-error'
export type { ApiError } from './api-error'

declare module 'axios' {
  interface AxiosRequestConfig {
    /** La petición ya se reintentó tras renovar la sesión: un segundo 401 no vuelve a renovar. */
    _sessionRetried?: boolean
  }
}

type AuthTokenGetter = () => string | null | undefined
type UnauthorizedHandler = (error: AxiosError) => void
/**
 * Renueva la sesión. Recibe el token con el que falló la petición y devuelve el token vigente,
 * o `null` si la sesión ya no se puede renovar. Si lanza, el fallo es transitorio (red): la
 * petición falla pero la sesión se conserva.
 */
type SessionRefresher = (failedToken: string | null) => Promise<string | null>

let getAuthToken: AuthTokenGetter = () => null
let onUnauthorized: UnauthorizedHandler = () => {}
let refreshSession: SessionRefresher = async () => null

/** Registra la función que devuelve el token actual. La capa app la conecta con el store de sesión. */
export function setAuthTokenGetter(fn: AuthTokenGetter) {
  getAuthToken = fn
}

/** Registra qué hacer cuando la sesión no se puede renovar tras un 401. La capa app la conecta con el logout. */
export function setUnauthorizedHandler(fn: UnauthorizedHandler) {
  onUnauthorized = fn
}

/** Registra cómo renovar la sesión ante un 401. La capa app la conecta con el módulo auth. */
export function setSessionRefresher(fn: SessionRefresher) {
  refreshSession = fn
}

/** Las rutas de autenticación manejan sus propios 401 (credenciales, refresh vencido…). */
const AUTH_PATH_PREFIX = '/auth/'

const isAuthRequest = (config: InternalAxiosRequestConfig) =>
  (config.url ?? '').startsWith(AUTH_PATH_PREFIX)

// Single-flight: varias peticiones con 401 a la vez comparten una sola renovación.
let refreshInFlight: Promise<string | null> | null = null

function refreshOnce(failedToken: string | null) {
  refreshInFlight ??= refreshSession(failedToken).finally(() => {
    refreshInFlight = null
  })
  return refreshInFlight
}

function bearerOf(config: InternalAxiosRequestConfig): string | null {
  const header = config.headers.Authorization
  return typeof header === 'string' ? header.replace(/^Bearer\s+/, '') || null : null
}

export const apiClient = axios.create({
  baseURL: env.VITE_API_URL,
  timeout: 10_000,
  headers: {
    'Content-Type': 'application/json',
  },
})

apiClient.interceptors.request.use((config) => {
  const token = getAuthToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    await unwrapBlobError(error)
    if (!(error instanceof AxiosError) || error.response?.status !== 401 || !error.config) {
      throw error
    }

    const config = error.config
    if (isAuthRequest(config)) throw error

    if (config._sessionRetried) {
      onUnauthorized(error)
      throw error
    }

    // Si la renovación falla por red, se propaga el error original y la sesión sigue en pie.
    const token = await refreshOnce(bearerOf(config)).catch(() => {
      throw error
    })

    if (!token) {
      onUnauthorized(error)
      throw error
    }

    // El interceptor de request pone el token nuevo.
    return apiClient.request({ ...config, _sessionRetried: true })
  },
)
