import { AxiosError } from 'axios'
import { z } from 'zod'

import { parseFieldErrors } from './get-field-errors'

const DEFAULT_MESSAGE = 'Ocurrió un error inesperado. Inténtalo de nuevo.'
const NETWORK_MESSAGE =
  'No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.'
const TIMEOUT_MESSAGE = 'El servidor tardó demasiado en responder. Inténtalo de nuevo.'
const INVALID_RESPONSE_MESSAGE = 'La respuesta del servidor no tiene el formato esperado.'

// Formas habituales de error del backend: { message }, { error }, { message: [..] } o { detail } (DRF).
const backendErrorSchema = z.union([
  z.object({ message: z.string().min(1) }),
  z.object({ message: z.array(z.string()).min(1) }),
  z.object({ error: z.string().min(1) }),
  z.object({ detail: z.string().min(1) }),
])

function getBackendMessage(data: unknown): string | null {
  const result = backendErrorSchema.safeParse(data)
  if (result.success) {
    if ('error' in result.data) return result.data.error
    if ('detail' in result.data) return result.data.detail
    return Array.isArray(result.data.message) ? result.data.message.join('\n') : result.data.message
  }

  // Errores de validación por campo de DRF: { campo: ["mensaje"] } → "campo: mensaje".
  const fieldErrors = Object.entries(parseFieldErrors(data))
  if (fieldErrors.length === 0) return null
  return fieldErrors.map(([field, message]) => `${field}: ${message}`).join('\n')
}

/** Devuelve un mensaje legible para cualquier error (axios, Zod o `Error`). */
export function getErrorMessage(error: unknown): string {
  if (error instanceof AxiosError) {
    if (error.response) {
      return (
        getBackendMessage(error.response.data) ??
        `Error ${error.response.status}: ${DEFAULT_MESSAGE}`
      )
    }
    if (error.code === AxiosError.ECONNABORTED || error.code === AxiosError.ETIMEDOUT) {
      return TIMEOUT_MESSAGE
    }
    return NETWORK_MESSAGE
  }

  if (error instanceof z.ZodError) {
    return INVALID_RESPONSE_MESSAGE
  }

  if (error instanceof Error && error.message) {
    return error.message
  }

  return DEFAULT_MESSAGE
}
