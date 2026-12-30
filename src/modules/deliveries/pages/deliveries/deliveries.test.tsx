import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw/http'
import { Toaster } from 'sonner'
import { beforeEach, describe, expect, it } from 'vitest'

import { queryClient } from '@/app/query-client'
import { env } from '@/shared/constants/env'
import { eventHandlersWith, TEST_EVENT } from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import { renderWithProviders } from '@/test/render'
import { loginAs } from '@/test/session'

import { DeliveriesPage } from './deliveries'

describe('DeliveriesPage', () => {
  // El envío masivo exige `deliveries.send`: rol conocido desde el inicio.
  beforeEach(() => {
    queryClient.clear()
    loginAs('superadmin')
  })

  it('muestra el historial y filtra los fallidos', async () => {
    const { user } = renderWithProviders(<DeliveriesPage />)

    expect(await screen.findByText('3 registros · 1 fallidos')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Fallidos' }))

    expect(screen.getByText('[131026] Número inválido')).toBeInTheDocument()
    expect(screen.queryByText('Ana Torres')).not.toBeInTheDocument()
  })

  it('el envío masivo pide confirmación y muestra el resumen', async () => {
    const { user } = renderWithProviders(<DeliveriesPage />)

    await user.click(screen.getByRole('button', { name: 'Enviar por correo a pendientes' }))
    expect(screen.getByRole('alertdialog')).toHaveTextContent(
      '¿Enviar la invitación por correo solo a los pendientes (sin respuesta) entre los participantes con correo, incluso a quienes ya la recibieron?',
    )

    // Aviso previo: Bruno (pendiente) tiene la invitación bloqueada por datos incompletos
    expect(
      await screen.findByText(
        '1 participante tiene la invitación bloqueada por datos incompletos y se omitirá.',
      ),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Enviar' }))

    expect(await screen.findByText('1 envío(s) fallaron')).toBeInTheDocument()
    expect(screen.getByText(/El correo registrado no es válido/)).toBeInTheDocument()
    expect(screen.getByText('3 omitidos sin correo.')).toBeInTheDocument()
    expect(screen.getByText('1 omitido (datos incompletos).')).toBeInTheDocument()
  })

  it('el envío masivo refleja los filtros en el botón y en la confirmación', async () => {
    const { user } = renderWithProviders(<DeliveriesPage />)

    // Solo sale por correo: no hay canal que elegir
    expect(screen.queryByRole('radio', { name: /WhatsApp|Correo/ })).not.toBeInTheDocument()
    await user.click(screen.getByRole('radio', { name: /Todos/ }))
    await user.click(
      screen.getByRole('checkbox', { name: /Omitir a quienes ya la recibieron por correo/ }),
    )
    await user.click(screen.getByRole('button', { name: 'Enviar por correo a todos' }))

    expect(screen.getByRole('alertdialog')).toHaveTextContent(
      '¿Enviar la invitación por correo a todos los participantes con correo que aún no la recibieron?',
    )
  })
})

describe('DeliveriesPage · cliente', () => {
  it('ve el historial en solo lectura, sin envío masivo', async () => {
    loginAs('cliente')
    renderWithProviders(<DeliveriesPage />)

    expect(await screen.findByText('3 registros · 1 fallidos')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Enviar por/ })).not.toBeInTheDocument()
    expect(screen.queryByText('Envío masivo')).not.toBeInTheDocument()
  })

  it('si los enlaces todavía no abren, lo avisa y muestra el rechazo del envío', async () => {
    server.use(
      ...eventHandlersWith([{ ...TEST_EVENT, enlace_disponible: false }]),
      http.post(`${env.VITE_API_URL}/invitados/enviar-masivo-correo/`, () =>
        HttpResponse.json(
          { error: 'Los enlaces aún no están listos.', motivo: 'enlace_no_disponible' },
          { status: 409 },
        ),
      ),
    )
    const { user } = renderWithProviders(
      <>
        <DeliveriesPage />
        <Toaster />
      </>,
      // El cliente de la app: notifica los errores de mutaciones con un toast
      { queryClient, initialEntries: ['/quinceanos/1/envios'] },
    )
    expect(await screen.findByText(/enlaces de los invitados .* todavía no abren/)).toBeVisible()

    await user.click(screen.getByRole('button', { name: 'Enviar por correo a pendientes' }))
    await user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: /Enviar/ }),
    )
    expect(await screen.findByText('Los enlaces aún no están listos.')).toBeInTheDocument()
  })
})
