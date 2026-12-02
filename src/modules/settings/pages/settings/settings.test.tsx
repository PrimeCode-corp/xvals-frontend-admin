import { screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { settingsHandlerWith } from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import { renderWithProviders } from '@/test/render'

import { SettingsPage } from './settings'

async function renderSettings() {
  const utils = renderWithProviders(<SettingsPage />)
  await screen.findByRole('switch', { name: 'DNI: activo' })
  return utils
}

describe('SettingsPage', () => {
  it('muestra cada campo con sus interruptores "Activo" y "Obligatorio"', async () => {
    await renderSettings()

    expect(screen.getByRole('switch', { name: 'DNI: activo' })).toBeChecked()
    expect(screen.getByRole('switch', { name: 'DNI: obligatorio' })).toBeChecked()
    expect(screen.getByRole('switch', { name: 'Apellido materno: obligatorio' })).not.toBeChecked()
    expect(screen.getByText(/se ocultan pero no se borran/)).toBeInTheDocument()
  })

  it('al desactivar un campo, su "Obligatorio" queda deshabilitado; y guarda', async () => {
    const { user } = await renderSettings()

    await user.click(screen.getByRole('switch', { name: 'DNI: activo' }))
    const required = screen.getByRole('switch', { name: 'DNI: obligatorio' })
    expect(required).toHaveAttribute('data-disabled')
    expect(required).not.toBeChecked()

    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }))
    // Guardado: el formulario vuelve a estar sin cambios
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Guardar cambios' })).toBeDisabled(),
    )
    expect(screen.getByRole('switch', { name: 'DNI: activo' })).not.toBeChecked()
  })

  it('avisa cuántos participantes tienen datos faltantes, con enlace a la lista', async () => {
    server.use(settingsHandlerWith({ faltantes: { dni: 0, telefono: 12, total: 12 } }))
    renderWithProviders(<SettingsPage incompleteParticipantsHref="/participantes?incompletos=1" />)

    expect(
      await screen.findByText(/12 participantes tienen datos faltantes: 12 sin celular\./),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ver' })).toHaveAttribute(
      'href',
      '/participantes?incompletos=1',
    )
  })

  it('correo y celular no se desactivan, y al menos uno debe ser obligatorio', async () => {
    const { user } = await renderSettings()

    expect(
      screen.queryByRole('switch', { name: 'Correo electrónico: activo' }),
    ).not.toBeInTheDocument()
    await user.click(screen.getByRole('switch', { name: 'Correo electrónico: obligatorio' }))
    await user.click(screen.getByRole('switch', { name: 'Celular / WhatsApp: obligatorio' }))
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    expect(
      await screen.findByText('El correo o el celular (al menos uno) debe ser obligatorio.'),
    ).toBeInTheDocument()
  })
})
