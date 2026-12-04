import { screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { TEST_WABA_TOKEN, testWabaHandler, wabaConfigHandlers } from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import { renderWithProviders } from '@/test/render'

import { integrationsKeys } from '../../../constants/integrations.keys'
import type { WabaConfig } from '../../../types/integrations.schemas'
import { WabaConfigCard } from './WabaConfigCard'

const MASKED_SAVED_TOKEN = 'EAAtok...1234'

async function renderCard(initialToken?: string) {
  server.use(...wabaConfigHandlers(initialToken), testWabaHandler)
  const utils = renderWithProviders(<WabaConfigCard />)
  const token = await screen.findByLabelText(/Access token permanente/)
  return { ...utils, token }
}

describe('WabaConfigCard', () => {
  it('no muestra el token guardado: el campo arranca vacío y solo se ve el enmascarado', async () => {
    const { user, token, queryClient } = await renderCard()

    expect(token).toHaveValue('')
    expect(screen.getByText(MASKED_SAVED_TOKEN)).toBeInTheDocument()

    // "Mostrar token" solo revela lo que se escriba: no hay nada guardado que enseñar
    await user.click(screen.getByRole('button', { name: 'Mostrar token' }))
    expect(token).toHaveValue('')
    expect(document.body).not.toHaveTextContent(TEST_WABA_TOKEN)
    expect(JSON.stringify(queryClient.getQueryData(integrationsKeys.wabaConfig()))).not.toContain(
      TEST_WABA_TOKEN,
    )
  })

  it('guarda otros cambios sin volver a escribir el token', async () => {
    const { user, queryClient } = await renderCard()

    const template = screen.getByLabelText('Nombre de la plantilla')
    await user.clear(template)
    await user.type(template, 'invitacion_xv_oficial')
    await user.click(screen.getByRole('button', { name: /Guardar credenciales/ }))

    await waitFor(() =>
      expect(
        queryClient.getQueryData<WabaConfig>(integrationsKeys.wabaConfig())?.template_name,
      ).toBe('invitacion_xv_oficial'),
    )
    expect(screen.queryByText('El access token es obligatorio')).not.toBeInTheDocument()
    // El token guardado sigue siendo el mismo
    expect(screen.getByText(MASKED_SAVED_TOKEN)).toBeInTheDocument()
  })

  it('un token nuevo se guarda y deja de verse en el formulario', async () => {
    const { user, token } = await renderCard()

    await user.type(token, 'EAAnuevo-token-de-meta-9999')
    await user.click(screen.getByRole('button', { name: /Guardar credenciales/ }))

    expect(await screen.findByText('EAAnue...9999')).toBeInTheDocument()
    expect(token).toHaveValue('')
    expect(screen.queryByText(MASKED_SAVED_TOKEN)).not.toBeInTheDocument()
  })

  it('sin token guardado, el token es obligatorio', async () => {
    const { user } = await renderCard('')

    expect(screen.getByRole('button', { name: /Probar conexión/ })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: /Guardar credenciales/ }))

    expect(await screen.findByText('El access token es obligatorio')).toBeInTheDocument()
  })

  it('prueba la conexión con el token guardado, sin escribirlo', async () => {
    const { user } = await renderCard()

    await user.click(screen.getByRole('button', { name: /Probar conexión/ }))

    expect(await screen.findByText('Probado con el token guardado')).toBeInTheDocument()
  })
})
