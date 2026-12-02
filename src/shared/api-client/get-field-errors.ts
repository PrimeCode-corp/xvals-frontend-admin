import { AxiosError } from 'axios'
import { z } from 'zod'

// Errores de validación de Django REST Framework: { campo: ["mensaje", ...] } o { campo: "mensaje" }.
const errorObjectSchema = z.record(z.string(), z.unknown()).catch({})
const fieldMessageSchema = z.union([z.string(), z.array(z.string())])

/** Convierte un objeto de errores por campo en `{ campo: primerMensaje }`. Ignora lo que no sea texto. */
export function parseFieldErrors(data: unknown): Record<string, string> {
  const entries = Object.entries(errorObjectSchema.parse(data))
  const errors: Record<string, string> = {}
  for (const [field, value] of entries) {
    const result = fieldMessageSchema.safeParse(value)
    if (!result.success) continue
    const message = Array.isArray(result.data) ? result.data[0] : result.data
    if (message) errors[field] = message
  }
  return errors
}

/** Errores por campo de una respuesta 4xx de la API (`{}` si el error no los trae). */
export function getFieldErrors(error: unknown): Record<string, string> {
  if (!(error instanceof AxiosError) || !error.response) return {}
  return parseFieldErrors(error.response.data)
}

/** Status HTTP de un error de la API, o `null` si no hubo respuesta. */
export function getErrorStatus(error: unknown): number | null {
  return error instanceof AxiosError ? (error.response?.status ?? null) : null
}

/** Cuerpo de la respuesta de error de la API, para leer campos propios del endpoint. */
export function getErrorResponseData(error: unknown): unknown {
  return error instanceof AxiosError ? error.response?.data : undefined
}
