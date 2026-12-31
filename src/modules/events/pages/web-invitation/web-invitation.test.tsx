import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw/http'
import { describe, expect, it } from 'vitest'

import { Toaster } from '@/shared/components/ui/sonner'
import { env } from '@/shared/constants/env'
import {
  credentialHandlersWith,
  eventHandlersWith,
  TEST_CREDENTIAL,
  TEST_EVENT,
  type TestEvent,
} from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import { renderWithProviders } from '@/test/render'
import { loginAs } from '@/test/session'

import { eventsKeys } from '../../constants/events.keys'
import type { EventCredential } from '../../types/web-invitation.schemas'
import { WebInvitationPage } from './web-invitation'

const api = (path: string) => `${env.VITE_API_URL}${path}`

function renderPage(
  changes: Partial<TestEvent> = {},
  credential: EventCredential | null = null,
  role: Parameters<typeof loginAs>[0] = 'administrador',
) {
  loginAs(role)
  server.use(
    ...eventHandlersWith([{ ...TEST_EVENT, ...changes }]),
    ...credentialHandlersWith(credential),
  )
  return renderWithProviders(
    <>
      <WebInvitationPage />
      <Toaster />
    </>,
    { initialEntries: ['/quinceanos/1/invitacion-web'] },
  )
}

const button = (name: string | RegExp) => screen.findByRole('button', { name })
const dialog = async () => within(await screen.findByRole('alertdialog'))

describe('WebInvitationPage · estado', () => {
  it('publica tras confirmar', async () => {
    const { user } = renderPage({ invitacion_web: 'sin_tarjeta' })
    expect(await screen.findByText('Sin tarjeta')).toBeInTheDocument()

    await user.click(await button('Marcar como publicada'))
    const confirm = await dialog()
    expect(confirm.getByText(/Se podrá invitar/)).toBeInTheDocument()
    await user.click(confirm.getByRole('button', { name: 'Marcar como publicada' }))

    expect(await screen.findByText('Publicada')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
  })

  it('al retirar avisa que se cierra para todos; cancelar no cambia nada', async () => {
    const { user } = renderPage({ invitacion_web: 'publicada' })
    await user.click(await button('Retirar'))
    const confirm = await dialog()
    expect(confirm.getByText(/Se cierra la invitación a todos los invitados/)).toBeInTheDocument()
    await user.click(confirm.getByRole('button', { name: 'Cancelar' }))
    expect(screen.getByText('Publicada')).toBeInTheDocument()

    await user.click(await button('Retirar'))
    await user.click((await dialog()).getByRole('button', { name: 'Retirar' }))
    expect(await screen.findByText('Retirada')).toBeInTheDocument()
  })

  it('con sitio propio, sin tarjeta también se puede invitar', async () => {
    renderPage({ invitacion_web: 'sin_tarjeta', formato_enlace: 'token' })
    expect(await screen.findByText(/en el sitio que este quinceaños ya tenía/)).toBeInTheDocument()
  })

  it('sin permisos, solo se ve el estado', async () => {
    const { queryClient } = renderPage({ invitacion_web: 'retirada' }, TEST_CREDENTIAL, 'planner')
    expect(await screen.findByText('Retirada')).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(screen.queryByText('Credencial de la tarjeta')).not.toBeInTheDocument()
    // Ni siquiera la pide: respondería 403
    expect(queryClient.getQueryState(eventsKeys.credential(TEST_EVENT.id))).toBeUndefined()
  })
})

describe('WebInvitationPage · credencial', () => {
  it('genera el par, lo muestra una sola vez y no lo deja en ninguna caché', async () => {
    const { user, queryClient } = renderPage()
    await user.click(await button('Generar credencial'))

    const issued = await dialog()
    expect(issued.getByLabelText('AUTH TOKEN')).toHaveTextContent('auth-nuevo-1')
    expect(issued.getByLabelText('SECRET TOKEN')).toHaveTextContent('secret-de-prueba-1')
    expect(issued.getByText('El SECRET TOKEN no se vuelve a mostrar')).toBeInTheDocument()
    await user.click(issued.getByRole('button', { name: 'Copiar SECRET TOKEN' }))
    expect(await navigator.clipboard.readText()).toBe('secret-de-prueba-1')

    // Escape no lo cierra: se perdería el secret
    await user.keyboard('{Escape}')
    expect(screen.getByLabelText('SECRET TOKEN')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Ya la copié' }))
    expect(await screen.findByText('Activa')).toBeInTheDocument()
    expect(screen.queryByText('secret-de-prueba-1')).not.toBeInTheDocument()

    const cached = () =>
      JSON.stringify([
        queryClient
          .getQueryCache()
          .getAll()
          .map(({ state }) => state),
        queryClient
          .getMutationCache()
          .getAll()
          .map(({ state }) => state),
        { ...localStorage },
        { ...sessionStorage },
      ])
    await waitFor(() => expect(cached()).not.toContain('secret-de-prueba'))
    expect(cached()).toContain('auth-nuevo-1')
  })

  it('rota tras avisar que la tarjeta deja de funcionar', async () => {
    const { user } = renderPage({}, TEST_CREDENTIAL)
    expect(await screen.findByText('Nunca')).toBeInTheDocument()
    expect(screen.getByText('Sin usar')).toBeInTheDocument()

    await user.click(await button('Rotar secret'))
    const confirm = await dialog()
    expect(
      confirm.getByText(/deja de funcionar.*hasta desplegarla con el par nuevo/),
    ).toBeInTheDocument()
    await user.click(confirm.getByRole('button', { name: 'Rotar secret' }))

    expect(await screen.findByLabelText('SECRET TOKEN')).toHaveTextContent('secret-de-prueba-1')
    await user.click(screen.getByRole('button', { name: 'Ya la copié' }))
    await waitFor(() => expect(screen.queryByText('Nunca')).not.toBeInTheDocument())
  })

  it('revoca y permite generar otra; publicada sin credencial, lo advierte', async () => {
    const { user } = renderPage({}, TEST_CREDENTIAL)
    await user.click(await button('Revocar'))
    await user.click((await dialog()).getByRole('button', { name: 'Revocar' }))

    expect(await screen.findByText('Revocada')).toBeInTheDocument()
    expect(screen.getByText('Está publicada, pero sin una credencial activa')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Rotar secret' })).not.toBeInTheDocument()

    await user.click(await button('Generar otra credencial'))
    expect(await screen.findByText('Copia la credencial')).toBeInTheDocument()
  })

  it('si otra persona la generó antes, lo dice y muestra la que hay', async () => {
    const { user } = renderPage()
    const generate = await button('Generar credencial')
    server.use(...credentialHandlersWith(TEST_CREDENTIAL))
    await user.click(generate)

    expect(await screen.findByText('Este quinceaños ya tiene una credencial.')).toBeInTheDocument()
    expect(await screen.findByText('Activa')).toBeInTheDocument()
  })

  it('si se corta al rotar, avisa que pudo haberse hecho', async () => {
    const { user } = renderPage({}, TEST_CREDENTIAL)
    await user.click(await button('Rotar secret'))
    server.use(http.post(api('/eventos/:id/credencial/rotar/'), () => HttpResponse.error()))
    await user.click((await dialog()).getByRole('button', { name: 'Rotar secret' }))

    expect(await screen.findByText(/Puede que el cambio sí se haya hecho/)).toBeInTheDocument()
  })
})
