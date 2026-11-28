import axios, { AxiosError } from 'axios'

import { env } from '@/shared/constants/env'

export { getErrorMessage } from './get-error-message'
export { getErrorResponseData, getFieldErrors, parseFieldErrors } from './get-field-errors'

type AuthTokenGetter = () => string | null | undefined
type UnauthorizedHandler = (error: AxiosError) => void

let getAuthToken: AuthTokenGetter = () => null
let onUnauthorized: UnauthorizedHandler = () => {}

/** Registra la función que devuelve el token actual. La capa app la conecta con el store de sesión. */
export function setAuthTokenGetter(fn: AuthTokenGetter) {
  getAuthToken = fn
}

/** Registra qué hacer cuando la API responde 401. La capa app la conecta con el logout. */
export function setUnauthorizedHandler(fn: UnauthorizedHandler) {
  onUnauthorized = fn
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
  (error: unknown) => {
    if (error instanceof AxiosError && error.response?.status === 401) {
      onUnauthorized(error)
    }
    return Promise.reject(error)
  },
)
