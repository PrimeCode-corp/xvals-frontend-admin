import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { assistantErrorHandler } from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import { renderWithProviders } from '@/test/render'

import { AssistantLauncher } from './AssistantLauncher'

async function openAssistant() {
  const utils = renderWithProviders(<AssistantLauncher />)
  await utils.user.click(screen.getByRole('button', { name: 'Abrir asistente virtual' }))
  return { ...utils, chat: screen.getByRole('region', { name: 'Asistente virtual XVals' }) }
}

describe('AssistantLauncher', () => {
  it('está cerrado hasta que se pulsa el botón', async () => {
    const { user } = renderWithProviders(<AssistantLauncher />)
    expect(
      screen.queryByRole('region', { name: 'Asistente virtual XVals' }),
    ).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Abrir asistente virtual' }))

    const chat = screen.getByRole('region', { name: 'Asistente virtual XVals' })
    expect(within(chat).getByText(/Soy tu asistente de/)).toBeInTheDocument()
  })

  it('solo sugiere simular un mensaje con el chat encendido', () => {
    const suggestion = { name: 'Simular mensaje de WhatsApp', hidden: true }
    const { unmount } = renderWithProviders(<AssistantLauncher />)
    expect(screen.queryByRole('button', suggestion)).not.toBeInTheDocument()
    unmount()

    renderWithProviders(<AssistantLauncher chatEnabled />)
    expect(screen.getByRole('button', suggestion)).toBeInTheDocument()
  })

  it('envía la consulta, muestra la respuesta con formato y las nuevas sugerencias', async () => {
    const { user, chat } = await openAssistant()

    await user.type(within(chat).getByLabelText('Consulta para el asistente'), '¿Cuántos van?')
    await user.click(within(chat).getByRole('button', { name: 'Enviar mensaje' }))

    expect(
      await within(chat).findByText('¿Cuántos van?', { selector: 'strong' }),
    ).toBeInTheDocument()
    expect(within(chat).getByText('3', { selector: 'code' })).toBeInTheDocument()
    expect(within(chat).getByRole('button', { name: 'Ver confirmados' })).toBeInTheDocument()
    expect(
      within(chat).queryByRole('button', { name: '¿Cuántos invitados van?' }),
    ).not.toBeInTheDocument()
  })

  it('una sugerencia se envía como consulta', async () => {
    const { user, chat } = await openAssistant()

    await user.click(within(chat).getByRole('button', { name: 'Estado de WhatsApp Meta' }))

    expect(
      await within(chat).findByText('Estado de WhatsApp Meta', { selector: 'strong' }),
    ).toBeInTheDocument()
  })

  it('si el backend no responde, lo avisa dentro del chat', async () => {
    server.use(assistantErrorHandler)
    const { user, chat } = await openAssistant()

    await user.type(within(chat).getByLabelText('Consulta para el asistente'), 'Hola')
    await user.click(within(chat).getByRole('button', { name: 'Enviar mensaje' }))

    expect(await within(chat).findByText(/no pude conectar con el servidor/)).toBeInTheDocument()
  })
})
