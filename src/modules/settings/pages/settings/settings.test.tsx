import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import {
  settingsHandlerWith,
  updateSettingsHandlerWith,
  updateSettingsInvalidDeadlineHandler,
} from '@/test/msw/handlers'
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
    expect(screen.getByText(/El correo y el celular son siempre obligatorios/)).toBeInTheDocument()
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

  it('muestra correo y celular siempre activos y obligatorios, sin poder cambiarlos', async () => {
    await renderSettings()

    for (const title of ['Correo electrónico', 'Celular / WhatsApp']) {
      const row = screen.getByText(title).parentElement!.parentElement!
      expect(within(row).getAllByText('Siempre')).toHaveLength(2)
    }
    expect(screen.queryByRole('switch', { name: /Correo|Celular/ })).not.toBeInTheDocument()
    expect(screen.getByText(/los registras tú y no\s+se le piden al invitado/)).toBeInTheDocument()
  })

  it('funciona igual si el backend aún manda las claves de correo y celular', async () => {
    server.use(settingsHandlerWith({ correo_obligatorio: true, telefono_obligatorio: false }))
    await renderSettings()

    expect(screen.getByRole('switch', { name: 'DNI: obligatorio' })).toBeChecked()
    expect(screen.queryByRole('switch', { name: /Correo|Celular/ })).not.toBeInTheDocument()
  })
})

describe('SettingsPage · fecha límite para responder', () => {
  const LABEL = 'Fecha límite para responder (hora de Lima)'
  const SAVE = 'Guardar fecha límite'
  const deadlineInput = () => screen.getByLabelText(LABEL)
  const setDeadline = (value: string) => fireEvent.change(deadlineInput(), { target: { value } })

  function recordPatches() {
    const bodies: Record<string, unknown>[] = []
    server.use(updateSettingsHandlerWith((body) => bodies.push(body)))
    return bodies
  }

  it('muestra la fecha y la hora del evento tal como vienen, sin pasarlas a otra zona', async () => {
    server.use(settingsHandlerWith({ fecha_limite_respuesta: '2999-12-20T18:00:00-05:00' }))
    await renderSettings()

    expect(await screen.findByDisplayValue('2999-12-20T18:00')).toBe(deadlineInput())
    expect(
      screen.getByText('Cierra el 20 de diciembre de 2999, 6:00 p. m. (hora de Lima).'),
    ).toBeInTheDocument()
    expect(screen.getByText('Abierto')).toBeInTheDocument()
  })

  it('sin fecha, el plazo no tiene límite', async () => {
    await renderSettings()

    expect(deadlineInput()).toHaveValue('')
    expect(screen.getByText(/Sin fecha límite/)).toBeInTheDocument()
    expect(screen.getByText(/quien ya respondió sigue viendo su confirmación/)).toBeInTheDocument()
  })

  it('guarda una fecha futura sin desfase de zona', async () => {
    const bodies = recordPatches()
    const { user } = await renderSettings()

    setDeadline('2999-01-10T20:30')
    await user.click(screen.getByRole('button', { name: SAVE }))

    expect(
      await screen.findByText('Cierra el 10 de enero de 2999, 8:30 p. m. (hora de Lima).'),
    ).toBeInTheDocument()
    expect(bodies).toEqual([{ fecha_limite_respuesta: '2999-01-10T20:30' }])
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('al vaciarla envía null (sin límite)', async () => {
    server.use(settingsHandlerWith({ fecha_limite_respuesta: '2999-12-20T18:00:00-05:00' }))
    const bodies = recordPatches()
    const { user } = await renderSettings()
    await screen.findByDisplayValue('2999-12-20T18:00')

    await user.click(screen.getByRole('button', { name: 'Quitar fecha' }))
    await user.click(screen.getByRole('button', { name: SAVE }))

    expect(await screen.findByText(/Sin fecha límite/)).toBeInTheDocument()
    expect(bodies).toEqual([{ fecha_limite_respuesta: null }])
  })

  it('con una fecha pasada pide confirmar antes de cerrar las respuestas', async () => {
    const bodies = recordPatches()
    const { user } = await renderSettings()

    setDeadline('2020-01-10T18:00')
    await user.click(screen.getByRole('button', { name: SAVE }))

    const dialog = await screen.findByRole('alertdialog')
    expect(dialog).toHaveTextContent(/las respuestas se cerrarán de inmediato/)
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(bodies).toEqual([])

    await user.click(screen.getByRole('button', { name: SAVE }))
    await user.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', {
        name: 'Cerrar las respuestas',
      }),
    )
    expect(
      await screen.findByText('Cerró el 10 de enero de 2020, 6:00 p. m. (hora de Lima).'),
    ).toBeInTheDocument()
    expect(screen.getByText('Cerrado')).toBeInTheDocument()
    expect(bodies).toEqual([{ fecha_limite_respuesta: '2020-01-10T18:00' }])
  })

  it('marca en el campo el error del backend', async () => {
    server.use(updateSettingsInvalidDeadlineHandler)
    const { user } = await renderSettings()

    setDeadline('2999-01-10T20:30')
    await user.click(screen.getByRole('button', { name: SAVE }))

    expect(await screen.findByText('Formato de fecha no válido.')).toBeInTheDocument()
    expect(deadlineInput()).toHaveAttribute('aria-invalid', 'true')
  })
})
