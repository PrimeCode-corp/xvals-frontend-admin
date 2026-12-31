import { MutationCache, QueryClient } from '@tanstack/react-query'
import { act, screen, waitFor, within } from '@testing-library/react'
import { delay } from 'msw'
import { http, HttpResponse } from 'msw/http'
import { toast, Toaster } from 'sonner'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { type AppSettings } from '@/modules/settings'
import { getErrorMessage } from '@/shared/api-client'
import { env } from '@/shared/constants/env'
import {
  cancelInvitationHandlerWith,
  cancelledParticipantsHandler,
  createDuplicateParticipantHandler,
  createParticipantInvalidPhoneHandler,
  deleteWithBatchesHandlers,
  deleteParticipantsNoticeFailedHandler,
  deleteParticipantsOutOfTimeHandler,
  enrolledDeclinedParticipantsHandler,
  enrollHandlerWith,
  enrollInvalidDniHandler,
  enrollmentHandlerWith,
  eventHandlersWith,
  importParticipantsHandlerWith,
  manyParticipantsHandler,
  markManualInvitationHandlerWith,
  namelessParticipantsHandler,
  NOTICE_FAILED,
  NOTICE_SKIPPED,
  notifyUpdatedDataErrorHandler,
  panelResponsesHandler,
  participantsHandlerWith,
  requestMissingDataWithPendingHandler,
  requestMissingDataWithNotAttendingHandler,
  responseConflictHandler,
  settingsHandlerWith,
  settingsWithoutDniHandler,
  TEST_EVENT,
  TEST_MANUAL_INVITATION,
  TEST_PARTICIPANTS,
  updateCancelledParticipantHandler,
  updateNotEnrolledHandler,
  sendEmailFailedHandler,
  updateParticipantFieldErrorsHandler,
  updateParticipantHandlerWith,
  updateParticipantUnderAgeHandler,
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
      /^Inscribir a/,
      /^Eliminar a/,
      /^Más acciones para/,
      /^Ver detalle de/,
      /^Enviar invitación por/,
      /^Copiar enlace de invitación/,
    ]) {
      expect(screen.queryAllByRole('button', { name })).toHaveLength(0)
    }
  })
})

describe('ParticipantsPage · anfitrión (escribe, pero no envía)', () => {
  it('registra, importa, exporta y edita, sin nada que mande un mensaje al invitado', async () => {
    const [ana, bruno] = TEST_PARTICIPANTS
    server.use(
      participantsHandlerWith([
        { ...ana, datos_faltantes: ['dni'], invitacion_bloqueada: false },
        bruno,
      ]),
    )
    loginAs('anfitrion')
    const { user } = await renderPage()

    for (const name of ['Nuevo participante', 'Importar Excel', /Exportar Excel/]) {
      expect(screen.getByRole('button', { name })).toBeInTheDocument()
    }
    for (const name of [
      /^Ver detalle de/,
      /^Enviar invitación por/,
      /^Recordar por WhatsApp/,
      /^Copiar enlace de invitación/,
    ]) {
      expect(screen.queryAllByRole('button', { name })).toHaveLength(0)
    }

    // Pedir datos también manda un mensaje: ni en la barra ni en el menú de la fila
    await user.click(screen.getByRole('button', { name: /Datos incompletos/ }))
    expect(screen.queryByRole('button', { name: 'Pedir datos faltantes' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Más acciones para Ana Torres' }))
    expect(await screen.findByRole('menuitem', { name: 'Cancelar invitación' })).toBeInTheDocument()
    expect(
      screen.queryByRole('menuitem', { name: 'Pedir datos faltantes' }),
    ).not.toBeInTheDocument()

    // Cancelar sigue disponible, sin la opción de avisar
    await user.click(screen.getByRole('menuitem', { name: 'Cancelar invitación' }))
    expect(await screen.findByRole('alertdialog')).toBeInTheDocument()
    expect(screen.queryByText('Avisar por correo al invitado')).not.toBeInTheDocument()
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

  it('marca el enlace anulado en la fila y en el detalle, pero no al cancelado', async () => {
    const [ana, bruno, carla] = TEST_PARTICIPANTS
    server.use(
      participantsHandlerWith([
        { ...ana, activa: true },
        { ...bruno, activa: false },
        { ...carla, estado: 'cancelado', activa: false },
      ]),
    )
    const { user } = await renderPage()
    const rowOf = (name: string) => within(screen.getByText(name).closest('tr') as HTMLElement)
    expect(rowOf('Bruno Díaz').getByText('Enlace anulado')).toBeInTheDocument()
    expect(rowOf('Ana Torres').queryByText('Enlace anulado')).not.toBeInTheDocument()
    expect(rowOf('Carla Ruiz').getByText('Cancelado')).toBeInTheDocument()
    expect(rowOf('Carla Ruiz').queryByText('Enlace anulado')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Ver detalle de Bruno Díaz' }))
    const detail = within(await screen.findByRole('dialog'))
    expect(detail.getByText('Enlace anulado')).toBeInTheDocument()
  })

  it('muestra la mesa de cada invitado, o que no tiene', async () => {
    const [ana, bruno] = TEST_PARTICIPANTS
    server.use(
      participantsHandlerWith([
        { ...ana, mesa: { id: 7, numero: 12, nombre: 'Familia' } },
        { ...bruno, mesa: null },
      ]),
    )
    await renderPage()

    const table = screen.getByRole('table')
    expect(within(table).getByRole('columnheader', { name: 'Mesa' })).toBeInTheDocument()
    const anaRow = within(table).getByRole('row', { name: /Ana Torres/ })
    expect(within(anaRow).getByTitle('Mesa 12 · Familia')).toHaveTextContent('Mesa 12')
    const brunoRow = within(table).getByRole('row', { name: /Bruno Díaz/ })
    expect(within(brunoRow).getByText('Sin mesa')).toBeInTheDocument()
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
    expect(within(dialog).getByText(/Se enviará un correo a 1 participante/)).toBeInTheDocument()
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

  it('si ya se les pidió lo mismo, lo explica y permite enviarlo de nuevo', async () => {
    const bodies: Record<string, unknown>[] = []
    server.use(
      http.post(`${env.VITE_API_URL}/invitados/pedir-datos/`, async ({ request }) => {
        const body = (await request.json()) as Record<string, unknown>
        bodies.push(body)
        const sent = body.omitir_enviados ? 0 : 1
        return HttpResponse.json({
          total_procesados: sent,
          enviados_exitosos: sent,
          fallidos: 0,
          omitidos_ya_enviados: 1 - sent,
          detalles: [],
        })
      }),
    )
    const { user } = await renderPage()
    await user.click(screen.getByRole('button', { name: /Datos incompletos/ }))
    await user.click(screen.getByRole('button', { name: 'Pedir datos faltantes' }))
    const dialog = screen.getByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Enviar' }))

    expect(await within(dialog).findByText('1 omitido: ya lo había recibido.')).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Enviar de nuevo' }))
    await waitFor(() =>
      expect(within(dialog).getByLabelText('Resumen del envío')).toHaveTextContent('1Enviados'),
    )
    expect(bodies.map((b) => b.omitir_enviados)).toEqual([true, false])
    // Otro envío a propósito: otra clave
    expect(bodies[0].clave).not.toBe(bodies[1].clave)
    await user.click(within(dialog).getByRole('button', { name: 'Cerrar' }))
    await user.click(screen.getByRole('button', { name: /Datos incompletos/ }))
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

    const email = within(row).getByRole('button', {
      name: 'Enviar invitación por correo a Bruno Díaz',
    })
    expect(email).toBeDisabled()
    expect(email).toHaveAttribute('title', 'Invitación bloqueada hasta completar los datos')
    // La invitación ya no se envía por WhatsApp desde el panel
    expect(screen.queryByRole('button', { name: /^Enviar invitación por WhatsApp/ })).toBeNull()

    await user.click(within(row).getByRole('button', { name: 'Más acciones para Bruno Díaz' }))
    expect(await screen.findByRole('menuitem', { name: /Completar datos/ })).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: /Pedir datos faltantes/ })).toBeInTheDocument()
    await user.click(screen.getByRole('menuitem', { name: /Completar datos/ }))
    expect(await screen.findByRole('dialog')).toHaveTextContent('Editar participante')
  })

  it('los filtros por estado cuentan pases (titular + extra), no invitados', async () => {
    const [ana, bruno, carla] = TEST_PARTICIPANTS
    server.use(
      participantsHandlerWith([
        { ...ana, pases_asignados: 0, pases_totales: 1, pases_confirmados: 1 },
        { ...bruno, estado: 'confirmado', pases_asignados: 3, pases_totales: 4 },
        { ...carla, estado: 'cancelado' },
      ]),
    )
    const { user } = await renderPage()

    const confirmed = screen.getByRole('button', { name: /^Confirmados\s*5$/ })
    expect(confirmed).toHaveAccessibleDescription('5 pases · 2 invitados')
    expect(screen.getByRole('button', { name: /^Todos\s*8$/ })).toHaveAccessibleDescription(
      '8 pases · 3 invitados',
    )
    expect(screen.getByRole('button', { name: /^Pendientes\s*0$/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^Cancelados\s*3$/ })).toHaveAccessibleDescription(
      '3 pases · 1 invitado',
    )

    // La tabla sigue con una fila por invitado (más el encabezado)
    await user.click(confirmed)
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(3)
  })

  it('avisa, sin bloquear nada, cuando cerró el plazo para responder', async () => {
    server.use(settingsHandlerWith({ fecha_limite_respuesta: '2026-01-10T18:00:00-05:00' }))
    await renderPage()

    expect(
      await screen.findByText(
        'Las respuestas de los invitados cerraron el 10 de enero de 2026, 6:00 p. m. (hora de Lima).',
      ),
    ).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Nuevo participante' })[0]).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Inscribir a Bruno Díaz' })).toBeEnabled()
  })

  it('sin aviso de plazo si aún está abierto o no hay fecha límite', async () => {
    server.use(settingsHandlerWith({ fecha_limite_respuesta: '2999-01-10T18:00:00-05:00' }))
    await renderPage()
    await waitFor(() => expect(screen.getByLabelText('Buscar participantes')).toBeInTheDocument())

    expect(screen.queryByText(/Las respuestas de los invitados cerraron/)).not.toBeInTheDocument()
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

  // ---------- Formulario del panel: solo se exigen el correo y el celular ----------
  // "Obligatorio" en Ajustes rige el formulario del invitado.

  it('el formulario de registro solo exige el correo y el celular', async () => {
    const { user } = await renderPage()

    await user.click(screen.getAllByRole('button', { name: 'Nuevo participante' })[0])
    await user.click(screen.getByRole('button', { name: 'Registrar' }))

    expect(await screen.findByText('El correo es obligatorio')).toBeInTheDocument()
    expect(screen.getByText('El celular es obligatorio')).toBeInTheDocument()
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

  it('con solo el celular no registra: falta el correo', async () => {
    const { user } = await renderPage()

    await user.click(screen.getAllByRole('button', { name: 'Nuevo participante' })[0])
    await user.type(await screen.findByLabelText('Celular / WhatsApp'), '987000444')
    await user.click(screen.getByRole('button', { name: 'Registrar' }))
    expect(await screen.findByText('El correo es obligatorio')).toBeInTheDocument()
    expect(screen.queryByText('El celular es obligatorio')).not.toBeInTheDocument()
  })

  it('registra solo con el correo y el celular, sin nombres ni apellido paterno', async () => {
    const { user } = await renderPage()

    await user.click(screen.getAllByRole('button', { name: 'Nuevo participante' })[0])
    await user.type(await screen.findByLabelText('Correo electrónico'), 'invitado@correo.com')
    await user.type(screen.getByLabelText('Celular / WhatsApp'), '987000555')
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
    // Los dos obligatorios: lo dice una sola ayuda, debajo de ambos campos
    expect(within(dialog).getByText(/Los dos son obligatorios/)).toBeInTheDocument()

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
    await user.type(within(dialog).getByLabelText('Correo electrónico'), 'eva@correo.com')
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

  it('a un invitado antiguo sin correo le guarda lo demás sin mandar su contacto', async () => {
    const bodies: object[] = []
    const [ana, bruno] = TEST_PARTICIPANTS
    server.use(
      participantsHandlerWith([ana, { ...bruno, contacto_faltante: ['correo'] }]),
      updateParticipantHandlerWith((body) => bodies.push(body)),
    )
    const { user } = await renderPage()
    expect(screen.getByText('Falta correo')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Editar datos de Bruno Díaz' }))
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText('Notas internas'), 'Familia')
    await user.click(within(dialog).getByRole('button', { name: 'Guardar cambios' }))
    await waitFor(() => expect(bodies).toEqual([{ notas_internas: 'Familia' }]))
  })

  it('si a un invitado antiguo se le toca el contacto, exige los dos', async () => {
    const { user } = await renderPage()

    await user.click(screen.getByRole('button', { name: 'Editar datos de Bruno Díaz' }))
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText('Celular / WhatsApp'), '9')
    await user.click(within(dialog).getByRole('button', { name: 'Guardar cambios' }))
    expect(await within(dialog).findByText('El correo es obligatorio')).toBeInTheDocument()
    expect(within(dialog).queryByText('El celular es obligatorio')).not.toBeInTheDocument()
  })

  it('si ya hay un invitado igual, lo avisa y solo lo crea si se confirma', async () => {
    const bodies: object[] = []
    server.use(createDuplicateParticipantHandler((body) => bodies.push(body)))
    const { user } = await renderPage()

    await completar(user)
    await user.click(screen.getByRole('button', { name: 'Registrar' }))
    let alert = await screen.findByRole('alertdialog')
    expect(alert).toHaveTextContent('Ya existe un invitado igual')
    expect(alert).toHaveTextContent('Diego Paz')

    // Volver conserva lo escrito y no crea nada
    await user.click(within(alert).getByRole('button', { name: 'Volver al formulario' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(screen.getByLabelText('Nombres')).toHaveValue('Diego')
    expect(bodies).toHaveLength(1)

    await user.click(screen.getByRole('button', { name: 'Registrar' }))
    alert = await screen.findByRole('alertdialog')
    await user.click(within(alert).getByRole('button', { name: 'Crear de todos modos' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(bodies.at(-1)).toMatchObject({ nombres: 'Diego', confirmar_duplicado: true })
  })

  it('editar no deja vaciar el correo ni el celular', async () => {
    const { user } = await renderPage()

    await user.click(screen.getByRole('button', { name: 'Editar datos de Ana Torres' }))
    const dialog = await screen.findByRole('dialog')
    await user.clear(within(dialog).getByLabelText('Celular / WhatsApp'))
    await user.clear(within(dialog).getByLabelText('Correo electrónico'))
    await user.click(within(dialog).getByRole('button', { name: 'Guardar cambios' }))

    expect(await within(dialog).findByText('El celular es obligatorio')).toBeInTheDocument()
    expect(within(dialog).getByText('El correo es obligatorio')).toBeInTheDocument()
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
    mutationCache: new MutationCache({
      onError: (error, _variables, _result, mutation) => {
        if (!mutation.meta?.skipErrorToast) toast.error(getErrorMessage(error))
      },
    }),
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
    within(dialog).getByRole('checkbox', { name: 'Avisar por correo al invitado' })

  it('cancela sin avisar: la casilla empieza desmarcada', async () => {
    const { user } = await renderPageWithToasts()
    const dialog = await openCancel(user)

    expect(noticeCheckbox(dialog)).not.toBeChecked()
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar invitación' }))

    expect(await screen.findByText('Invitación de "Ana Torres" cancelada')).toBeInTheDocument()
    expect(screen.queryByText(/aviso enviado/)).not.toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
  })

  it('cancela y avisa por correo, sin elegir canal', async () => {
    const { user } = await renderPageWithToasts()
    const dialog = await openCancel(user)

    await user.click(noticeCheckbox(dialog))
    expect(within(dialog).queryByRole('combobox')).not.toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar invitación' }))

    expect(await screen.findByText('1 aviso enviado por correo')).toBeInTheDocument()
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
    expect(
      screen.getByText('El correo registrado no es válido. Corrígelo e inténtalo de nuevo.'),
    ).toBeInTheDocument()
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
      screen.queryByRole('button', { name: 'Enviar invitación por correo a Ana Torres' }),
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
    expect(dialog).toHaveTextContent(
      'recuperará el estado y los pases que tenía antes de cancelarla. No se le envía ningún mensaje.',
    )
    await user.click(within(dialog).getByRole('button', { name: 'Reactivar invitación' }))
    expect(await screen.findByText('Invitación de "Ana Torres" reactivada')).toBeInTheDocument()
  })

  describe('con el enlace anulado', () => {
    const [ana, bruno] = TEST_PARTICIPANTS
    // Pendiente, con todo lo necesario para invitarle: solo se lo impide el enlace
    const pending = {
      ...bruno,
      correo: 'bruno@example.com',
      datos_faltantes: [],
      invitacion_bloqueada: false,
    }
    /** Lo que le manda algo o usa su enlace, en la fila. */
    const OFFERED = [
      'Enviar invitación por correo a Bruno Díaz',
      'Invitar por WhatsApp a Bruno Díaz',
      'Recordar por WhatsApp a Bruno Díaz',
      'Copiar enlace de invitación de Bruno Díaz',
    ]
    const DETAIL = ['Enviar por correo', 'Copiar enlace', 'Abrir página del invitado']

    /** La lista cambia cuando `reactivar` responde. */
    function serveRevoked(reactivate: () => HttpResponse<object>) {
      let activa = false
      server.use(
        http.get(`${env.VITE_API_URL}/invitados/`, () =>
          HttpResponse.json([ana, { ...pending, activa }]),
        ),
        http.post(`${env.VITE_API_URL}/invitados/2/reactivar/`, () => {
          activa = true
          return reactivate()
        }),
      )
    }

    it.each([
      ['normal', true],
      ['anulado', false],
    ])('%s: envíos y enlace, en la fila y en el detalle', async (_, activa) => {
      server.use(
        participantsHandlerWith([
          { ...pending, id: 9, nombre_completo: 'Ana Torres', activa: true },
          { ...pending, activa },
        ]),
      )
      const { user } = await renderPage()
      // Cuando sale el recordatorio de Ana, ya se sabe el nombre de la quinceañera
      await screen.findByRole('button', { name: 'Recordar por WhatsApp a Ana Torres' })
      for (const name of OFFERED) {
        expect(screen.queryAllByRole('button', { name })).toHaveLength(activa ? 1 : 0)
      }

      await openMenu(user, 'Bruno Díaz')
      expect(screen.queryAllByRole('menuitem', { name: 'Reactivar invitación' })).toHaveLength(
        activa ? 0 : 1,
      )
      await user.keyboard('{Escape}')

      await user.click(screen.getByRole('button', { name: 'Ver detalle de Bruno Díaz' }))
      const detail = within(await screen.findByRole('dialog'))
      for (const name of DETAIL) {
        expect(detail.queryAllByRole('button', { name })).toHaveLength(activa ? 1 : 0)
      }
    })

    it('no ofrece pedirle datos ni avisarle al editarlo', async () => {
      server.use(participantsHandlerWith([ana, { ...bruno, activa: false }]))
      const { user } = await renderPage()
      await openMenu(user, 'Bruno Díaz')
      expect(
        screen.queryByRole('menuitem', { name: 'Pedir datos faltantes' }),
      ).not.toBeInTheDocument()
      await user.click(screen.getByRole('menuitem', { name: 'Completar datos' }))
      const dialog = within(await screen.findByRole('dialog'))
      expect(dialog.getByLabelText('Estado de confirmación')).toBeInTheDocument()
      expect(dialog.queryByRole('checkbox')).not.toBeInTheDocument()
    })

    async function reactivate() {
      const { user } = await renderPageWithToasts()
      await openMenu(user, 'Bruno Díaz')
      await user.click(screen.getByRole('menuitem', { name: 'Reactivar invitación' }))
      const dialog = await screen.findByRole('alertdialog')
      expect(dialog).toHaveTextContent(
        'Su enlace volverá a funcionar. Su estado y sus pases no cambian. No se le envía ningún mensaje.',
      )
      await user.click(within(dialog).getByRole('button', { name: 'Reactivar invitación' }))
    }

    it('al reactivarlo desaparece la marca y vuelven las acciones', async () => {
      serveRevoked(() => HttpResponse.json({ ...pending, activa: true }))
      await reactivate()
      expect(await screen.findByText('Invitación de "Bruno Díaz" reactivada')).toBeInTheDocument()
      await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
      expect(screen.queryByText('Enlace anulado')).not.toBeInTheDocument()
      for (const name of OFFERED) {
        expect(await screen.findByRole('button', { name })).toBeInTheDocument()
      }
    })

    it('si otra persona lo reactivó antes, lo dice y pone la fila al día', async () => {
      serveRevoked(() =>
        HttpResponse.json(
          { motivo: 'no_cancelado', error: 'La invitación no está cancelada.' },
          { status: 409 },
        ),
      )
      await reactivate()
      expect(
        await screen.findByText('La invitación de "Bruno Díaz" ya estaba reactivada'),
      ).toBeInTheDocument()
      await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
      expect(screen.queryByText('Enlace anulado')).not.toBeInTheDocument()
      expect(screen.queryByText('La invitación no está cancelada.')).not.toBeInTheDocument()
    })

    it('otro error se muestra y deja intentarlo otra vez', async () => {
      server.use(
        participantsHandlerWith([ana, { ...pending, activa: false }]),
        responseConflictHandler('reactivar', 'otro', 'No se pudo reactivar.'),
      )
      await reactivate()
      expect(await screen.findByText('No se pudo reactivar.')).toBeInTheDocument()
      expect(screen.getByRole('alertdialog')).toBeInTheDocument()
    })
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
    await user.click(within(dialog).getByRole('button', { name: 'Guardar cambios' }))

    expect(await screen.findByText('"Ana Torres" actualizado')).toBeInTheDocument()
    expect(screen.getByText('1 aviso enviado por correo')).toBeInTheDocument()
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

  it('al cancelar, un aviso dudoso no se cuenta como fallido', async () => {
    server.use(
      cancelInvitationHandlerWith({
        ...NOTICE_FAILED,
        detalles: [
          {
            invitado_id: 1,
            nombre: 'Ana Torres',
            canal: 'correo',
            resultado: { success: false, dudoso: true, code: 'NETWORK_ERROR' },
          },
        ],
      }),
    )
    const { user } = await renderPageWithToasts()
    const dialog = await openCancel(user)
    await user.click(noticeCheckbox(dialog))
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar invitación' }))

    expect(await screen.findByText('Invitación de "Ana Torres" cancelada')).toBeInTheDocument()
    expect(screen.getByText(/No se pudo confirmar si llegó/)).toBeInTheDocument()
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
    expect(
      screen.getByText('El correo registrado no es válido. Corrígelo e inténtalo de nuevo.'),
    ).toBeInTheDocument()
  })

  it('al eliminar a varios, ofrece avisar a los invitados', async () => {
    const { user } = await renderPageWithToasts()
    await user.click(screen.getByRole('checkbox', { name: 'Seleccionar a Ana Torres' }))
    await user.click(screen.getByRole('checkbox', { name: 'Seleccionar a Bruno Díaz' }))
    await user.click(screen.getByRole('button', { name: /Eliminar seleccionados/ }))
    const dialog = await screen.findByRole('alertdialog')
    await user.click(
      within(dialog).getByRole('checkbox', { name: 'Avisar por correo a los invitados' }),
    )
    await user.click(within(dialog).getByRole('button', { name: 'Eliminar' }))

    expect(await screen.findByText('2 participantes eliminados')).toBeInTheDocument()
    expect(screen.getByText('1 aviso enviado por correo')).toBeInTheDocument()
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
    await user.click(
      within(dialog).getByRole('checkbox', { name: 'Avisar por correo a los invitados' }),
    )
    await user.click(within(dialog).getByRole('button', { name: 'Eliminar' }))
  }

  it('con aviso, elimina a todos de una vez y avisa por tandas', async () => {
    const requests: [string, Record<string, unknown> | null][] = []
    server.use(
      manyParticipantsHandler,
      ...deleteWithBatchesHandlers(5, (path, body) => requests.push([path, body])),
    )
    const { user } = await renderPageWithToasts()
    await deleteTwelve(user)

    expect(await screen.findByText('12 participantes eliminados')).toBeInTheDocument()
    expect(screen.getByText('12 avisos enviados')).toBeInTheDocument()
    expect(requests.map(([path]) => path)).toEqual(['eliminar', 'continuar', 'continuar'])
    expect(requests[0][1]).toMatchObject({ avisar: true, clave: expect.any(String) })
    expect(requests[0][1]?.ids).toHaveLength(12)
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
  })

  it('al eliminar a varios, nombra a todos los que no se pudo avisar', async () => {
    const error = 'No se alcanzó a enviar: se agotó el tiempo. Inténtalo de nuevo.'
    server.use(namelessParticipantsHandler, deleteParticipantsOutOfTimeHandler)
    const { user } = await renderPageWithToasts()
    await user.click(
      screen.getByRole('checkbox', { name: 'Seleccionar los participantes de esta página' }),
    )
    await user.click(screen.getByRole('button', { name: /Eliminar seleccionados/ }))
    const dialog = await screen.findByRole('alertdialog')
    await user.click(
      within(dialog).getByRole('checkbox', { name: 'Avisar por correo a los invitados' }),
    )
    await user.click(within(dialog).getByRole('button', { name: 'Eliminar' }))

    expect(
      await screen.findByText('4 participantes eliminados, pero no se pudo avisar'),
    ).toBeInTheDocument()
    // Sin nombre: se identifica por su celular
    expect(
      screen.getByText(`Ana Torres, Bruno Díaz, Carla Ruiz, Sin nombre · +51987654000: ${error}`),
    ).toBeInTheDocument()
  })

  it('si se corta entre tandas, dice que ya se eliminaron y deja cerrar o continuar', async () => {
    server.use(
      manyParticipantsHandler,
      http.post(`${env.VITE_API_URL}/envios/lotes/7/continuar/`, () => HttpResponse.error()),
      ...deleteWithBatchesHandlers(5, () => {}),
    )
    const { user } = await renderPageWithToasts()
    await deleteTwelve(user)

    const dialog = await screen.findByRole('alertdialog')
    expect(
      await within(dialog).findByText('Se perdió la conexión con el servidor'),
    ).toBeInTheDocument()
    expect(within(dialog).getByText(/Se eliminaron 12 participantes/)).toBeInTheDocument()
    expect(within(dialog).getByText('5 de 12')).toBeInTheDocument()
    expect(within(dialog).getByRole('button', { name: 'Continuar envío' })).toBeEnabled()

    await user.click(within(dialog).getByRole('button', { name: 'Cerrar' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(screen.queryByText(/seleccionados/)).not.toBeInTheDocument()
  })

  it('al eliminar a uno, si el correo está detenido lo dice y remite a Envíos', async () => {
    server.use(
      http.post(`${env.VITE_API_URL}/invitados/eliminar/`, () =>
        HttpResponse.json({
          eliminados: 1,
          aviso: {
            ...NOTICE_SKIPPED,
            omitidos_sin_invitacion: 0,
            terminado: false,
            pendientes: 1,
            detenido: { motivo: 'correo_sin_configurar', error: 'x', reintentar_en: null },
          },
        }),
      ),
    )
    const { user } = await renderPageWithToasts()
    await user.click(screen.getByRole('button', { name: 'Eliminar a Ana Torres' }))
    const dialog = await screen.findByRole('alertdialog')
    await user.click(noticeCheckbox(dialog))
    await user.click(within(dialog).getByRole('button', { name: 'Eliminar' }))

    expect(
      await screen.findByText('"Ana Torres" eliminado, pero falta avisarle'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('El envío de correos no está configurado. Continúa el aviso desde Envíos.'),
    ).toBeInTheDocument()
  })
})

// ---------- Inscripción desde el panel ----------

describe('ParticipantsPage · inscripción desde el panel', () => {
  afterEach(() => {
    toast.dismiss()
  })

  type User = Awaited<ReturnType<typeof renderPage>>['user']

  /** Abre "Inscribir" y espera a que cargue el formulario. */
  async function openEnroll(user: User, name = 'Bruno Díaz') {
    await user.click(screen.getByRole('button', { name: `Inscribir a ${name}` }))
    const dialog = await screen.findByRole('dialog')
    await within(dialog).findByLabelText('Edad')
    return dialog
  }

  const consent = (dialog: HTMLElement) =>
    within(dialog).getByRole('checkbox', { name: /Declaro que el invitado me autorizó/ })

  const submit = (user: User, dialog: HTMLElement) =>
    user.click(within(dialog).getByRole('button', { name: 'Registrar inscripción' }))

  /** Lo mínimo que pide el formulario de Bruno: DNI, edad y la declaración. */
  async function fillAdult(user: User, dialog: HTMLElement) {
    await user.type(within(dialog).getByLabelText('DNI'), '12345678')
    await user.type(within(dialog).getByLabelText('Edad'), '32')
    await user.click(consent(dialog))
  }

  it('solo ofrece "Inscribir" a quien el backend indica', async () => {
    await renderPage()

    // Ana ya confirmó con sus datos; a Bruno y a Carla se les puede inscribir
    expect(screen.queryByRole('button', { name: 'Inscribir a Ana Torres' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Inscribir a Bruno Díaz' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Inscribir a Carla Ruiz' })).toBeInTheDocument()
  })

  it('a un cancelado no le ofrece inscribirlo', async () => {
    server.use(cancelledParticipantsHandler)
    const { user } = await renderPage()

    expect(screen.queryByRole('button', { name: 'Inscribir a Ana Torres' })).not.toBeInTheDocument()
    await openMenu(user, 'Ana Torres')
    expect(screen.queryByRole('menuitem', { name: /Inscribir|confirmado/ })).not.toBeInTheDocument()
  })

  it('inscribe a un adulto con los datos que le faltan', async () => {
    const bodies: object[] = []
    server.use(enrollHandlerWith({ onBody: (body) => bodies.push(body) }))
    const { user } = await renderPageWithToasts()
    const dialog = await openEnroll(user)

    // Ya tiene nombres y apellido paterno: se muestran sin editar. Sin correo ni celular.
    expect(within(dialog).getByLabelText('Nombres')).toHaveValue('Bruno')
    expect(within(dialog).getByLabelText('Nombres')).toBeDisabled()
    expect(within(dialog).getByLabelText('Apellido paterno')).toBeDisabled()
    expect(within(dialog).queryByLabelText(/Celular|Correo/)).not.toBeInTheDocument()
    expect(within(dialog).queryByText(/tutor/i)).not.toBeInTheDocument()

    await fillAdult(user, dialog)
    await user.type(within(dialog).getByLabelText('Palabras para la quinceañera'), '¡Felicidades!')
    await submit(user, dialog)

    expect(await screen.findByText('Inscripción de "Bruno Díaz" registrada')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    // Solo lo que el formulario pidió; la edad va como texto y sin avisar al invitado
    expect(bodies).toEqual([
      { edad: '32', consentimiento: 'on', dni: '12345678', alergias: '', mensaje: '¡Felicidades!' },
    ])
  })

  it('exige la edad, el dato obligatorio que falta y la declaración', async () => {
    const { user } = await renderPage()
    const dialog = await openEnroll(user)
    await submit(user, dialog)

    expect(await within(dialog).findByText('Ingresa la edad')).toBeInTheDocument()
    expect(within(dialog).getByText('El DNI es obligatorio')).toBeInTheDocument()
    expect(
      within(dialog).getByText('Marca la casilla para registrar la inscripción'),
    ).toBeInTheDocument()
    expect(within(dialog).getByLabelText('Edad')).toHaveAttribute('aria-invalid', 'true')
  })

  it('a un menor de la edad mínima no lo inscribe y explica qué hacer', async () => {
    const bodies: object[] = []
    server.use(
      enrollmentHandlerWith({ edad_minima: 16 }),
      enrollHandlerWith({ onBody: (body) => bodies.push(body) }),
    )
    const { user } = await renderPage()
    const dialog = await openEnroll(user)

    await user.type(within(dialog).getByLabelText('DNI'), '12345678')
    await user.type(within(dialog).getByLabelText('Edad'), '15')
    await user.click(consent(dialog))
    await submit(user, dialog)

    // La edad mínima es la que responde el backend
    expect(
      await within(dialog).findByText(
        'Los menores de 16 años no se pueden inscribir desde el panel: deben confirmar desde su invitación, con la autorización de su madre, padre o tutor.',
      ),
    ).toBeInTheDocument()
    expect(within(dialog).getByLabelText('Edad')).toHaveAttribute('aria-invalid', 'true')
    expect(bodies).toHaveLength(0)
  })

  it('muestra y exige los campos según la respuesta del backend', async () => {
    server.use(
      enrollmentHandlerWith({
        invitado: { nombres: null, ap_paterno: null, ap_materno: null },
        campos: { ap_materno: false, alergias: false, mensaje: true },
        campos_obligatorios: { alergias: false, mensaje: true },
        datos_faltantes_si_asiste: ['nombres', 'ap_paterno'],
        datos_opcionales: ['dni'],
      }),
    )
    const { user } = await renderPage()
    const dialog = await openEnroll(user)

    expect(within(dialog).getByLabelText('Nombres')).toBeEnabled()
    expect(within(dialog).getByLabelText('Apellido paterno')).toBeEnabled()
    expect(within(dialog).queryByLabelText('Apellido materno')).not.toBeInTheDocument()
    expect(within(dialog).queryByLabelText(/Alergias/)).not.toBeInTheDocument()

    await user.type(within(dialog).getByLabelText('Edad'), '40')
    await user.click(consent(dialog))
    await submit(user, dialog)

    expect(await within(dialog).findByText('Los nombres son obligatorios')).toBeInTheDocument()
    expect(within(dialog).getByText('El apellido paterno es obligatorio')).toBeInTheDocument()
    expect(within(dialog).getByText('Escribe sus palabras para la quinceañera')).toBeInTheDocument()
    // El DNI es opcional: se ofrece, pero no se exige
    expect(within(dialog).getByLabelText('DNI')).toHaveAttribute('aria-invalid', 'false')
  })

  it('el apellido materno se puede corregir; si se vacía, no se envía', async () => {
    const bodies: object[] = []
    server.use(
      enrollmentHandlerWith({
        invitado: { nombres: 'Bruno', ap_paterno: 'Díaz', ap_materno: 'Rojas' },
        datos_opcionales: [],
      }),
      enrollHandlerWith({ onBody: (body) => bodies.push(body) }),
    )
    const { user } = await renderPageWithToasts()
    const dialog = await openEnroll(user)

    const materno = within(dialog).getByLabelText('Apellido materno')
    expect(materno).toHaveValue('Rojas')
    await user.clear(materno)
    await fillAdult(user, dialog)
    await submit(user, dialog)

    await waitFor(() => expect(bodies).toHaveLength(1))
    expect(bodies[0]).not.toHaveProperty('ap_materno')
  })

  it('marca en el campo el error que devuelve el backend', async () => {
    server.use(enrollInvalidDniHandler)
    const { user } = await renderPageWithToasts()
    const dialog = await openEnroll(user)
    await fillAdult(user, dialog)
    await submit(user, dialog)

    expect(
      await within(dialog).findByText('Ya hay un participante con este DNI.'),
    ).toBeInTheDocument()
    expect(within(dialog).getByLabelText('DNI')).toHaveAttribute('aria-invalid', 'true')
  })

  it('si ya estaba inscrito (409), muestra el motivo y cierra el formulario', async () => {
    server.use(responseConflictHandler('inscribir', 'ya_inscrito', 'Ya tiene una inscripción.'))
    const { user } = await renderPageWithToasts()
    const dialog = await openEnroll(user)
    await fillAdult(user, dialog)
    await submit(user, dialog)

    expect(await screen.findByText('Ya tiene una inscripción.')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('si la lista estaba desactualizada, avisa que ya no se puede inscribir', async () => {
    server.use(enrollmentHandlerWith({ inscripcion_registrada: true, puede_inscribir: false }))
    const { user } = await renderPage()
    await user.click(screen.getByRole('button', { name: 'Inscribir a Bruno Díaz' }))
    const dialog = await screen.findByRole('dialog')

    expect(await within(dialog).findByText('Ya no se puede inscribir')).toBeInTheDocument()
    expect(within(dialog).queryByLabelText('Edad')).not.toBeInTheDocument()
  })

  it('con aviso, le envía la confirmación de asistencia', async () => {
    const { user } = await renderPageWithToasts()
    const dialog = await openEnroll(user)
    await fillAdult(user, dialog)

    const notice = within(dialog).getByRole('checkbox', { name: 'Avisar por correo al invitado' })
    expect(notice).not.toBeChecked()
    await user.click(notice)
    await submit(user, dialog)

    expect(await screen.findByText('Confirmación enviada por correo')).toBeInTheDocument()
  })

  it('si la confirmación no sale, la inscripción queda hecha y muestra el error', async () => {
    server.use(
      enrollHandlerWith({
        confirmacion: { canal: 'correo', enviada: false, error: 'Raw provider text' },
      }),
    )
    const { user } = await renderPageWithToasts()
    const dialog = await openEnroll(user)
    await fillAdult(user, dialog)
    await user.click(
      within(dialog).getByRole('checkbox', { name: 'Avisar por correo al invitado' }),
    )
    await submit(user, dialog)

    expect(
      await screen.findByText('Inscripción de "Bruno Díaz" registrada, pero no se pudo avisar'),
    ).toBeInTheDocument()
    expect(screen.getByText(/^El servicio de correo no pudo enviarlo/)).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('si el backend no llega a enviar la confirmación, no la da por enviada', async () => {
    server.use(enrollHandlerWith({ confirmacion: null }))
    const { user } = await renderPageWithToasts()
    const dialog = await openEnroll(user)
    await fillAdult(user, dialog)
    await user.click(
      within(dialog).getByRole('checkbox', { name: 'Avisar por correo al invitado' }),
    )
    await submit(user, dialog)

    expect(await screen.findByText('Inscripción de "Bruno Díaz" registrada')).toBeInTheDocument()
    expect(screen.getByText(/No se le envió la confirmación/)).toBeInTheDocument()
  })

  it('"Marcar como confirmado" sin inscripción abre el formulario en vez de confirmar', async () => {
    const { user } = await renderPageWithToasts()
    await openMenu(user, 'Bruno Díaz')
    await user.click(screen.getByRole('menuitem', { name: 'Marcar como confirmado' }))

    const dialog = await screen.findByRole('dialog')
    expect(dialog).toHaveTextContent('Inscribir participante')
    expect(await within(dialog).findByText('Falta su inscripción')).toBeInTheDocument()
    expect(dialog).toHaveTextContent(/Para marcarlo como confirmado, registra antes su inscripción/)
    expect(screen.queryByText(/estado cambiado/)).not.toBeInTheDocument()
  })

  it('con inscripción previa, "Marcar como confirmado" confirma directo', async () => {
    server.use(enrolledDeclinedParticipantsHandler)
    const { user } = await renderPageWithToasts()

    // Dijo que sí con sus datos y después que no: también se le puede inscribir de nuevo
    expect(screen.getByRole('button', { name: 'Inscribir a Carla Ruiz' })).toBeInTheDocument()
    await openMenu(user, 'Carla Ruiz')
    await user.click(screen.getByRole('menuitem', { name: 'Marcar como confirmado' }))

    expect(
      await screen.findByText('Carla Ruiz: estado cambiado a "Confirmado"'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('si el backend exige la inscripción al confirmar (409), abre el formulario', async () => {
    server.use(enrolledDeclinedParticipantsHandler, updateNotEnrolledHandler)
    const { user } = await renderPageWithToasts()
    await openMenu(user, 'Carla Ruiz')
    await user.click(screen.getByRole('menuitem', { name: 'Marcar como confirmado' }))

    expect(await screen.findByText('Registra antes su inscripción.')).toBeInTheDocument()
    const dialog = await screen.findByRole('dialog')
    expect(await within(dialog).findByText('Falta su inscripción')).toBeInTheDocument()
  })

  it('al editar, no deja elegir "Confirmado" a quien no tiene inscripción', async () => {
    const { user } = await renderPage()

    await user.click(screen.getByRole('button', { name: 'Editar datos de Bruno Díaz' }))
    let dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByRole('option', { name: 'Confirmado' })).toBeDisabled()
    expect(dialog).toHaveTextContent(/Para confirmarlo, registra antes su inscripción/)
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

    await user.click(screen.getByRole('button', { name: 'Editar datos de Ana Torres' }))
    dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByRole('option', { name: 'Confirmado' })).toBeEnabled()
  })

  it('al editar a un confirmado con inscripción, deja corregir su edad y solo la envía si cambió', async () => {
    const bodies: object[] = []
    server.use(updateParticipantHandlerWith((body) => bodies.push(body)))
    const { user } = await renderPage()

    await user.click(screen.getByRole('button', { name: 'Editar datos de Ana Torres' }))
    let dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByLabelText('Edad')).toHaveValue('16')
    await user.click(within(dialog).getByRole('button', { name: 'Guardar cambios' }))
    await waitFor(() => expect(bodies).toHaveLength(1))
    expect(bodies[0]).not.toHaveProperty('edad')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

    await user.click(screen.getByRole('button', { name: 'Editar datos de Ana Torres' }))
    dialog = await screen.findByRole('dialog')
    await user.clear(within(dialog).getByLabelText('Edad'))
    await user.click(within(dialog).getByRole('button', { name: 'Guardar cambios' }))
    expect(await within(dialog).findByText('Ingresa la edad')).toBeInTheDocument()
    // Solo dígitos; viaja como número junto con el resto de la edición
    await user.type(within(dialog).getByLabelText('Edad'), '1x7')
    await user.click(within(dialog).getByRole('button', { name: 'Guardar cambios' }))
    await waitFor(() => expect(bodies).toHaveLength(2))
    expect(bodies[1]).toEqual({ edad: 17 })
  })

  it('al editar, no muestra la edad a quien no está confirmado con inscripción', async () => {
    server.use(cancelledParticipantsHandler)
    const { user } = await renderPage()

    for (const name of ['Bruno Díaz', 'Carla Ruiz', 'Ana Torres']) {
      await user.click(screen.getByRole('button', { name: `Editar datos de ${name}` }))
      const dialog = await screen.findByRole('dialog')
      expect(within(dialog).getByLabelText('Notas internas')).toBeInTheDocument()
      expect(within(dialog).queryByLabelText('Edad')).not.toBeInTheDocument()
      await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }))
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    }
  })

  it('al corregir la edad, marca en el campo el rechazo del backend', async () => {
    server.use(updateParticipantUnderAgeHandler)
    const { user } = await renderPage()

    await user.click(screen.getByRole('button', { name: 'Editar datos de Ana Torres' }))
    const dialog = await screen.findByRole('dialog')
    await user.clear(within(dialog).getByLabelText('Edad'))
    await user.type(within(dialog).getByLabelText('Edad'), '12')
    await user.click(within(dialog).getByRole('button', { name: 'Guardar cambios' }))

    expect(
      await within(dialog).findByText(/No se puede dejar en menos de 14 años/),
    ).toBeInTheDocument()
    expect(within(dialog).getByLabelText('Edad')).toBeInvalid()
  })

  it('el historial indica la inscripción hecha desde el panel y quién la registró', async () => {
    server.use(panelResponsesHandler)
    const { user } = await renderPage()
    await openMenu(user, 'Ana Torres')
    await user.click(screen.getByRole('menuitem', { name: 'Historial de respuestas' }))
    const dialog = await screen.findByRole('dialog')

    expect(
      await within(dialog).findByText('Inscrito desde el panel por Ana Pérez'),
    ).toBeInTheDocument()
  })
})

describe('ParticipantsPage · recordatorio por WhatsApp Web', () => {
  const reminderLink = (name: string) => screen.queryByLabelText(`Recordar por WhatsApp a ${name}`)

  it('lo ofrece a un pendiente con teléfono, con el mensaje ya escrito', async () => {
    await renderPage()

    const link = await screen.findByLabelText('Recordar por WhatsApp a Bruno Díaz')
    const url = new URL(link.getAttribute('href')!)

    expect(`${url.origin}${url.pathname}`).toBe('https://web.whatsapp.com/send')
    expect(url.searchParams.get('phone')).toBe('51912345678')
    expect(url.searchParams.get('text')).toBe(
      'Hola, buen dia Bruno Díaz. Nos comunicamos de parte de XVals - Invitaciones digitales. ' +
        'Para el XV años de la señorita Amanda. Por el momento su asistencia nos figura como ' +
        'pendiente ¿Podria comentarnos si ha tenido algún inconveniente al momento de la ' +
        'confirmación? 😃',
    )
    expect(link).toHaveAttribute('target', 'xvals-whatsapp-web')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')

    // Ana confirmó y Carla no asistirá (y no tiene teléfono): sin recordatorio
    expect(reminderLink('Ana Torres')).not.toBeInTheDocument()
    expect(reminderLink('Carla Ruiz')).not.toBeInTheDocument()
  })

  it('no lo ofrece a un pendiente sin teléfono', async () => {
    const bruno = TEST_PARTICIPANTS[1]
    server.use(
      participantsHandlerWith([
        TEST_PARTICIPANTS[0],
        { ...bruno, telefono: '' },
        // Pendiente con teléfono: confirma que el recordatorio ya se puede mostrar
        {
          ...bruno,
          id: 5,
          token: 'tok-diana',
          nombre_completo: 'Diana Paz',
          nombre_visible: 'Diana Paz',
          nombres: 'Diana',
          ap_paterno: 'Paz',
        },
      ]),
    )
    await renderPage()

    expect(await screen.findByLabelText('Recordar por WhatsApp a Diana Paz')).toBeInTheDocument()
    expect(reminderLink('Bruno Díaz')).not.toBeInTheDocument()
  })

  it('no lo ofrece sin permiso de envío', async () => {
    loginAs('cliente')
    await renderPage()

    expect(screen.queryAllByLabelText(/^Recordar por WhatsApp a/)).toHaveLength(0)
  })

  it.each(['', '   ', 'la quinceañera'])(
    'con el nombre de la quinceañera sin definir (%j), usa el texto neutro completo',
    async (nombre) => {
      server.use(settingsHandlerWith({ nombre_quinceanera: nombre }))
      await renderPage()

      const link = await screen.findByLabelText('Recordar por WhatsApp a Bruno Díaz')
      expect(new URL(link.getAttribute('href')!).searchParams.get('text')).toContain(
        'Para el XV años de la quinceañera. Por el momento',
      )
    },
  )

  it('no lo ofrece si la configuración no trae el nombre de la quinceañera', async () => {
    // Sin DNI activo: el "Sin notas" de Ana desaparece cuando llega la configuración
    server.use(settingsHandlerWith({ nombre_quinceanera: null, dni_activo: false }))
    await renderPage()
    await waitFor(() => expect(screen.queryByText('Sin notas')).not.toBeInTheDocument())

    expect(reminderLink('Bruno Díaz')).not.toBeInTheDocument()
  })
})

describe('ParticipantsPage · invitación a mano por WhatsApp', () => {
  const inviteButton = (name: string) =>
    screen.queryByRole('button', { name: `Invitar por WhatsApp a ${name}` })

  it('abre WhatsApp con el mensaje del backend y solo la marca cuando lo confirma', async () => {
    let marks = 0
    server.use(markManualInvitationHandlerWith(() => marks++))
    // El anfitrión no envía, pero sí invita a mano
    loginAs('anfitrion')
    const { user } = await renderPageWithToasts()

    await user.click(
      await screen.findByRole('button', { name: 'Invitar por WhatsApp a Ana Torres' }),
    )
    const dialog = await screen.findByRole('dialog')
    expect(await within(dialog).findByText(/te invitamos al XV de Amanda/)).toBeInTheDocument()
    const link = within(dialog).getByRole('button', { name: 'Abrir WhatsApp' })
    expect(link).toHaveAttribute('href', TEST_MANUAL_INVITATION.url)
    expect(link).toHaveAttribute('target', '_blank')
    expect(marks).toBe(0)

    await user.click(within(dialog).getByRole('button', { name: 'Ya la envié: marcar' }))
    expect(
      await screen.findByText('Invitación de Ana Torres marcada como enviada a mano'),
    ).toBeInTheDocument()
    expect(marks).toBe(1)
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('muestra la marca con quién y cuántas veces, como declaración y no como entrega', async () => {
    const mark = { registrada_en: '2026-12-01T15:00:00Z', registrada_por: 'Ana Pérez', total: 2 }
    server.use(participantsHandlerWith([{ ...TEST_PARTICIPANTS[0], invitacion_manual: mark }]))
    await renderPage()

    expect(
      screen.getByText(/^Marcada como enviada a mano por Ana Pérez el .* \(2 veces\)$/),
    ).toBeInTheDocument()
  })

  it('no la ofrece bloqueada, sin teléfono ni sin el permiso', async () => {
    const { unmount } = await renderPage()
    await waitFor(() => expect(inviteButton('Ana Torres')).toBeEnabled())
    expect(inviteButton('Bruno Díaz')).toBeDisabled()
    expect(inviteButton('Carla Ruiz')).toBeDisabled()
    unmount()

    loginAs('cliente')
    await renderPage()
    expect(inviteButton('Ana Torres')).not.toBeInTheDocument()
  })

  it('si el backend no la permite, muestra el motivo y no deja marcarla', async () => {
    server.use(
      http.get(`${env.VITE_API_URL}/invitados/:id/invitacion-manual/`, () =>
        HttpResponse.json(
          { error: 'La invitación está cancelada.', motivo: 'cancelado' },
          { status: 409 },
        ),
      ),
    )
    const { user } = await renderPage()

    await user.click(
      await screen.findByRole('button', { name: 'Invitar por WhatsApp a Ana Torres' }),
    )
    const dialog = await screen.findByRole('dialog')
    expect(await within(dialog).findByText('La invitación está cancelada.')).toBeInTheDocument()
    expect(within(dialog).queryByRole('button', { name: /marcar/ })).not.toBeInTheDocument()
  })
})

describe('ParticipantsPage · errores del backend por campo', () => {
  // Los toasts de sonner sobreviven al desmontar la página
  beforeEach(() => void toast.dismiss())
  afterEach(() => vi.restoreAllMocks())

  it('al crear, el error va en su campo y no se repite en un aviso', async () => {
    server.use(createParticipantInvalidPhoneHandler)
    const toastError = vi.spyOn(toast, 'error')
    const { user } = await renderPageWithToasts()

    await user.click(screen.getByRole('button', { name: 'Nuevo participante' }))
    await user.type(await screen.findByLabelText('Celular / WhatsApp'), '123')
    await user.type(screen.getByLabelText('Correo electrónico'), 'diego@example.com')
    await user.click(screen.getByRole('button', { name: 'Registrar' }))
    expect(await screen.findByText('Número de celular no válido.')).toBeInTheDocument()
    expect(screen.getByLabelText('Celular / WhatsApp')).toHaveFocus()
    expect(toastError).not.toHaveBeenCalled()
  })

  it('al editar, solo avisa de lo que no tiene campo, con la etiqueta que ve el usuario', async () => {
    server.use(
      updateParticipantFieldErrorsHandler({
        correo: ['Correo rechazado.'],
        notas_internas: ['Demasiado largas.'],
      }),
    )
    const toastError = vi.spyOn(toast, 'error')
    const { user } = await renderPageWithToasts()

    await user.click(screen.getByRole('button', { name: 'Editar datos de Ana Torres' }))
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText('Notas internas'), 'x')
    await user.click(within(dialog).getByRole('button', { name: 'Guardar cambios' }))
    expect(await within(dialog).findByText('Correo rechazado.')).toBeInTheDocument()
    expect(toastError.mock.calls).toEqual([['Notas internas: Demasiado largas.']])
  })

  it('si se cierra el diálogo mientras guarda, el error se avisa igual', async () => {
    server.use(
      http.patch(`${env.VITE_API_URL}/invitados/:id/`, async () => {
        await delay(150)
        return HttpResponse.json({ correo: ['Correo rechazado.'] }, { status: 400 })
      }),
    )
    const { user } = await renderPageWithToasts()

    await user.click(screen.getByRole('button', { name: 'Editar datos de Ana Torres' }))
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText('Notas internas'), 'x')
    await user.click(within(dialog).getByRole('button', { name: 'Guardar cambios' }))
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }))
    expect(await screen.findByText('Correo electrónico: Correo rechazado.')).toBeInTheDocument()
  })
})

describe('ParticipantsPage · el correo no sale', () => {
  beforeEach(() => void toast.dismiss())

  it.each([
    ['NETWORK_ERROR', /^No se envió a Ana Torres\. No se pudo contactar al servicio de correo/],
    ['401', /^No se envió a Ana Torres\. El servicio de correo no pudo enviarlo/],
  ])('%s: lo explica sin el texto del proveedor', async (code, text) => {
    server.use(sendEmailFailedHandler(code))
    const { user } = await renderPageWithToasts()

    await user.click(
      await screen.findByRole('button', { name: 'Enviar invitación por correo a Ana Torres' }),
    )
    expect(await screen.findByText(text)).toBeInTheDocument()
    expect(screen.queryByText(/raw provider text/)).not.toBeInTheDocument()
  })
})

describe('ParticipantsPage · en un teléfono', () => {
  beforeEach(() => {
    const original = window.matchMedia
    vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({
      ...original(query),
      matches: query === '(width < 48rem)',
      addEventListener: () => {},
      removeEventListener: () => {},
    }))
  })
  afterEach(() => vi.restoreAllMocks())

  it('invitar a mano y sus marcas van junto al nombre, una sola vez', async () => {
    const mark = { registrada_en: '2026-12-01T15:00:00Z', registrada_por: 'Ana Pérez', total: 1 }
    const [ana, bruno] = TEST_PARTICIPANTS
    server.use(
      participantsHandlerWith([
        { ...ana, invitacion_manual: mark },
        { ...bruno, contacto_faltante: ['correo'] },
      ]),
    )
    const { user } = await renderPage()

    const cell = screen.getByText('Ana Torres').closest('td') as HTMLElement
    const invite = await within(cell).findByRole('button', {
      name: 'Invitar por WhatsApp a Ana Torres',
    })
    expect(within(cell).getByText('Marcada como enviada a mano')).toBeInTheDocument()
    expect(screen.getAllByText(/Marcada como enviada a mano/)).toHaveLength(1)
    expect(
      within(screen.getByText('Bruno Díaz').closest('td') as HTMLElement).getByText('Falta correo'),
    ).toBeInTheDocument()

    await user.click(invite)
    expect(
      await within(await screen.findByRole('dialog')).findByRole('button', {
        name: 'Abrir WhatsApp',
      }),
    ).toBeInTheDocument()
  })
})

describe('ParticipantsPage · invitación web sin publicar', () => {
  /** Sin el evento ya cargado: llega de la API con su estado. */
  const renderWith = async (invitacion_web: 'sin_tarjeta' | 'retirada' | 'publicada') => {
    server.use(
      ...eventHandlersWith([{ ...TEST_EVENT, invitacion_web }]),
      participantsHandlerWith([
        { ...TEST_PARTICIPANTS[0], datos_faltantes: ['dni'], invitacion_bloqueada: false },
      ]),
    )
    const utils = renderWithProviders(
      <>
        <ParticipantsPage />
        <Toaster />
      </>,
      { initialEntries: ['/quinceanos/1/participantes'] },
    )
    await screen.findByText('Ana Torres')
    return utils
  }
  const notice = /La invitación web de este quinceaños todavía no está publicada/

  it('no deja invitar, pedir datos ni avisar, y lleva a publicarla a quien puede', async () => {
    const { user } = await renderWith('sin_tarjeta')

    expect(await screen.findByText(notice)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ir a Invitación web' })).toHaveAttribute(
      'href',
      '/quinceanos/1/invitacion-web',
    )
    expect(
      screen.getByRole('button', { name: 'Enviar invitación por correo a Ana Torres' }),
    ).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Invitar por WhatsApp a Ana Torres' })).toBeDisabled()

    await user.click(screen.getByRole('button', { name: /Datos incompletos/ }))
    expect(screen.getByRole('button', { name: 'Pedir datos faltantes' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Más acciones para Ana Torres' }))
    expect(await screen.findByRole('menuitem', { name: 'Pedir datos faltantes' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
    await user.keyboard('{Escape}')

    await user.click(screen.getByRole('button', { name: 'Ver detalle de Ana Torres' }))
    const detail = within(await screen.findByRole('dialog'))
    expect(detail.getByText(notice)).toBeInTheDocument()
    expect(detail.getByRole('button', { name: 'Enviar por correo' })).toBeDisabled()
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

    await user.click(screen.getByRole('button', { name: 'Editar datos de Ana Torres' }))
    expect(await screen.findByText(/no se le puede avisar por correo del cambio/)).toBeVisible()
    expect(screen.queryByText('Avisar por correo al invitado')).not.toBeInTheDocument()
  })

  it.each(['planner', 'anfitrion'] as const)(
    'al %s le dice que la activa el equipo de XVals',
    async (role) => {
      loginAs(role)
      await renderWith('sin_tarjeta')

      expect(await screen.findByText(notice)).toBeInTheDocument()
      expect(screen.getByText(/La activa el equipo de XVals/)).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Ir a Invitación web' })).not.toBeInTheDocument()
      expect(
        screen.getByRole('button', { name: 'Invitar por WhatsApp a Ana Torres' }),
      ).toBeDisabled()
    },
  )

  it.each(['sin_tarjeta', 'retirada', 'publicada'] as const)(
    'recordar por WhatsApp solo se puede si está publicada (%s)',
    async (status) => {
      server.use(...eventHandlersWith([{ ...TEST_EVENT, invitacion_web: status }]))
      renderWithProviders(<ParticipantsPage />, {
        initialEntries: ['/quinceanos/1/participantes'],
      })
      const remind = () => screen.getByRole('button', { name: /^Recordar por WhatsApp a Bruno/ })
      await screen.findByRole('button', { name: /^Recordar por WhatsApp a Bruno/ })

      if (status === 'publicada') {
        await waitFor(() => expect(remind()).toHaveAttribute('href'))
      } else {
        await waitFor(() => expect(remind()).toBeDisabled())
        expect(remind()).not.toHaveAttribute('href')
        expect(remind()).toHaveAttribute('title', expect.stringMatching(/^La invitación web/))
      }
    },
  )

  it('si la retiran al abrir la invitación a mano, explica por qué y no ofrece WhatsApp', async () => {
    const { user } = await renderWith('publicada')
    const invite = screen.getByRole('button', { name: 'Invitar por WhatsApp a Ana Torres' })
    await waitFor(() => expect(invite).toBeEnabled())
    server.use(
      ...eventHandlersWith([{ ...TEST_EVENT, invitacion_web: 'retirada' }]),
      http.get(`${env.VITE_API_URL}/invitados/:id/invitacion-manual/`, () =>
        HttpResponse.json(
          { error: 'El enlace no abriría.', motivo: 'enlace_no_disponible' },
          { status: 409 },
        ),
      ),
    )
    await user.click(invite)

    const dialog = within(await screen.findByRole('dialog'))
    expect(await dialog.findByText(/fue retirada/)).toBeInTheDocument()
    expect(dialog.queryByText('El enlace no abriría.')).not.toBeInTheDocument()
    expect(dialog.queryByText('Abrir WhatsApp')).not.toBeInTheDocument()
  })

  it('si la retiran al enviar el correo, muestra el motivo y deja de ofrecerlo', async () => {
    const { user } = await renderWith('publicada')
    const send = screen.getByRole('button', { name: 'Enviar invitación por correo a Ana Torres' })
    await waitFor(() => expect(send).toBeEnabled())
    server.use(
      ...eventHandlersWith([{ ...TEST_EVENT, invitacion_web: 'retirada' }]),
      http.post(`${env.VITE_API_URL}/invitados/:id/enviar-correo/`, () =>
        HttpResponse.json(
          { error: 'El enlace no abriría.', motivo: 'enlace_no_disponible' },
          { status: 409 },
        ),
      ),
    )
    await user.click(send)

    expect(await screen.findByText('El enlace no abriría.')).toBeInTheDocument()
    expect(await screen.findByText(/fue retirada/)).toBeInTheDocument()
    expect(send).toBeDisabled()
  })

  it.each([
    ['superadmin', 'sin_tarjeta', true],
    ['superadmin', 'retirada', false],
    ['planner', 'sin_tarjeta', false],
    ['planner', 'retirada', false],
    ['planner', 'publicada', true],
  ] as const)(
    'el enlace del invitado, para %s con %s: disponible %s',
    async (role, status, available) => {
      loginAs(role)
      const { user } = await renderWith(status)
      const state = (element: HTMLElement) =>
        available ? expect(element).toBeEnabled() : expect(element).toBeDisabled()
      await waitFor(() =>
        state(screen.getByRole('button', { name: 'Copiar enlace de invitación de Ana Torres' })),
      )

      await user.click(screen.getByRole('button', { name: 'Ver detalle de Ana Torres' }))
      const detail = within(await screen.findByRole('dialog'))
      state(detail.getByRole('button', { name: 'Copiar enlace' }))
      const open = detail.getByRole('button', { name: 'Abrir página del invitado' })
      if (available) expect(open).toHaveAttribute('href')
      else expect(open).toBeDisabled()
    },
  )
})
