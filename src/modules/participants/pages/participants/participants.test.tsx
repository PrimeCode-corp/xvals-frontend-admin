import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import type { AppSettings } from '@/modules/settings'
import {
  createParticipantInvalidPhoneHandler,
  guestFormModeParticipantsHandler,
  requestMissingDataWithPendingHandler,
  requestMissingDataWithNotAttendingHandler,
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

/** Etiquetas de los campos del formulario, en el orden en que aparecen (y se tabulan). */
function fieldOrder(container: HTMLElement): string[] {
  return Array.from(container.querySelectorAll('label[for]')).map(
    (l) => l.textContent?.trim() ?? '',
  )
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

    expect(screen.getByText('Faltan datos: correo')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Datos incompletos/ }))

    expect(screen.getByText('Bruno Díaz')).toBeInTheDocument()
    expect(screen.queryByText('Ana Torres')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Datos incompletos/ }))
  })

  // Los que no asistirán quedan fuera de la validación de datos faltantes: el backend los manda
  // con `datos_faltantes: []` aunque tengan campos vacíos, y el panel no los marca.
  it('no marca ni ofrece pedir datos a quien no asistirá, aunque le falten datos', async () => {
    const { user } = await renderPage()
    const table = screen.getByRole('table')
    const carla = within(table).getByText('Carla Ruiz').closest('tr')!

    // Sin celular y "No asistirá", pero sin etiqueta "Faltan datos"
    expect(within(carla).getByText('Sin teléfono')).toBeInTheDocument()
    expect(within(carla).getByText('No asistirá')).toBeInTheDocument()
    expect(within(carla).queryByText(/Faltan datos/)).not.toBeInTheDocument()

    // Fuera del contador y del filtro de incompletos
    expect(screen.getByRole('button', { name: /Datos incompletos/ })).toHaveTextContent('1')
    await user.click(screen.getByRole('button', { name: /Datos incompletos/ }))
    expect(screen.queryByText('Carla Ruiz')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Datos incompletos/ }))

    // Sin la acción "Pedir datos faltantes" en su menú
    await user.click(screen.getByRole('button', { name: 'Más acciones para Carla Ruiz' }))
    expect(
      await screen.findByRole('menuitem', { name: /Revertir a pendiente/ }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('menuitem', { name: /Pedir datos faltantes/ }),
    ).not.toBeInTheDocument()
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
    expect(within(dialog).queryByText(/no asistir/)).not.toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Cerrar' }))
    await user.click(screen.getByRole('button', { name: /Datos incompletos/ }))
  })

  // Regresión: con el registro externo, un dato guardado no debe figurar como faltante.
  // El panel solo muestra `datos_faltantes` del backend: no recalcula con la configuración.
  it.each<[string, Partial<AppSettings>]>([
    ['registro externo con la configuración por defecto', { modo_formulario: true }],
    [
      'registro externo con apellido materno obligatorio',
      { modo_formulario: true, ap_materno_obligatorio: true },
    ],
    [
      'registro externo con apellido materno inactivo (llega en null)',
      { modo_formulario: true, ap_materno_activo: false },
    ],
  ])('no marca incompleto a quien el backend no reporta faltantes (%s)', async (_, settings) => {
    server.use(settingsHandlerWith(settings))
    const { user } = await renderPage()

    // Solo Bruno trae `datos_faltantes` en la respuesta; Ana y Carla traen []
    expect(screen.getAllByText(/Faltan datos:/)).toHaveLength(1)
    expect(screen.getByRole('button', { name: /Datos incompletos/ })).toHaveTextContent('1')
    await user.click(screen.getByRole('button', { name: /Datos incompletos/ }))
    expect(screen.queryByText('Ana Torres')).not.toBeInTheDocument()
    expect(screen.queryByText('Carla Ruiz')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Datos incompletos/ }))
  })

  it('al editar a quien no tiene faltantes en registro externo, no marca ningún dato como faltante', async () => {
    server.use(settingsHandlerWith({ modo_formulario: true, ap_materno_obligatorio: false }))
    const { user } = await renderPage()

    await user.click(screen.getByRole('button', { name: 'Editar datos de Ana Torres' }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).queryByText('Falta este dato: complétalo')).not.toBeInTheDocument()
    expect(within(dialog).queryByText('Lo completa el invitado')).not.toBeInTheDocument()
    // Editar comparte el formulario: mismo orden que al registrar en registro externo
    expect(fieldOrder(dialog).slice(0, 3)).toEqual([
      'Celular / WhatsApp',
      'Correo electrónico',
      'Pases extra',
    ])
    expect(within(dialog).getByRole('group', { name: 'Campos opcionales' })).toBeInTheDocument()
  })

  it('en el resumen de "Pedir datos faltantes" muestra los omitidos que no asistirán', async () => {
    server.use(requestMissingDataWithNotAttendingHandler)
    const { user } = await renderPage()

    await user.click(screen.getByRole('button', { name: /Datos incompletos/ }))
    await user.click(screen.getByRole('button', { name: 'Pedir datos faltantes' }))
    const dialog = screen.getByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Enviar' }))

    expect(await within(dialog).findByText('2 omitidos (no asistirán).')).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Cerrar' }))
    await user.click(screen.getByRole('button', { name: /Datos incompletos/ }))
  })

  it('con registro externo, no marca a los pendientes y muestra al que no tiene nombre', async () => {
    server.use(settingsHandlerWith({ modo_formulario: true }), guestFormModeParticipantsHandler)
    const { user } = await renderPage()
    const table = screen.getByRole('table')

    // Sin nombre: se identifica por su celular, con avatar "?"
    const row = within(table).getByText('Sin nombre · +51987654000').closest('tr')!
    expect(within(row).getByText('?')).toBeInTheDocument()
    expect(within(row).getByText('+51987654000')).toBeInTheDocument()
    expect(within(row).queryByText(/null/)).not.toBeInTheDocument()

    // Pendiente: sin etiqueta "Faltan datos"; solo Ana (confirmada) la tiene
    expect(within(row).queryByText(/Faltan datos/)).not.toBeInTheDocument()
    expect(screen.getAllByText(/Faltan datos:/)).toHaveLength(1)
    expect(screen.getByRole('button', { name: /Datos incompletos/ })).toHaveTextContent('1')

    await user.click(screen.getByRole('button', { name: /Datos incompletos/ }))
    expect(screen.getByText('Ana Torres')).toBeInTheDocument()
    expect(screen.queryByText('Sin nombre · +51987654000')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Datos incompletos/ }))

    // Sin la acción "Pedir datos faltantes" en su menú
    await user.click(
      screen.getByRole('button', { name: 'Más acciones para Sin nombre · +51987654000' }),
    )
    expect(
      await screen.findByRole('menuitem', { name: /Marcar como confirmado/ }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('menuitem', { name: /Pedir datos faltantes/ }),
    ).not.toBeInTheDocument()
  })

  it('en el resumen de "Pedir datos faltantes" muestra los omitidos que aún no responden', async () => {
    server.use(requestMissingDataWithPendingHandler)
    const { user } = await renderPage()

    await user.click(screen.getByRole('button', { name: /Datos incompletos/ }))
    await user.click(screen.getByRole('button', { name: 'Pedir datos faltantes' }))
    const dialog = screen.getByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Enviar' }))

    expect(await within(dialog).findByText('3 omitidos (aún no responden).')).toBeInTheDocument()
    expect(within(dialog).queryByText(/no asistir/)).not.toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Cerrar' }))
    await user.click(screen.getByRole('button', { name: /Datos incompletos/ }))
  })

  it('a quien tiene la invitación bloqueada no le ofrece enviarla, sino completar o pedir sus datos', async () => {
    const { user } = await renderPage()
    const table = screen.getByRole('table')
    const row = within(table).getByText('Bruno Díaz').closest('tr')!

    // Una sola señal: la etiqueta "Faltan datos" con candado y el motivo como tooltip
    const badge = within(row)
      .getByText(/Faltan datos: correo/)
      .closest('[title]')!
    expect(badge).toHaveAttribute('title', 'Invitación bloqueada hasta completar los datos')

    const whatsapp = within(row).getByRole('button', {
      name: 'Enviar invitación por WhatsApp a Bruno Díaz',
    })
    expect(whatsapp).toBeDisabled()
    expect(whatsapp).toHaveAttribute('title', 'Invitación bloqueada hasta completar los datos')
    expect(
      within(row).getByRole('button', { name: 'Enviar invitación por correo a Bruno Díaz' }),
    ).toBeDisabled()

    await user.click(within(row).getByRole('button', { name: 'Más acciones para Bruno Díaz' }))
    expect(await screen.findByRole('menuitem', { name: /Completar datos/ })).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: /Pedir datos faltantes/ })).toBeInTheDocument()
    await user.click(screen.getByRole('menuitem', { name: /Completar datos/ }))
    expect(await screen.findByRole('dialog')).toHaveTextContent('Editar participante')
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

  it('con registro externo, registra solo con el celular', async () => {
    // Activo y Obligatorio por defecto: no cambian al encender el modo
    server.use(settingsHandlerWith({ modo_formulario: true }))
    const { user } = await renderPage()

    await user.click(screen.getAllByRole('button', { name: 'Nuevo participante' })[0])
    const dialog = await screen.findByRole('dialog')
    await within(dialog).findByLabelText('Nombres')

    // Primero lo que llena el anfitrión: celular, correo y pases extra; el foco arranca en el celular
    expect(fieldOrder(dialog)).toEqual([
      'Celular / WhatsApp',
      'Correo electrónico',
      'Pases extra',
      'Nombres',
      'Apellido paterno',
      'Apellido materno',
      'DNI',
      'Notas internas',
    ])
    expect(within(dialog).getByLabelText('Celular / WhatsApp')).toHaveFocus()

    // Después, "Campos opcionales" (sin asteriscos), explicado una sola vez
    const optional = within(dialog).getByRole('group', { name: 'Campos opcionales' })
    expect(
      within(optional).getByText('Si no los llenas, los completará el invitado en su formulario.'),
    ).toBeInTheDocument()
    expect(within(optional).getByLabelText('Nombres')).toBeInTheDocument()
    expect(within(optional).getByLabelText('DNI')).toBeInTheDocument()
    expect(within(optional).queryByLabelText('Celular / WhatsApp')).not.toBeInTheDocument()
    expect(within(dialog).queryByText('Lo completa el invitado')).not.toBeInTheDocument()

    // Sin correo ni celular: el error se marca en ambos
    await user.click(screen.getByRole('button', { name: 'Registrar' }))
    expect(
      await screen.findAllByText('Ingresa el correo o el celular (al menos uno).'),
    ).toHaveLength(2)

    await user.type(screen.getByLabelText('Celular / WhatsApp'), '987000444')
    await user.click(screen.getByRole('button', { name: 'Registrar' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('con registro interno, el formulario conserva su orden y sin "Campos opcionales"', async () => {
    const { user } = await renderPage()

    await user.click(screen.getAllByRole('button', { name: 'Nuevo participante' })[0])
    const dialog = await screen.findByRole('dialog')

    expect(fieldOrder(dialog)).toEqual([
      'Nombres *',
      'Apellido paterno *',
      'Apellido materno',
      'Celular / WhatsApp *',
      'Correo electrónico *',
      'DNI *',
      'Pases extra',
      'Notas internas',
    ])
    expect(within(dialog).getByLabelText('Nombres *')).toHaveFocus()
    expect(within(dialog).queryByText('Campos opcionales')).not.toBeInTheDocument()
  })

  it('registro interno con correo y celular opcionales: exige al menos uno', async () => {
    server.use(settingsHandlerWith({ correo_obligatorio: false, telefono_obligatorio: false }))
    const { user } = await renderPage()

    await user.click(screen.getAllByRole('button', { name: 'Nuevo participante' })[0])
    // Sin asterisco en ninguno de los dos, con la ayuda de contacto conjunta
    const correo = await screen.findByLabelText('Correo electrónico')
    expect(screen.getByLabelText('Celular / WhatsApp')).toBeInTheDocument()
    expect(screen.getByText('Ingresa al menos uno: correo o celular')).toBeInTheDocument()

    await user.type(screen.getByLabelText('Nombres *'), 'Elsa')
    await user.type(screen.getByLabelText('Apellido paterno *'), 'Ríos')
    await user.type(screen.getByLabelText('DNI *'), '11223344')
    await user.click(screen.getByRole('button', { name: 'Registrar' }))
    expect(
      await screen.findAllByText('Ingresa el correo o el celular (al menos uno).'),
    ).toHaveLength(2)
    expect(correo).toHaveAttribute('aria-invalid', 'true')

    await user.type(correo, 'elsa@correo.com')
    await user.click(screen.getByRole('button', { name: 'Registrar' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  // ---------- Registro interno: los formularios siguen Ajustes (Activo / Obligatorio) ----------

  it('nuevo participante con DNI inactivo y apellido materno obligatorio', async () => {
    server.use(settingsHandlerWith({ dni_activo: false, ap_materno_obligatorio: true }))
    const { user } = await renderPage()

    await completar(user)
    const dialog = screen.getByRole('dialog')
    await within(dialog).findByLabelText('Apellido materno *')
    expect(within(dialog).queryByLabelText(/^DNI/)).not.toBeInTheDocument()
    // En registro interno el invitado no completa datos: sin esa ayuda en el materno
    expect(within(dialog).queryByText(/el invitado lo completa/)).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Registrar' }))
    expect(await screen.findByText('El apellido materno es obligatorio')).toBeInTheDocument()

    await user.type(screen.getByLabelText('Apellido materno *'), 'Luna')
    await user.click(screen.getByRole('button', { name: 'Registrar' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('nuevo participante con todo opcional salvo el celular', async () => {
    server.use(settingsHandlerWith({ correo_obligatorio: false, dni_obligatorio: false }))
    const { user } = await renderPage()

    await user.click(screen.getAllByRole('button', { name: 'Nuevo participante' })[0])
    const dialog = await screen.findByRole('dialog')
    await within(dialog).findByLabelText('DNI')
    expect(within(dialog).getByLabelText('Correo electrónico')).toBeInTheDocument()
    expect(within(dialog).getByLabelText('Apellido materno')).toBeInTheDocument()

    await user.type(screen.getByLabelText('Nombres *'), 'Elsa')
    await user.type(screen.getByLabelText('Apellido paterno *'), 'Ríos')
    await user.click(screen.getByRole('button', { name: 'Registrar' }))
    expect(await screen.findByText('El celular es obligatorio')).toBeInTheDocument()

    await user.type(screen.getByLabelText('Celular / WhatsApp *'), '987000555')
    await user.click(screen.getByRole('button', { name: 'Registrar' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('editar exige los obligatorios: no deja guardar a Bruno sin su correo', async () => {
    const { user } = await renderPage()

    await user.click(screen.getByRole('button', { name: 'Editar datos de Bruno Díaz' }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText('Falta este dato: complétalo')).toBeInTheDocument()

    await user.click(within(dialog).getByRole('button', { name: 'Guardar cambios' }))
    expect(await within(dialog).findByText('El correo es obligatorio')).toBeInTheDocument()
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    await user.type(within(dialog).getByLabelText('Correo electrónico *'), 'bruno@correo.com')
    await user.click(within(dialog).getByRole('button', { name: 'Guardar cambios' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('editar con el correo opcional deja guardar a Bruno con solo su celular', async () => {
    server.use(settingsHandlerWith({ correo_obligatorio: false, dni_activo: false }))
    const { user } = await renderPage()

    await user.click(screen.getByRole('button', { name: 'Editar datos de Bruno Díaz' }))
    const dialog = await screen.findByRole('dialog')
    await within(dialog).findByLabelText('Correo electrónico')
    expect(within(dialog).queryByLabelText(/^DNI/)).not.toBeInTheDocument()

    await user.click(within(dialog).getByRole('button', { name: 'Guardar cambios' }))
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
