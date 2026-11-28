import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { createParticipantInvalidPhoneHandler } from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import { renderWithProviders } from '@/test/render'

import { ParticipantsPage } from './participants'

async function renderPage() {
  const utils = renderWithProviders(<ParticipantsPage />)
  await screen.findByText('Ana Torres')
  return utils
}

describe('ParticipantsPage', () => {
  it('lista los invitados con su estado y los totales', async () => {
    await renderPage()

    const table = screen.getByRole('table')
    expect(within(table).getByText('Bruno Díaz')).toBeInTheDocument()
    expect(within(table).getByText('Carla Ruiz')).toBeInTheDocument()
    expect(within(table).getByText('Confirmado')).toBeInTheDocument()
    expect(within(table).getByText('No asistirá')).toBeInTheDocument()
    expect(screen.getByText('6 pases asignados')).toBeInTheDocument()
  })

  it('filtra por estado y por búsqueda', async () => {
    const { user } = await renderPage()

    await user.click(screen.getByRole('button', { name: /Pendientes/ }))
    expect(screen.getByText('Bruno Díaz')).toBeInTheDocument()
    expect(screen.queryByText('Ana Torres')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Todos/ }))
    await user.type(screen.getByLabelText('Buscar participantes'), 'carla@')
    expect(screen.getByText('Carla Ruiz')).toBeInTheDocument()
    expect(screen.queryByText('Bruno Díaz')).not.toBeInTheDocument()
  })

  it('el formulario de registro valida los campos obligatorios', async () => {
    const { user } = await renderPage()

    await user.click(screen.getAllByRole('button', { name: 'Nuevo participante' })[0])
    await user.click(screen.getByRole('button', { name: 'Registrar' }))

    expect(await screen.findByText('El nombre es obligatorio')).toBeInTheDocument()
    expect(screen.getByText('El celular es obligatorio')).toBeInTheDocument()
    expect(screen.getByLabelText('Nombre completo *')).toHaveAttribute('aria-invalid', 'true')
  })

  it('registra un invitado y cierra el diálogo', async () => {
    const { user } = await renderPage()

    await user.click(screen.getAllByRole('button', { name: 'Nuevo participante' })[0])
    await user.type(screen.getByLabelText('Nombre completo *'), 'Diego Paz')
    await user.type(screen.getByLabelText('Celular / WhatsApp *'), '987000111')
    await user.click(screen.getByRole('button', { name: 'Registrar' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('marca en el formulario el campo que rechaza el backend', async () => {
    server.use(createParticipantInvalidPhoneHandler)
    const { user } = await renderPage()

    await user.click(screen.getAllByRole('button', { name: 'Nuevo participante' })[0])
    await user.type(screen.getByLabelText('Nombre completo *'), 'Diego Paz')
    await user.type(screen.getByLabelText('Celular / WhatsApp *'), '123')
    await user.click(screen.getByRole('button', { name: 'Registrar' }))

    expect(await screen.findByText('Número de celular no válido.')).toBeInTheDocument()
    expect(screen.getByLabelText('Celular / WhatsApp *')).toHaveAttribute('aria-invalid', 'true')
  })
})
