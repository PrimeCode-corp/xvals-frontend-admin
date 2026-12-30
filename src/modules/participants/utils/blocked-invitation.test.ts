import { http, HttpResponse } from 'msw/http'
import { describe, expect, it } from 'vitest'

import { apiClient } from '@/shared/api-client'
import { env } from '@/shared/constants/env'
import { sendWhatsAppBlockedHandler } from '@/test/msw/handlers'
import { server } from '@/test/msw/server'

import { isUncertainSend, sendErrorMessage } from './blocked-invitation'

async function captureError(request: () => Promise<unknown>): Promise<unknown> {
  try {
    await request()
  } catch (error) {
    return error
  }
  throw new Error('Se esperaba un error')
}

describe('sendErrorMessage', () => {
  it('explica el 409 de una invitación bloqueada, con lo que falta', async () => {
    server.use(sendWhatsAppBlockedHandler)
    const error = await captureError(() => apiClient.post('/invitados/2/enviar-waba/'))

    expect(sendErrorMessage(error, 'Bruno Díaz')).toBe(
      'No se envió: la invitación de Bruno Díaz está bloqueada (falta DNI). Completa sus datos o usa "Pedir datos faltantes".',
    )
  })

  it('un dudoso no se cuenta como fallo', async () => {
    server.use(
      http.post(`${env.VITE_API_URL}/invitados/2/enviar-correo/`, () =>
        HttpResponse.json(
          { success: false, dudoso: true, error: 'timeout', code: 'NETWORK_ERROR' },
          { status: 400 },
        ),
      ),
    )
    const error = await captureError(() => apiClient.post('/invitados/2/enviar-correo/'))

    expect(isUncertainSend(error)).toBe(true)
    expect(sendErrorMessage(error, 'Bruno Díaz')).toMatch(/^Correo a Bruno Díaz: No sabemos si/)
  })

  it('con otro error, usa el mensaje habitual', () => {
    expect(sendErrorMessage(new Error('Sin conexión'), 'Ana')).toBe('Sin conexión')
  })
})
