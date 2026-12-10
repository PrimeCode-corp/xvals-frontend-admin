import { AxiosError } from 'axios'

/**
 * Con `responseType: 'blob'` (descargas) el cuerpo de un error también llega como `Blob`. Lo
 * reemplaza por su JSON para que el mensaje y el `motivo` del backend se lean como en cualquier
 * otra petición. Si no es JSON, lo deja como vino.
 */
export async function unwrapBlobError(error: unknown): Promise<void> {
  if (!(error instanceof AxiosError) || !(error.response?.data instanceof Blob)) return
  try {
    error.response.data = JSON.parse(await error.response.data.text())
  } catch {
    // No es JSON (p. ej. una página de error del proxy)
  }
}
