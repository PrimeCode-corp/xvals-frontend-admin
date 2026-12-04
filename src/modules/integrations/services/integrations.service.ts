import { apiClient } from '@/shared/api-client'

import {
  type MailtrapConfigResponse,
  mailtrapConfigResponseSchema,
  type MailtrapTestResult,
  mailtrapTestResultSchema,
  saveWabaConfigResponseSchema,
  type SaveMailtrapConfigRequest,
  type SaveWabaConfigRequest,
  type WabaConfig,
  wabaConfigSchema,
  type WabaTestRequest,
  type WabaTestResult,
  wabaTestResultSchema,
} from '../types/integrations.schemas'

/** Mensaje de error con el código del proveedor, si lo hay. */
function providerError(error: string | null | undefined, code: string | number | null | undefined) {
  return `${error || 'Error desconocido'}${code ? ` (código ${code})` : ''}`
}

export const integrationsService = {
  // WhatsApp Business (Meta)

  async getWabaConfig(): Promise<WabaConfig> {
    const { data } = await apiClient.get<unknown>('/waba/config/')
    return wabaConfigSchema.parse(data)
  },

  async saveWabaConfig(payload: SaveWabaConfigRequest): Promise<WabaConfig | null> {
    const { data } = await apiClient.post<unknown>('/waba/config/', payload)
    return saveWabaConfigResponseSchema.parse(data).config ?? null
  },

  /** Valida las credenciales contra Meta. Lanza un error si Meta las rechaza. */
  async testWaba(payload: WabaTestRequest): Promise<WabaTestResult> {
    const { data } = await apiClient.post<unknown>('/waba/test/', payload)
    const result = wabaTestResultSchema.parse(data)
    if (!result.success) throw new Error(providerError(result.error, result.code))
    return result
  },

  // Correo (Mailtrap)

  async getMailtrapConfig(): Promise<MailtrapConfigResponse> {
    const { data } = await apiClient.get<unknown>('/correo/config/')
    return mailtrapConfigResponseSchema.parse(data)
  },

  async saveMailtrapConfig(payload: SaveMailtrapConfigRequest): Promise<MailtrapConfigResponse> {
    const { data } = await apiClient.post<unknown>('/correo/config/', payload)
    return mailtrapConfigResponseSchema.parse(data)
  },

  async deleteMailtrapConfig(): Promise<MailtrapConfigResponse> {
    const { data } = await apiClient.delete<unknown>('/correo/config/')
    return mailtrapConfigResponseSchema.parse(data)
  },

  /** Envía un correo de prueba. Lanza un error si Mailtrap lo rechaza. */
  async testMailtrap(destino: string): Promise<MailtrapTestResult> {
    const { data } = await apiClient.post<unknown>('/correo/test/', { destino })
    const result = mailtrapTestResultSchema.parse(data)
    if (!result.success) {
      const code = result.code === 'NETWORK_ERROR' ? null : result.code
      throw new Error(
        `${result.error || 'Falló el correo de prueba'}${code ? ` (HTTP ${code})` : ''}`,
      )
    }
    return result
  },
}
