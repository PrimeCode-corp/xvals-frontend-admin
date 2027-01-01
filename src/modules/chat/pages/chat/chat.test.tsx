import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw/http'
import { expect, it } from 'vitest'

import { env } from '@/shared/constants/env'
import {
  ANONYMIZED_PARTICIPANT,
  participantsHandlerWith,
  TEST_PARTICIPANTS,
} from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import { renderWithProviders } from '@/test/render'
import { loginAs } from '@/test/session'

import { ChatPage } from './chat'

const TEST_MESSAGE = {
  id: 1,
  remitente: 'invitado',
  texto: '¡Gracias por la invitación!',
  estado: null,
  creado_en: '2026-12-01T15:00:00Z',
}

it('con los datos retirados se ve el historial, sin nada para escribirle ni su enlace', async () => {
  loginAs('superadmin')
  server.use(
    participantsHandlerWith([TEST_PARTICIPANTS[0], ANONYMIZED_PARTICIPANT]),
    http.get(`${env.VITE_API_URL}/invitados/:id/mensajes/`, ({ params }) =>
      HttpResponse.json(params.id === String(ANONYMIZED_PARTICIPANT.id) ? [TEST_MESSAGE] : []),
    ),
  )
  const { user } = renderWithProviders(<ChatPage />)
  expect(await screen.findByRole('button', { name: 'Copiar enlace' })).toBeInTheDocument()
  expect(screen.getByLabelText('Mensaje')).toBeInTheDocument()

  const contact = screen.getByRole('button', { name: /Invitado anonimizado/ })
  expect(within(contact).getByText('Datos retirados')).toBeInTheDocument()
  await user.click(contact)
  expect(screen.getByRole('heading', { name: 'Invitado anonimizado' })).toBeInTheDocument()
  expect(await screen.findByText(TEST_MESSAGE.texto)).toBeInTheDocument()
  expect(
    screen.getByText('Sus datos de contacto se retiraron: ya no se le puede escribir.'),
  ).toBeInTheDocument()
  expect(screen.queryByLabelText('Mensaje')).not.toBeInTheDocument()
  expect(
    screen.queryByRole('button', { name: /^(Copiar enlace|Enviar|Simular)/ }),
  ).not.toBeInTheDocument()
  expect(screen.queryByText(/^Sin (celular|número)$/)).not.toBeInTheDocument()
})
