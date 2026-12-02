import { screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { renderWithProviders } from '@/test/render'

import { SettingsPage } from './settings'

describe('SettingsPage', () => {
  it('muestra "Solicitar DNI" activado y permite desactivarlo', async () => {
    const { user } = renderWithProviders(<SettingsPage />)

    const toggle = await screen.findByRole('switch', { name: 'Solicitar DNI' })
    expect(toggle).toBeChecked()
    expect(screen.getByText(/se ocultan pero no se borran/)).toBeInTheDocument()

    await user.click(toggle)

    // Queda desactivado con lo que devuelve el backend, ya sin guardar
    await waitFor(() => expect(toggle).toBeEnabled())
    expect(toggle).not.toBeChecked()
  })
})
