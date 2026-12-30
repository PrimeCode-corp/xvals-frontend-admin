import { http, HttpResponse } from 'msw/http'
import { describe, expect, it } from 'vitest'

import { env } from '@/shared/constants/env'
import { server } from '@/test/msw/server'

import { participantsService } from './participants.service'

// Sin `canal`, el backend podría elegir WhatsApp: todo lo que sale solo por correo lo dice.
describe('participantsService · avisos solo por correo', () => {
  const EVENT_ID = 1

  it.each([
    [
      'cancelar',
      '/invitados/2/cancelar/',
      () => participantsService.cancelInvitation(EVENT_ID, 2, true),
    ],
    ['eliminar', '/invitados/eliminar/', () => participantsService.removeMany(EVENT_ID, [2], 'k1')],
    [
      'avisar datos',
      '/invitados/avisar-datos/',
      () => participantsService.notifyUpdatedData(EVENT_ID, [2], 'k1'),
    ],
    [
      'pedir datos',
      '/invitados/pedir-datos/',
      () => participantsService.requestMissingData(EVENT_ID, {}),
    ],
    [
      'inscribir',
      '/invitados/2/inscribir/',
      () =>
        participantsService.enroll(EVENT_ID, 2, { edad: '30', consentimiento: 'on', avisar: true }),
    ],
  ])('%s', async (_name, path, call) => {
    let body: unknown
    server.use(
      http.post(`${env.VITE_API_URL}${path}`, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json({ error: 'fin' }, { status: 400 })
      }),
    )
    await expect(call()).rejects.toThrow()
    expect(body).toMatchObject({ canal: 'correo' })
  })

  it('sin aviso no manda canal', async () => {
    let body: unknown
    server.use(
      http.post(`${env.VITE_API_URL}/invitados/2/cancelar/`, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json({ error: 'fin' }, { status: 400 })
      }),
    )
    await expect(participantsService.cancelInvitation(EVENT_ID, 2)).rejects.toThrow()
    expect(body).toEqual({ avisar: false })
  })
})
