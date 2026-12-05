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
    // Nombres y apellido paterno no se configuran: siempre activos y obligatorios
    expect(
      screen.queryByRole('switch', { name: 'Apellido paterno: activo' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('switch', { name: 'Apellido paterno: obligatorio' }),
    ).not.toBeInTheDocument()
    // Nombres no se configura
    expect(screen.getByText('Nombres')).toBeInTheDocument()
    expect(screen.queryByRole('switch', { name: 'Nombres: activo' })).not.toBeInTheDocument()
    expect(screen.getByRole('switch', { name: 'DNI: obligatorio' })).toBeChecked()
    expect(screen.getByRole('switch', { name: 'Apellido materno: obligatorio' })).not.toBeChecked()
    expect(screen.getByText(/lo guardado se oculta, pero no se borra/)).toBeInTheDocument()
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

  it('sin modos de registro: Obligatorio rige el formulario del invitado', async () => {
    await renderSettings()

    expect(screen.queryByRole('radio')).not.toBeInTheDocument()
    expect(screen.getByText(/confirmar su asistencia sin él/)).toBeInTheDocument()
    expect(screen.getByText(/En el panel solo necesitas su correo o celular/)).toBeInTheDocument()
  })

  it('muestra aparte las preguntas del formulario de confirmación', async () => {
    const { user } = await renderSettings()

    expect(screen.getByText('Preguntas del formulario de confirmación')).toBeInTheDocument()
    // La edad no se configura: siempre activa y obligatoria
    expect(screen.getByText('Edad')).toBeInTheDocument()
    expect(screen.queryByRole('switch', { name: /Edad/ })).not.toBeInTheDocument()
    expect(screen.getByRole('switch', { name: 'Alergias: activo' })).toBeChecked()
    expect(screen.getByRole('switch', { name: 'Alergias: obligatorio' })).not.toBeChecked()
    expect(
      screen.getByRole('switch', { name: 'Palabras para la quinceañera: activo' }),
    ).toBeChecked()

    // Desactivada, su "Obligatorio" queda en gris
    await user.click(screen.getByRole('switch', { name: 'Alergias: activo' }))
    expect(screen.getByRole('switch', { name: 'Alergias: obligatorio' })).toHaveAttribute(
      'data-disabled',
    )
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

  it('no presenta correo ni celular como datos configurables: los registra el anfitrión', async () => {
    await renderSettings()

    expect(screen.queryByText('Correo electrónico')).not.toBeInTheDocument()
    expect(screen.queryByText('Celular / WhatsApp')).not.toBeInTheDocument()
    expect(screen.queryByRole('switch', { name: /Correo|Celular/ })).not.toBeInTheDocument()
    expect(screen.getByText(/los registras tú y no se le piden al invitado/)).toBeInTheDocument()
  })

  it('funciona igual si el backend aún manda las claves de correo y celular', async () => {
    server.use(settingsHandlerWith({ correo_obligatorio: true, telefono_obligatorio: false }))
    await renderSettings()

    expect(screen.getByRole('switch', { name: 'DNI: obligatorio' })).toBeChecked()
    expect(screen.queryByRole('switch', { name: /Correo|Celular/ })).not.toBeInTheDocument()
  })
})
