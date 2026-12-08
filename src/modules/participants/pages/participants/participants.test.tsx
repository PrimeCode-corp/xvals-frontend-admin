import { MutationCache, QueryClient } from '@tanstack/react-query'
import { act, screen, waitFor, within } from '@testing-library/react'
import { toast, Toaster } from 'sonner'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import type { AppSettings } from '@/modules/settings'
import { getErrorMessage } from '@/shared/api-client'
import {
  cancelInvitationHandlerWith,
  cancelledParticipantsHandler,
  createParticipantInvalidPhoneHandler,
  deleteBatchesHandler,
  deleteParticipantsNoticeFailedHandler,
  deleteParticipantsOutOfTimeHandler,
  importParticipantsHandlerWith,
  manyParticipantsHandler,
  namelessParticipantsHandler,
  NOTICE_FAILED,
  NOTICE_SKIPPED,
  notifyUpdatedDataErrorHandler,
  requestMissingDataWithPendingHandler,
  requestMissingDataWithNotAttendingHandler,
  responseConflictHandler,
  settingsHandlerWith,
  settingsWithoutDniHandler,
  updateCancelledParticipantHandler,
} from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import { renderWithProviders } from '@/test/render'
import { loginAs } from '@/test/session'

import { useParticipantsFiltersStore } from '../../stores/participants.store'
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

// Las acciones de escritura dependen del rol: por defecto, superadministrador.
beforeEach(() => loginAs('superadmin'))

describe('ParticipantsPage · cliente (solo lectura)', () => {
  it('ve invitados, estados y envíos sin ninguna acción de escritura', async () => {
    loginAs('cliente')
    await renderPage()

    const table = screen.getByRole('table')
    expect(within(table).getByText('Bruno Díaz')).toBeInTheDocument()
    expect(within(table).getAllByLabelText('WhatsApp').length).toBeGreaterThan(0)

    for (const name of ['Nuevo participante', 'Importar Excel', /Exportar Excel/]) {
      expect(screen.queryByRole('button', { name })).not.toBeInTheDocument()
    }
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
    for (const name of [
      /^Editar datos de/,
      /^Eliminar a/,
      /^Más acciones para/,
      /^Vista previa de/,
      /^Enviar invitación por/,
      /^Copiar enlace de invitación/,
    ]) {
      expect(screen.queryAllByRole('button', { name })).toHaveLength(0)
    }
  })
})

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

    expect(screen.getByText('Faltan datos: DNI')).toBeInTheDocument()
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

  // Regresión: un dato guardado no debe figurar como faltante.
  // El panel solo muestra `datos_faltantes` del backend: no recalcula con la configuración.
  it.each<[string, Partial<AppSettings>]>([
    ['configuración por defecto', {}],
    ['apellido materno obligatorio', { ap_materno_obligatorio: true }],
    ['apellido materno inactivo (llega en null)', { ap_materno_activo: false }],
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

  it('al editar a quien no tiene faltantes, no marca ningún dato como faltante', async () => {
    const { user } = await renderPage()

    await user.click(screen.getByRole('button', { name: 'Editar datos de Ana Torres' }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).queryByText('Falta este dato: complétalo')).not.toBeInTheDocument()
    // Editar comparte el formulario de registro: primero lo que registra el anfitrión
    expect(fieldOrder(dialog).slice(0, 3)).toEqual([
      'Celular / WhatsApp',
      'Correo electrónico',
      'Pases extra',
    ])
    expect(
      within(dialog).getByRole('group', { name: 'Campos del formulario público' }),
    ).toBeInTheDocument()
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

  it('al pendiente sin nombre no lo marca y lo identifica por su contacto', async () => {
    server.use(namelessParticipantsHandler)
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
      .getByText(/Faltan datos: DNI/)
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

  // ---------- Formulario del panel: solo se exige el correo o el celular ----------
  // "Obligatorio" en Ajustes rige el formulario del invitado; en el panel nada lleva asterisco.

  it('el formulario de registro solo exige el correo o el celular', async () => {
    const { user } = await renderPage()

    await user.click(screen.getAllByRole('button', { name: 'Nuevo participante' })[0])
    await user.click(screen.getByRole('button', { name: 'Registrar' }))

    expect(
      await screen.findAllByText('Ingresa el correo o el celular (al menos uno).'),
    ).toHaveLength(2)
    expect(screen.getByLabelText('Correo electrónico')).toHaveAttribute('aria-invalid', 'true')
    // Nada más se exige: ni nombres, ni apellido paterno, ni DNI (aunque Ajustes los marque)
    expect(screen.queryByText('Los nombres son obligatorios')).not.toBeInTheDocument()
    expect(screen.queryByText('El DNI es obligatorio')).not.toBeInTheDocument()
    expect(screen.getByLabelText('DNI')).not.toHaveAttribute('aria-invalid', 'true')
  })

  async function completar(
    user: Awaited<ReturnType<typeof renderPage>>['user'],
    celular = '987000111',
  ) {
    await user.click(screen.getAllByRole('button', { name: 'Nuevo participante' })[0])
    await user.type(screen.getByLabelText('Nombres'), 'Diego')
    await user.type(screen.getByLabelText('Apellido paterno'), 'Paz')
    await user.type(screen.getByLabelText('Celular / WhatsApp'), celular)
    await user.type(screen.getByLabelText('Correo electrónico'), 'diego@correo.com')
  }

  it('registra solo con el celular', async () => {
    const { user } = await renderPage()

    await user.click(screen.getAllByRole('button', { name: 'Nuevo participante' })[0])
    await user.type(await screen.findByLabelText('Celular / WhatsApp'), '987000444')
    await user.click(screen.getByRole('button', { name: 'Registrar' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('registra solo con el correo, sin nombres ni apellido paterno', async () => {
    const { user } = await renderPage()

    await user.click(screen.getAllByRole('button', { name: 'Nuevo participante' })[0])
    await user.type(await screen.findByLabelText('Correo electrónico'), 'invitado@correo.com')
    await user.click(screen.getByRole('button', { name: 'Registrar' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('dos bloques: contacto y pases arriba, los campos del formulario público abajo', async () => {
    const { user } = await renderPage()

    await user.click(screen.getAllByRole('button', { name: 'Nuevo participante' })[0])
    const dialog = await screen.findByRole('dialog')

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
    // Basta uno de los dos: lo dice una sola ayuda, debajo de ambos campos
    expect(within(dialog).getByText(/Ingresa al menos uno: correo o celular/)).toBeInTheDocument()

    const publicFields = within(dialog).getByRole('group', {
      name: 'Campos del formulario público',
    })
    expect(
      within(publicFields).getByText(
        'Si no los llenas, los completará el invitado en su formulario.',
      ),
    ).toBeInTheDocument()
    expect(within(publicFields).getByLabelText('DNI')).toBeInTheDocument()
    expect(within(publicFields).queryByLabelText('Pases extra')).not.toBeInTheDocument()
    expect(within(dialog).queryByText(/\*/)).not.toBeInTheDocument()
  })

  it('con DNI inactivo y materno obligatorio: sin DNI y el materno sin asterisco', async () => {
    server.use(settingsHandlerWith({ dni_activo: false, ap_materno_obligatorio: true }))
    const { user } = await renderPage()

    await user.click(screen.getAllByRole('button', { name: 'Nuevo participante' })[0])
    const dialog = await screen.findByRole('dialog')
    await waitFor(() => expect(within(dialog).queryByLabelText('DNI')).not.toBeInTheDocument())
    expect(fieldOrder(dialog)).toEqual([
      'Celular / WhatsApp',
      'Correo electrónico',
      'Pases extra',
      'Nombres',
      'Apellido paterno',
      'Apellido materno',
      'Notas internas',
    ])

    // El materno obligatorio se le pedirá al invitado: aquí no se exige
    await user.type(within(dialog).getByLabelText('Celular / WhatsApp'), '987000666')
    await user.click(screen.getByRole('button', { name: 'Registrar' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('editar no exige los obligatorios de Ajustes: guarda a Bruno sin DNI', async () => {
    const { user } = await renderPage()

    await user.click(screen.getByRole('button', { name: 'Editar datos de Bruno Díaz' }))
    const dialog = await screen.findByRole('dialog')
    // Sigue indicando lo que le falta (viene de `datos_faltantes`)
    expect(within(dialog).getByText('Falta este dato: complétalo')).toBeInTheDocument()

    await user.click(within(dialog).getByRole('button', { name: 'Guardar cambios' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('editar sí exige el correo o el celular', async () => {
    const { user } = await renderPage()

    await user.click(screen.getByRole('button', { name: 'Editar datos de Bruno Díaz' }))
    const dialog = await screen.findByRole('dialog')
    await user.clear(within(dialog).getByLabelText('Celular / WhatsApp'))
    await user.click(within(dialog).getByRole('button', { name: 'Guardar cambios' }))

    expect(
      await within(dialog).findAllByText('Ingresa el correo o el celular (al menos uno).'),
    ).toHaveLength(2)
  })

  it('sin solicitar DNI, el formulario no lo muestra', async () => {
    server.use(settingsWithoutDniHandler)
    const { user } = await renderPage()

    await completar(user)
    await waitFor(() => expect(screen.queryByLabelText('DNI')).not.toBeInTheDocument())
    await user.click(screen.getByRole('button', { name: 'Registrar' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('registra un invitado y cierra el diálogo', async () => {
    const { user } = await renderPage()

    await completar(user)
    await user.type(screen.getByLabelText('DNI'), '12345678')
    await user.click(screen.getByRole('button', { name: 'Registrar' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('el DNI acepta solo dígitos y, si se llena, exige 8', async () => {
    const { user } = await renderPage()

    await completar(user)
    await user.type(screen.getByLabelText('DNI'), '12ab34')
    expect(screen.getByLabelText('DNI')).toHaveValue('1234')
    await user.click(screen.getByRole('button', { name: 'Registrar' }))
    expect(await screen.findByText('El DNI debe tener 8 dígitos')).toBeInTheDocument()

    await user.type(screen.getByLabelText('DNI'), '5678')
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

    // Valida en el navegador el formato antes de reintentar (el DNI no es obligatorio en el panel)
    await user.type(within(table).getByLabelText('DNI (fila 5)'), '123')
    await user.click(within(dialog).getByRole('button', { name: 'Importar fila corregida' }))
    expect(await within(table).findByText('El DNI debe tener 8 dígitos')).toBeInTheDocument()

    await user.clear(within(table).getByLabelText('DNI (fila 5)'))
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

  it('importar marca los pases extra inválidos en su celda y los envía al reintentar', async () => {
    const retries: unknown[] = []
    server.use(
      // Los pases no dependen de Ajustes: siguen ahí aunque haya campos inactivos
      settingsHandlerWith({ dni_activo: false }),
      importParticipantsHandlerWith({
        passes: 'dos',
        rowErrors: { pases_asignados: 'Los pases extra deben ser un número entero de 0 a 19.' },
        onRetry: (body) => retries.push(body),
      }),
    )
    const { user } = await renderPage()

    await user.click(screen.getByRole('button', { name: 'Importar Excel' }))
    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByText(/PASES EXTRA \(opcional/)).toBeInTheDocument()
    await user.upload(
      within(dialog).getByLabelText('Archivo Excel'),
      new File(['x'], 'p.xlsx', { type: 'application/octet-stream' }),
    )
    await user.click(within(dialog).getByRole('button', { name: 'Importar' }))

    const table = await within(dialog).findByRole('table', { name: 'Filas por corregir' })
    expect(within(table).getByRole('columnheader', { name: 'Pases extra' })).toBeInTheDocument()
    expect(within(table).queryByLabelText('DNI (fila 5)')).not.toBeInTheDocument()
    const passes = within(table).getByLabelText('Pases extra (fila 5)')
    expect(passes).toHaveValue('dos')
    expect(passes).toHaveAttribute('aria-invalid', 'true')
    expect(passes.closest('td')).toHaveTextContent(
      'Los pases extra deben ser un número entero de 0 a 19.',
    )

    const correo = within(table).getByLabelText('Correo (fila 5)')
    await user.clear(correo)
    await user.type(correo, 'elsa@correo.com')
    const submit = within(dialog).getByRole('button', { name: 'Importar fila corregida' })
    await user.click(submit)
    expect(await within(table).findByText('Ingresa un número')).toBeInTheDocument()

    await user.clear(passes)
    await user.type(passes, '3')
    await user.click(submit)
    expect(await within(dialog).findByText('Importación terminada')).toBeInTheDocument()
    expect(retries).toEqual([
      { filas: [expect.objectContaining({ fila: 5, nombres: 'Elsa', pases_asignados: '3' })] },
    ])
  })

  it('"Completar datos faltantes" no muestra ni envía los pases extra', async () => {
    const retries: { filas: Record<string, unknown>[]; modo?: string }[] = []
    server.use(
      importParticipantsHandlerWith({ passes: 'dos', onRetry: (body) => retries.push(body) }),
    )
    const { user } = await renderPage()

    await user.click(screen.getByRole('button', { name: 'Importar Excel' }))
    const dialog = screen.getByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Completar datos faltantes' }))
    await user.upload(
      within(dialog).getByLabelText('Archivo Excel'),
      new File(['x'], 'p.xlsx', { type: 'application/octet-stream' }),
    )
    await user.click(within(dialog).getByRole('button', { name: 'Importar' }))

    const table = await within(dialog).findByRole('table', { name: 'Filas por corregir' })
    expect(within(table).getByLabelText('DNI (fila 5)')).toBeInTheDocument()
    expect(within(table).queryByText('Pases extra')).not.toBeInTheDocument()
    expect(within(table).queryByLabelText('Pases extra (fila 5)')).not.toBeInTheDocument()

    const correo = within(table).getByLabelText('Correo (fila 5)')
    await user.clear(correo)
    await user.type(correo, 'elsa@correo.com')
    await user.click(within(dialog).getByRole('button', { name: 'Importar fila corregida' }))
    expect(await within(dialog).findByText('Importación terminada')).toBeInTheDocument()
    expect(retries).toHaveLength(1)
    expect(retries[0]?.modo).toBe('completar')
    expect(retries[0]?.filas[0]).not.toHaveProperty('pases_asignados')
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
    await user.type(screen.getByLabelText('DNI'), '12345678')
    await user.click(screen.getByRole('button', { name: 'Registrar' }))

    expect(await screen.findByText('Número de celular no válido.')).toBeInTheDocument()
    expect(screen.getByLabelText('Celular / WhatsApp')).toHaveAttribute('aria-invalid', 'true')
  })
})

// ---------- Historial de respuestas: limpiar, revertir y restaurar ----------

/**
 * Con `<Toaster />` y el toast de errores del `MutationCache` (como en `src/app/query-client.ts`),
 * para ver los avisos de éxito y el texto del 409.
 */
async function renderPageWithToasts() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false } },
    mutationCache: new MutationCache({ onError: (error) => toast.error(getErrorMessage(error)) }),
  })
  const utils = renderWithProviders(
    <>
      <ParticipantsPage />
      <Toaster />
    </>,
    { queryClient },
  )
  await screen.findByText('Ana Torres')
  return utils
}

async function openMenu(user: Awaited<ReturnType<typeof renderPage>>['user'], name: string) {
  await user.click(screen.getByRole('button', { name: `Más acciones para ${name}` }))
  await screen.findAllByRole('menuitem')
}

describe('ParticipantsPage · historial de respuestas', () => {
  afterEach(() => {
    toast.dismiss()
  })

  it('muestra cada opción según la respuesta vigente, si hay anterior y el total', async () => {
    const { user } = await renderPage()

    // Ana: vigente, con anterior y 2 respuestas → las tres opciones, al final del menú
    await openMenu(user, 'Ana Torres')
    const items = screen.getAllByRole('menuitem').map((i) => i.textContent?.trim())
    expect(items.slice(-3)).toEqual([
      'Revertir respuesta',
      'Historial de respuestas',
      'Limpiar respuesta',
    ])
    await user.keyboard('{Escape}')

    // Carla: vigente sin anterior → sin "Revertir respuesta"
    await openMenu(user, 'Carla Ruiz')
    expect(screen.getByRole('menuitem', { name: 'Limpiar respuesta' })).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: 'Historial de respuestas' })).toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: 'Revertir respuesta' })).not.toBeInTheDocument()
    await user.keyboard('{Escape}')

    // Bruno: sin respuestas → ninguna
    await openMenu(user, 'Bruno Díaz')
    expect(screen.queryByRole('menuitem', { name: 'Limpiar respuesta' })).not.toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: 'Revertir respuesta' })).not.toBeInTheDocument()
    expect(
      screen.queryByRole('menuitem', { name: 'Historial de respuestas' }),
    ).not.toBeInTheDocument()
  })

  it('limpia la respuesta tras confirmar', async () => {
    const { user } = await renderPageWithToasts()

    await openMenu(user, 'Ana Torres')
    await user.click(screen.getByRole('menuitem', { name: 'Limpiar respuesta' }))
    const dialog = await screen.findByRole('alertdialog')
    expect(dialog).toHaveTextContent('¿Limpiar la respuesta de "Ana Torres"?')
    expect(dialog).toHaveTextContent(/volverá a pendiente, como si no hubiera respondido/)
    await user.click(within(dialog).getByRole('button', { name: 'Limpiar respuesta' }))

    expect(
      await screen.findByText('Ana Torres: respuesta limpiada, vuelve a pendiente'),
    ).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
  })

  it('si el backend rechaza limpiar (409), muestra su motivo y no cierra la confirmación', async () => {
    server.use(
      responseConflictHandler(
        'limpiar-respuesta',
        'ingreso_registrado',
        'No se puede limpiar: el invitado ya registró su ingreso.',
      ),
    )
    const { user } = await renderPageWithToasts()

    await openMenu(user, 'Ana Torres')
    await user.click(screen.getByRole('menuitem', { name: 'Limpiar respuesta' }))
    const dialog = await screen.findByRole('alertdialog')
    await user.click(within(dialog).getByRole('button', { name: 'Limpiar respuesta' }))

    expect(
      await screen.findByText('No se puede limpiar: el invitado ya registró su ingreso.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
  })

  it('revierte a la respuesta anterior sin pedir confirmación', async () => {
    const { user } = await renderPageWithToasts()

    await openMenu(user, 'Ana Torres')
    await user.click(screen.getByRole('menuitem', { name: 'Revertir respuesta' }))

    expect(
      await screen.findByText('Ana Torres: se restauró su respuesta anterior'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('si no hay a cuál revertir (409), muestra el motivo del backend', async () => {
    server.use(
      responseConflictHandler(
        'revertir-respuesta',
        'sin_anterior',
        'No hay una respuesta anterior a la cual volver.',
      ),
    )
    const { user } = await renderPageWithToasts()

    await openMenu(user, 'Ana Torres')
    await user.click(screen.getByRole('menuitem', { name: 'Revertir respuesta' }))

    expect(
      await screen.findByText('No hay una respuesta anterior a la cual volver.'),
    ).toBeInTheDocument()
  })

  it('lista el historial y restaura una respuesta anterior tras confirmar', async () => {
    const { user } = await renderPageWithToasts()

    await openMenu(user, 'Ana Torres')
    await user.click(screen.getByRole('menuitem', { name: 'Historial de respuestas' }))
    const dialog = await screen.findByRole('dialog')
    expect(dialog).toHaveTextContent('Historial de respuestas')

    const items = await within(dialog).findAllByRole('listitem')
    expect(items).toHaveLength(2)
    // La vigente: marca "Vigente", sin "Restaurar", con la autorización del tutor
    expect(items[0]).toHaveTextContent('Asistirá')
    expect(items[0]).toHaveTextContent('Vigente')
    expect(items[0]).toHaveTextContent('16 años')
    expect(items[0]).toHaveTextContent('Tutor: Rosa Torres · DNI 40404040 · Madre')
    expect(items[0]).toHaveTextContent('Correo (enviada)')
    expect(within(items[0]).queryByRole('button', { name: 'Restaurar' })).not.toBeInTheDocument()
    // La anterior: autorizó el titular, se puede restaurar
    expect(items[1]).toHaveTextContent('No asistirá')
    expect(items[1]).toHaveTextContent('Titular')
    expect(items[1]).not.toHaveTextContent('Vigente')

    await user.click(within(items[1]).getByRole('button', { name: 'Restaurar' }))
    expect(items[1]).toHaveTextContent('¿Restaurar esta respuesta? Reemplazará a la vigente.')
    await user.click(within(items[1]).getByRole('button', { name: 'Sí, restaurar' }))

    expect(await screen.findByText('Ana Torres: respuesta restaurada')).toBeInTheDocument()
  })

  it('si el backend rechaza restaurar (409), muestra su motivo', async () => {
    server.use(
      responseConflictHandler(
        'respuestas/:rid/restaurar',
        'ya_vigente',
        'Esa respuesta ya es la vigente.',
      ),
    )
    const { user } = await renderPageWithToasts()

    await openMenu(user, 'Ana Torres')
    await user.click(screen.getByRole('menuitem', { name: 'Historial de respuestas' }))
    const dialog = await screen.findByRole('dialog')
    const items = await within(dialog).findAllByRole('listitem')
    await user.click(within(items[1]).getByRole('button', { name: 'Restaurar' }))
    await user.click(within(items[1]).getByRole('button', { name: 'Sí, restaurar' }))

    expect(await screen.findByText('Esa respuesta ya es la vigente.')).toBeInTheDocument()
    // La confirmación sigue abierta para reintentar o cancelar
    expect(within(items[1]).getByRole('button', { name: 'Cancelar' })).toBeInTheDocument()
  })
})

// ---------- Cancelar la invitación y avisar al invitado ----------

describe('ParticipantsPage · cancelar y avisar', () => {
  afterEach(() => {
    toast.dismiss()
  })

  type User = Awaited<ReturnType<typeof renderPage>>['user']

  async function openCancel(user: User) {
    await openMenu(user, 'Ana Torres')
    await user.click(screen.getByRole('menuitem', { name: 'Cancelar invitación' }))
    return screen.findByRole('alertdialog')
  }

  const noticeCheckbox = (dialog: HTMLElement) =>
    within(dialog).getByRole('checkbox', { name: 'Avisar al invitado' })

  it('cancela sin avisar: la casilla empieza desmarcada y sin canal', async () => {
    const { user } = await renderPageWithToasts()
    const dialog = await openCancel(user)

    expect(noticeCheckbox(dialog)).not.toBeChecked()
    expect(within(dialog).queryByLabelText('Canal del aviso')).not.toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar invitación' }))

    expect(await screen.findByText('Invitación de "Ana Torres" cancelada')).toBeInTheDocument()
    expect(screen.queryByText(/aviso enviado/)).not.toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
  })

  it('cancela y avisa por el canal preferido', async () => {
    const { user } = await renderPageWithToasts()
    const dialog = await openCancel(user)

    await user.click(noticeCheckbox(dialog))
    expect(within(dialog).getByLabelText('Canal del aviso')).toHaveValue('auto')
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar invitación' }))

    expect(await screen.findByText('1 aviso enviado por WhatsApp')).toBeInTheDocument()
  })

  it('al volver sin cancelar, la casilla se desmarca', async () => {
    const { user } = await renderPage()
    const dialog = await openCancel(user)
    await user.click(noticeCheckbox(dialog))
    await user.click(within(dialog).getByRole('button', { name: 'Volver' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())

    expect(noticeCheckbox(await openCancel(user))).not.toBeChecked()
  })

  it('si el aviso falla, la invitación queda cancelada y muestra el error', async () => {
    server.use(cancelInvitationHandlerWith(NOTICE_FAILED))
    const { user } = await renderPageWithToasts()
    const dialog = await openCancel(user)
    await user.click(noticeCheckbox(dialog))
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar invitación' }))

    expect(
      await screen.findByText('Invitación de "Ana Torres" cancelada, pero no se pudo avisar'),
    ).toBeInTheDocument()
    expect(screen.getByText('Plantilla pendiente')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
  })

  it('si el backend omite el aviso, explica por qué', async () => {
    server.use(cancelInvitationHandlerWith(NOTICE_SKIPPED))
    const { user } = await renderPageWithToasts()
    const dialog = await openCancel(user)
    await user.click(noticeCheckbox(dialog))
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar invitación' }))

    expect(
      await screen.findByText('1 sin avisar (no había recibido la invitación)'),
    ).toBeInTheDocument()
  })

  it('si el backend rechaza cancelar (409), muestra su motivo y no cierra', async () => {
    server.use(responseConflictHandler('cancelar', 'ingreso_registrado', 'Ya registró su ingreso.'))
    const { user } = await renderPageWithToasts()
    const dialog = await openCancel(user)
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar invitación' }))

    expect(await screen.findByText('Ya registró su ingreso.')).toBeInTheDocument()
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
  })

  it('un cancelado solo se puede reactivar, y tiene su filtro', async () => {
    server.use(cancelledParticipantsHandler)
    const { user } = await renderPageWithToasts()

    expect(
      screen.queryByRole('button', { name: 'Enviar invitación por WhatsApp a Ana Torres' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Copiar enlace de invitación de Ana Torres' }),
    ).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Cancelados/ }))
    expect(screen.queryByText('Bruno Díaz')).not.toBeInTheDocument()

    await openMenu(user, 'Ana Torres')
    expect(screen.getAllByRole('menuitem').map((i) => i.textContent?.trim())).toEqual([
      'Reactivar invitación',
      'Historial de respuestas',
    ])
    await user.click(screen.getByRole('menuitem', { name: 'Reactivar invitación' }))
    const dialog = await screen.findByRole('alertdialog')
    expect(dialog).toHaveTextContent(/No se le envía ningún mensaje/)
    await user.click(within(dialog).getByRole('button', { name: 'Reactivar invitación' }))
    expect(await screen.findByText('Invitación de "Ana Torres" reactivada')).toBeInTheDocument()
  })

  it('editar a un cancelado no envía su estado ni ofrece avisarle', async () => {
    const bodies: object[] = []
    server.use(
      cancelledParticipantsHandler,
      updateCancelledParticipantHandler((body) => bodies.push(body)),
    )
    const { user } = await renderPageWithToasts()

    await user.click(screen.getByRole('button', { name: 'Editar datos de Ana Torres' }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText('Invitación cancelada')).toBeInTheDocument()
    expect(within(dialog).queryByLabelText('Estado de confirmación')).not.toBeInTheDocument()
    expect(within(dialog).queryByRole('checkbox')).not.toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Guardar cambios' }))

    await waitFor(() => expect(bodies).toHaveLength(1))
    expect(bodies[0]).not.toHaveProperty('estado')
    expect(bodies[0]).not.toHaveProperty('pases_confirmados')
  })

  it('al editar, avisa de los datos actualizados si se marca la casilla', async () => {
    const { user } = await renderPageWithToasts()
    await user.click(screen.getByRole('button', { name: 'Editar datos de Ana Torres' }))
    const dialog = await screen.findByRole('dialog')
    await user.click(noticeCheckbox(dialog))
    await user.selectOptions(within(dialog).getByLabelText('Canal del aviso'), 'whatsapp')
    await user.click(within(dialog).getByRole('button', { name: 'Guardar cambios' }))

    expect(await screen.findByText('"Ana Torres" actualizado')).toBeInTheDocument()
    expect(screen.getByText('1 aviso enviado por WhatsApp')).toBeInTheDocument()
  })

  it('al editar, si la petición del aviso falla, los cambios quedan guardados', async () => {
    server.use(notifyUpdatedDataErrorHandler)
    const { user } = await renderPageWithToasts()
    await user.click(screen.getByRole('button', { name: 'Editar datos de Ana Torres' }))
    const dialog = await screen.findByRole('dialog')
    await user.click(noticeCheckbox(dialog))
    await user.click(within(dialog).getByRole('button', { name: 'Guardar cambios' }))

    expect(
      await screen.findByText('"Ana Torres" actualizado, pero no se pudo avisar'),
    ).toBeInTheDocument()
    expect(screen.getByText('Servicio no disponible.')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('al eliminar a uno con aviso fallido, lo elimina y muestra el error', async () => {
    server.use(deleteParticipantsNoticeFailedHandler)
    const { user } = await renderPageWithToasts()
    await user.click(screen.getByRole('button', { name: 'Eliminar a Ana Torres' }))
    const dialog = await screen.findByRole('alertdialog')
    await user.click(noticeCheckbox(dialog))
    await user.click(within(dialog).getByRole('button', { name: 'Eliminar' }))

    expect(
      await screen.findByText('"Ana Torres" eliminado, pero no se pudo avisar'),
    ).toBeInTheDocument()
    expect(screen.getByText('Plantilla pendiente')).toBeInTheDocument()
  })

  it('al eliminar a varios, ofrece avisar a los invitados', async () => {
    const { user } = await renderPageWithToasts()
    await user.click(screen.getByRole('checkbox', { name: 'Seleccionar a Ana Torres' }))
    await user.click(screen.getByRole('checkbox', { name: 'Seleccionar a Bruno Díaz' }))
    await user.click(screen.getByRole('button', { name: /Eliminar seleccionados/ }))
    const dialog = await screen.findByRole('alertdialog')
    await user.click(within(dialog).getByRole('checkbox', { name: 'Avisar a los invitados' }))
    await user.click(within(dialog).getByRole('button', { name: 'Eliminar' }))

    expect(await screen.findByText('2 participantes eliminados')).toBeInTheDocument()
    expect(screen.getByText('1 aviso enviado por WhatsApp')).toBeInTheDocument()
  })

  // Selecciona los 12 invitados (dos páginas) y confirma eliminarlos con aviso
  async function deleteTwelve(user: User) {
    const page = () =>
      screen.getByRole('checkbox', { name: 'Seleccionar los participantes de esta página' })
    await user.click(page())
    act(() => useParticipantsFiltersStore.getState().setPage(2))
    await user.click(page())
    expect(screen.getByText('12 seleccionados')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Eliminar seleccionados/ }))
    const dialog = await screen.findByRole('alertdialog')
    await user.click(within(dialog).getByRole('checkbox', { name: 'Avisar a los invitados' }))
    await user.click(within(dialog).getByRole('button', { name: 'Eliminar' }))
  }

  it('con aviso, elimina por tandas de 5 y suma los resultados', async () => {
    const sizes: number[] = []
    server.use(
      manyParticipantsHandler,
      deleteBatchesHandler((ids) => sizes.push(ids.length)),
    )
    const { user } = await renderPageWithToasts()
    await deleteTwelve(user)

    expect(await screen.findByText('12 participantes eliminados')).toBeInTheDocument()
    expect(screen.getByText('3 avisos enviados')).toBeInTheDocument()
    expect(sizes).toEqual([5, 5, 2])
  })

  it('al eliminar a varios, nombra a todos los que no se pudo avisar', async () => {
    const error = 'No se alcanzó a enviar el aviso: se agotó el tiempo.'
    server.use(namelessParticipantsHandler, deleteParticipantsOutOfTimeHandler)
    const { user } = await renderPageWithToasts()
    await user.click(
      screen.getByRole('checkbox', { name: 'Seleccionar los participantes de esta página' }),
    )
    await user.click(screen.getByRole('button', { name: /Eliminar seleccionados/ }))
    const dialog = await screen.findByRole('alertdialog')
    await user.click(within(dialog).getByRole('checkbox', { name: 'Avisar a los invitados' }))
    await user.click(within(dialog).getByRole('button', { name: 'Eliminar' }))

    expect(
      await screen.findByText('4 participantes eliminados, pero no se pudo avisar'),
    ).toBeInTheDocument()
    // Sin nombre: se identifica por su celular
    expect(
      screen.getByText(`Ana Torres, Bruno Díaz, Carla Ruiz, Sin nombre · +51987654000: ${error}`),
    ).toBeInTheDocument()
  })

  it('si falla una tanda, muestra lo hecho y conserva la selección', async () => {
    server.use(
      manyParticipantsHandler,
      deleteBatchesHandler(() => {}, 2),
    )
    const { user } = await renderPageWithToasts()
    await deleteTwelve(user)

    expect(
      await screen.findByText('5 participantes eliminados, 7 sin procesar'),
    ).toBeInTheDocument()
    expect(screen.getByText(/1 aviso enviado por WhatsApp/)).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(screen.getByText('12 seleccionados')).toBeInTheDocument()
  })
})
