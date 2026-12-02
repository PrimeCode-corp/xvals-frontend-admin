import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import {
  createParticipantInvalidPhoneHandler,
  settingsHandlerWith,
  settingsWithoutDniHandler,
} from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import { renderWithProviders } from '@/test/render'

import { ParticipantsPage } from './participants'

async function renderPage() {
  const utils = renderWithProviders(<ParticipantsPage />)
  await screen.findByText('Ana Torres')
  return utils
}

describe('ParticipantsPage', () => {
  it('lista los invitados con su estado', async () => {
    await renderPage()

    const table = screen.getByRole('table')
    expect(within(table).getByText('Bruno Díaz')).toBeInTheDocument()
    expect(within(table).getByText('Carla Ruiz')).toBeInTheDocument()
    expect(within(table).getByText('Confirmado')).toBeInTheDocument()
    expect(within(table).getByText('No asistirá')).toBeInTheDocument()
  })

  it('marca a quienes les faltan datos y los filtra con "Datos incompletos"', async () => {
    const { user } = await renderPage()

    expect(screen.getByText('Faltan datos: celular')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Datos incompletos/ }))

    expect(screen.getByText('Carla Ruiz')).toBeInTheDocument()
    expect(screen.queryByText('Ana Torres')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Datos incompletos/ }))
  })

  it('pide los datos faltantes a los incompletos y muestra el resumen', async () => {
    const { user } = await renderPage()

    await user.click(screen.getByRole('button', { name: /Datos incompletos/ }))
    await user.click(screen.getByRole('button', { name: 'Pedir datos faltantes' }))

    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByText(/Se enviará un mensaje a 1 participante/)).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Enviar' }))

    expect(await within(dialog).findByText('Enviados')).toBeInTheDocument()
    expect(within(dialog).getByLabelText('Resumen del envío')).toHaveTextContent('1Enviados')
    await user.click(within(dialog).getByRole('button', { name: 'Cerrar' }))
    await user.click(screen.getByRole('button', { name: /Datos incompletos/ }))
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

    expect(await screen.findByText('Los nombres son obligatorios')).toBeInTheDocument()
    expect(screen.getByText('El apellido paterno es obligatorio')).toBeInTheDocument()
    expect(screen.getByText('El DNI es obligatorio')).toBeInTheDocument()
    // Por defecto, correo y celular son obligatorios
    expect(screen.getByText('El correo es obligatorio')).toBeInTheDocument()
    expect(screen.getByText('El celular es obligatorio')).toBeInTheDocument()
    expect(screen.getByLabelText('Nombres *')).toHaveAttribute('aria-invalid', 'true')
    // El apellido materno es opcional
    expect(screen.getByLabelText('Apellido materno')).not.toHaveAttribute('aria-invalid', 'true')
  })

  async function completar(
    user: Awaited<ReturnType<typeof renderPage>>['user'],
    celular = '987000111',
  ) {
    await user.click(screen.getAllByRole('button', { name: 'Nuevo participante' })[0])
    await user.type(screen.getByLabelText('Nombres *'), 'Diego')
    await user.type(screen.getByLabelText('Apellido paterno *'), 'Paz')
    await user.type(screen.getByLabelText('Celular / WhatsApp *'), celular)
    await user.type(screen.getByLabelText('Correo electrónico *'), 'diego@correo.com')
  }

  it('con el correo opcional en Ajustes, registra solo con el celular', async () => {
    server.use(settingsHandlerWith({ correo_obligatorio: false }))
    const { user } = await renderPage()

    await user.click(screen.getAllByRole('button', { name: 'Nuevo participante' })[0])
    // Sin asterisco: el correo no es obligatorio
    expect(await screen.findByLabelText('Correo electrónico')).toBeInTheDocument()
    await user.type(screen.getByLabelText('Nombres *'), 'Elsa')
    await user.type(screen.getByLabelText('Apellido paterno *'), 'Ríos')
    await user.type(screen.getByLabelText('Celular / WhatsApp *'), '987000222')
    await user.type(screen.getByLabelText('DNI *'), '87654321')
    await user.click(screen.getByRole('button', { name: 'Registrar' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('sin solicitar DNI, el formulario no lo muestra ni lo exige', async () => {
    server.use(settingsWithoutDniHandler)
    const { user } = await renderPage()

    await completar(user)
    await waitFor(() => expect(screen.queryByLabelText('DNI *')).not.toBeInTheDocument())
    await user.click(screen.getByRole('button', { name: 'Registrar' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('registra un invitado y cierra el diálogo', async () => {
    const { user } = await renderPage()

    await completar(user)
    await user.type(screen.getByLabelText('DNI *'), '12345678')
    await user.click(screen.getByRole('button', { name: 'Registrar' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('el DNI acepta solo dígitos y exige 8', async () => {
    const { user } = await renderPage()

    await completar(user)
    await user.type(screen.getByLabelText('DNI *'), '12ab34')
    expect(screen.getByLabelText('DNI *')).toHaveValue('1234')
    await user.click(screen.getByRole('button', { name: 'Registrar' }))
    expect(await screen.findByText('El DNI debe tener 8 dígitos')).toBeInTheDocument()

    await user.type(screen.getByLabelText('DNI *'), '5678')
    await user.click(screen.getByRole('button', { name: 'Registrar' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('importa un Excel, resume el resultado y permite corregir las filas con error', async () => {
    const { user } = await renderPage()

    await user.click(screen.getByRole('button', { name: 'Importar Excel' }))
    const dialog = screen.getByRole('dialog')
    const excel = new File(['x'], 'participantes.xlsx', {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    })
    await user.upload(within(dialog).getByLabelText('Archivo Excel'), excel)
    await user.click(within(dialog).getByRole('button', { name: 'Importar' }))

    // Resumen: 2 importados, 1 ya registrado y solo la fila con error en la vista previa
    const resumen = await within(dialog).findByLabelText('Resumen de la importación')
    expect(within(resumen).getByText('Importados').previousSibling).toHaveTextContent('2')
    expect(within(resumen).getByText('Ya registrados').previousSibling).toHaveTextContent('1')
    expect(within(dialog).getByText('1 fila no se pudo importar')).toBeInTheDocument()
    const table = within(dialog).getByRole('table', { name: 'Filas por corregir' })
    expect(within(table).getAllByRole('row')).toHaveLength(2) // encabezado + 1 fila
    expect(within(table).getByLabelText('Nombres (fila 5)')).toHaveValue('Elsa')
    expect(within(table).getByLabelText('DNI (fila 5)')).toHaveAttribute('aria-invalid', 'true')
    expect(within(table).getByText('Ingresa el DNI.')).toBeInTheDocument()

    // Valida en el navegador con las reglas del registro antes de reintentar
    await user.click(within(dialog).getByRole('button', { name: 'Importar fila corregida' }))
    expect(await within(table).findByText('El DNI es obligatorio')).toBeInTheDocument()

    await user.type(within(table).getByLabelText('DNI (fila 5)'), '45678912')
    const correo = within(table).getByLabelText('Correo (fila 5)')
    await user.clear(correo)
    await user.type(correo, 'elsa@correo.com')
    await user.click(within(dialog).getByRole('button', { name: 'Importar fila corregida' }))

    expect(await within(dialog).findByText('Importación terminada')).toBeInTheDocument()
    expect(within(resumen).getByText('Importados').previousSibling).toHaveTextContent('3')
    expect(within(dialog).queryByRole('table')).not.toBeInTheDocument()
  })

  it('se puede descartar una fila que no se quiere importar', async () => {
    const { user } = await renderPage()

    await user.click(screen.getByRole('button', { name: 'Importar Excel' }))
    const dialog = screen.getByRole('dialog')
    await user.upload(
      within(dialog).getByLabelText('Archivo Excel'),
      new File(['x'], 'p.xlsx', { type: 'application/octet-stream' }),
    )
    await user.click(within(dialog).getByRole('button', { name: 'Importar' }))
    await user.click(await within(dialog).findByRole('button', { name: 'Descartar fila 5' }))

    expect(within(dialog).getByText('Importación terminada')).toBeInTheDocument()
  })

  it('elimina varios participantes seleccionados', async () => {
    const { user } = await renderPage()

    expect(screen.queryByRole('button', { name: /Eliminar seleccionados/ })).not.toBeInTheDocument()
    await user.click(screen.getByRole('checkbox', { name: 'Seleccionar a Ana Torres' }))
    await user.click(screen.getByRole('checkbox', { name: 'Seleccionar a Bruno Díaz' }))
    expect(screen.getByText('2 seleccionados')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Eliminar seleccionados/ }))
    const dialog = await screen.findByRole('alertdialog')
    expect(within(dialog).getByText('¿Eliminar 2 participantes?')).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Eliminar' }))

    // Al eliminar se cierra la confirmación y se limpia la selección
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(screen.queryByText('2 seleccionados')).not.toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: 'Seleccionar a Ana Torres' })).not.toBeChecked()
  })

  it('selecciona y deselecciona toda la página desde el encabezado', async () => {
    const { user } = await renderPage()

    const header = screen.getByRole('checkbox', {
      name: 'Seleccionar los participantes de esta página',
    })
    await user.click(header)
    expect(screen.getByText('3 seleccionados')).toBeInTheDocument()
    await user.click(header)
    expect(screen.queryByText(/seleccionados/)).not.toBeInTheDocument()
  })

  it('marca en el formulario el campo que rechaza el backend', async () => {
    server.use(createParticipantInvalidPhoneHandler)
    const { user } = await renderPage()

    await completar(user, '123')
    await user.type(screen.getByLabelText('DNI *'), '12345678')
    await user.click(screen.getByRole('button', { name: 'Registrar' }))

    expect(await screen.findByText('Número de celular no válido.')).toBeInTheDocument()
    expect(screen.getByLabelText('Celular / WhatsApp *')).toHaveAttribute('aria-invalid', 'true')
  })
})
