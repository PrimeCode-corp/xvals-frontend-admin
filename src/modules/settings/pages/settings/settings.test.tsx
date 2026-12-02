import { screen, waitFor, within } from '@testing-library/react'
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
    expect(
      screen.getByText(/lo que ya estaba guardado se oculta, pero no se borra/),
    ).toBeInTheDocument()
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

  it('el modo de registro va arriba y cambiarlo no toca la tabla de Activo y Obligatorio', async () => {
    const { user } = await renderSettings()
    const switchesBefore = screen.getAllByRole('switch').length

    expect(screen.getByRole('radio', { name: /Registro interno/ })).toBeChecked()
    expect(screen.getByText('Los llenas tú al registrar.', { exact: false })).toBeInTheDocument()
    await user.click(screen.getByRole('radio', { name: /Registro externo/ }))

    // Misma tabla en ambos modos: ni columnas nuevas ni casillas cambiadas
    expect(screen.getAllByRole('switch')).toHaveLength(switchesBefore)
    expect(screen.queryByText('Formulario')).not.toBeInTheDocument()
    expect(screen.queryByRole('switch', { name: 'Nombres: obligatorio' })).not.toBeInTheDocument()
    expect(screen.getByRole('switch', { name: 'DNI: obligatorio' })).toBeChecked()
    expect(
      screen.getByText(
        /Los llena el invitado en su formulario; tú solo registras su correo o WhatsApp\./,
      ),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }))
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Guardar cambios' })).toBeDisabled(),
    )
    expect(screen.getByRole('radio', { name: /Registro externo/ })).toBeChecked()
  })

  it('muestra aparte las preguntas del formulario de confirmación', async () => {
    const { user } = await renderSettings()

    expect(screen.getByText('Preguntas del formulario de confirmación')).toBeInTheDocument()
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

  it('agrupa correo y celular con la regla "al menos uno" como información, no como error', async () => {
    await renderSettings()

    const group = screen.getByRole('group', {
      name: /Cada invitado debe tener al menos uno: correo o celular/,
    })
    expect(
      within(group).getByRole('switch', { name: 'Correo electrónico: obligatorio' }),
    ).toBeInTheDocument()
    expect(
      within(group).getByRole('switch', { name: 'Celular / WhatsApp: obligatorio' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('switch', { name: 'Correo electrónico: activo' }),
    ).not.toBeInTheDocument()
  })

  // Las cuatro combinaciones se guardan: ninguna deja el contacto sin control
  it.each([
    ['correo y celular obligatorios', true, true],
    ['solo correo obligatorio', true, false],
    ['solo celular obligatorio', false, true],
    ['ambos opcionales', false, false],
  ])('guarda %s', async (_, correo, telefono) => {
    const { user } = await renderSettings()

    const correoSwitch = screen.getByRole('switch', { name: 'Correo electrónico: obligatorio' })
    const telefonoSwitch = screen.getByRole('switch', { name: 'Celular / WhatsApp: obligatorio' })
    if (!correo) await user.click(correoSwitch)
    if (!telefono) await user.click(telefonoSwitch)
    // Sin cambios (ambos obligatorios, el valor por defecto) se fuerza un cambio para poder guardar
    if (correo && telefono) {
      await user.click(screen.getByRole('switch', { name: 'DNI: obligatorio' }))
    }

    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }))
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Guardar cambios' })).toBeDisabled(),
    )
    expect(correoSwitch).toHaveAttribute('aria-checked', String(correo))
    expect(telefonoSwitch).toHaveAttribute('aria-checked', String(telefono))
    expect(screen.queryByText(/debe ser obligatorio/)).not.toBeInTheDocument()
  })
})
