import { MutationCache, QueryClient } from '@tanstack/react-query'
import { screen, waitFor, within } from '@testing-library/react'
import { toast, Toaster } from 'sonner'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { getErrorMessage } from '@/shared/api-client'
import {
  EXPORT_INVALID_COLUMNS_MESSAGE,
  exportColumnsErrorHandler,
  exportColumnsHandler,
  exportColumnsHandlerWith,
  exportColumnsNotFoundHandler,
  exportInvalidColumnsHandler,
  exportParticipantsHandlerWith,
  participantsHandlerWith,
  TEST_EXPORT_COLUMNS,
  TEST_EXPORT_COLUMNS_SUPERADMIN,
  TEST_PARTICIPANTS,
} from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import { renderWithProviders } from '@/test/render'
import { loginAs } from '@/test/session'

import { useParticipantsFiltersStore } from '../../../stores/participants.store'
import { ParticipantsPage } from '../participants'

/** Página con los toasts de la app y el diálogo de exportar abierto (desde la pestaña `tab`). */
async function openDialog(tab?: RegExp) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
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
  if (tab) await utils.user.click(screen.getByRole('button', { name: tab }))
  const reopen = async () => {
    await utils.user.click(await screen.findByRole('button', { name: 'Exportar Excel' }))
    return screen.findByRole('dialog', { name: 'Exportar Excel' })
  }
  return { ...utils, reopen, dialog: await reopen() }
}

const exportButton = (dialog: HTMLElement) =>
  within(dialog).getByRole('button', { name: 'Exportar' })

describe('ExportParticipantsDialog', () => {
  const exported: Record<string, string>[] = []
  const recordExport = exportParticipantsHandlerWith((params) =>
    exported.push(Object.fromEntries(params)),
  )

  beforeEach(() => {
    loginAs('administrador')
    exported.length = 0
    server.use(recordExport)
    // jsdom no implementa la descarga de un Blob
    URL.createObjectURL = vi.fn(() => 'blob:excel')
    URL.revokeObjectURL = vi.fn()
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
  })

  afterEach(() => {
    toast.dismiss()
    vi.restoreAllMocks()
  })

  it('abre con las preseleccionadas marcadas y exporta lo elegido', async () => {
    const { user, dialog } = await openDialog()

    const checks = await within(dialog).findAllByRole('checkbox')
    expect(checks).toHaveLength(TEST_EXPORT_COLUMNS.length)
    for (const check of checks) expect(check).toBeChecked()
    expect(within(dialog).getByRole('radio', { name: 'Todos los participantes (3)' })).toBeChecked()

    await user.click(within(dialog).getByRole('checkbox', { name: 'Correo' }))
    await user.click(within(dialog).getByRole('checkbox', { name: 'Pases extra' }))
    expect(within(dialog).getByText('5 de 7 columnas')).toBeInTheDocument()
    await user.click(exportButton(dialog))

    expect(await screen.findByText('Excel de participantes descargado')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(exported).toEqual([
      { evento: '1', columnas: 'dni,nombres,ap_paterno,ap_materno,telefono' },
    ])
  })

  describe('hoja «Balance»', () => {
    const BALANCE_NOTE = 'El archivo incluirá una hoja «Balance» con el total de pases por estado.'

    it('la anuncia mientras "Pases extra" esté marcada', async () => {
      const { user, dialog } = await openDialog()
      const extraPasses = await within(dialog).findByRole('checkbox', { name: 'Pases extra' })

      expect(extraPasses).toBeChecked()
      expect(within(dialog).getByText(BALANCE_NOTE)).toBeInTheDocument()

      await user.click(extraPasses)
      expect(within(dialog).queryByText(BALANCE_NOTE)).not.toBeInTheDocument()

      await user.click(extraPasses)
      expect(within(dialog).getByText(BALANCE_NOTE)).toBeInTheDocument()
    })

    it('no la anuncia si el catálogo no trae esa columna', async () => {
      server.use(
        exportColumnsHandlerWith(() =>
          TEST_EXPORT_COLUMNS.filter((c) => c.clave !== 'pases_asignados'),
        ),
      )
      const { dialog } = await openDialog()

      expect(await within(dialog).findByText('6 de 6 columnas')).toBeInTheDocument()
      expect(within(dialog).queryByText(BALANCE_NOTE)).not.toBeInTheDocument()
    })

    it('no la anuncia si no hay a quién exportar', async () => {
      server.use(participantsHandlerWith([TEST_PARTICIPANTS[0]]))
      const { dialog } = await openDialog(/^Pendientes/)

      expect(await within(dialog).findByText(/No hay nadie entre/)).toBeInTheDocument()
      expect(within(dialog).queryByText(BALANCE_NOTE)).not.toBeInTheDocument()
    })
  })

  it('exporta solo a quienes tienen datos faltantes', async () => {
    const { user, dialog } = await openDialog()

    await user.click(
      await within(dialog).findByRole('radio', { name: 'Solo con datos faltantes (1)' }),
    )
    await user.click(exportButton(dialog))

    expect(
      await screen.findByText('Excel de participantes con datos faltantes descargado'),
    ).toBeInTheDocument()
    expect(exported[0]).toMatchObject({ incompletos: '1' })
    expect(exported[0]).not.toHaveProperty('estado')
  })

  it.each([
    [/^Confirmados/, 'Todos los confirmados (1)', 'confirmado', 'los confirmados'],
    [/^No asistirán/, 'Todos los que no asistirán (1)', 'rechazado', 'los que no asistirán'],
  ])('en la pestaña %s exporta solo a los de ese estado', async (tab, option, estado, group) => {
    const { user, dialog } = await openDialog(tab)

    expect(await within(dialog).findByRole('radio', { name: option })).toBeChecked()
    // A nadie de esa pestaña le faltan datos (a Bruno, pendiente, sí)
    expect(
      within(dialog).getByRole('radio', { name: 'Solo con datos faltantes (0)' }),
    ).toHaveAttribute('aria-disabled', 'true')
    await user.click(exportButton(dialog))

    expect(await screen.findByText(`Excel de ${group} descargado`)).toBeInTheDocument()
    expect(exported).toEqual([expect.objectContaining({ estado })])
  })

  it('combina el estado con "Solo con datos faltantes"', async () => {
    const { user, dialog } = await openDialog(/^Pendientes/)

    await user.click(
      await within(dialog).findByRole('radio', { name: 'Solo con datos faltantes (1)' }),
    )
    await user.click(exportButton(dialog))

    expect(
      await screen.findByText('Excel de los pendientes con datos faltantes descargado'),
    ).toBeInTheDocument()
    expect(exported).toEqual([expect.objectContaining({ estado: 'pendiente', incompletos: '1' })])
  })

  it('si la pestaña activa no tiene a nadie, no deja exportar y explica por qué', async () => {
    server.use(participantsHandlerWith(TEST_PARTICIPANTS.filter((p) => p.estado !== 'rechazado')))
    const { dialog } = await openDialog(/^No asistirán/)

    expect(
      await within(dialog).findByRole('radio', { name: 'Todos los que no asistirán (0)' }),
    ).toBeInTheDocument()
    expect(exportButton(dialog)).toBeDisabled()
    expect(exportButton(dialog)).toHaveAccessibleDescription(/No hay nadie entre los que no asist/)
  })

  it('la búsqueda de la tabla no filtra la exportación', async () => {
    useParticipantsFiltersStore.setState({ search: 'ana' })
    const { user, dialog } = await openDialog()

    expect(
      await within(dialog).findByRole('radio', { name: 'Todos los participantes (3)' }),
    ).toBeChecked()
    await user.click(exportButton(dialog))
    await waitFor(() => expect(exported).toHaveLength(1))
    expect(Object.keys(exported[0])).toEqual(['evento', 'columnas'])
  })

  it('si a nadie le faltan datos, esa opción está deshabilitada', async () => {
    server.use(
      participantsHandlerWith(TEST_PARTICIPANTS.map((p) => ({ ...p, datos_faltantes: [] }))),
    )
    const { dialog } = await openDialog()

    expect(
      await within(dialog).findByRole('radio', { name: 'Solo con datos faltantes (0)' }),
    ).toHaveAttribute('aria-disabled', 'true')
  })

  it('sin columnas marcadas no deja exportar y explica por qué', async () => {
    const { user, dialog } = await openDialog()

    await user.click(
      await within(dialog).findByRole('button', { name: 'Desmarcar todo: Datos del participante' }),
    )
    expect(exportButton(dialog)).toBeDisabled()
    expect(exportButton(dialog)).toHaveAccessibleDescription(
      'Marca al menos una columna para poder exportar.',
    )

    await user.click(within(dialog).getByRole('checkbox', { name: 'DNI' }))
    expect(exportButton(dialog)).toBeEnabled()
    expect(within(dialog).queryByText(/Marca al menos una columna/)).not.toBeInTheDocument()
  })

  it('el superadministrador ve los grupos extra, marcados según el catálogo, y puede marcarlos por grupo', async () => {
    loginAs('superadmin')
    server.use(exportColumnsHandlerWith(() => TEST_EXPORT_COLUMNS_SUPERADMIN))
    const { user, dialog } = await openDialog()

    const answer = await within(dialog).findByRole('group', { name: 'Respuesta' })
    expect(
      within(dialog).getByRole('group', { name: 'Tutor y consentimiento' }),
    ).toBeInTheDocument()
    expect(within(dialog).getByRole('group', { name: 'Otros' })).toBeInTheDocument()
    const checkedLabels = within(dialog)
      .getAllByRole('checkbox', { checked: true })
      .map((check) => check.closest('label')?.textContent)
    expect(checkedLabels.toSorted()).toEqual(
      TEST_EXPORT_COLUMNS_SUPERADMIN.filter((c) => c.preseleccionada)
        .map((c) => c.etiqueta)
        .toSorted(),
    )
    expect(within(answer).getByRole('checkbox', { name: 'Estado' })).toBeChecked()
    expect(within(answer).getByRole('checkbox', { name: 'Pases totales' })).not.toBeChecked()
    expect(within(dialog).getByText('15 de 36 columnas')).toBeInTheDocument()

    await user.click(within(dialog).getByRole('button', { name: /^Marcar todo: todas/ }))
    expect(within(dialog).getByText('36 de 36 columnas')).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: /^Desmarcar todo: todas/ }))
    await user.click(
      within(dialog).getByRole('button', { name: 'Marcar todo: Tutor y consentimiento' }),
    )
    await user.click(within(answer).getByRole('checkbox', { name: 'Estado' }))
    await user.click(exportButton(dialog))

    // En el orden del catálogo, no en el que se marcaron
    await waitFor(() =>
      expect(exported).toEqual([
        {
          evento: '1',
          columnas:
            'estado,consentimiento,consentimiento_en,tutor_nombre,tutor_parentesco,tutor_dni',
        },
      ]),
    )
  })

  it('junta en una sola sección las columnas de un grupo que no llegan seguidas', async () => {
    loginAs('superadmin')
    server.use(exportColumnsHandlerWith(() => TEST_EXPORT_COLUMNS_SUPERADMIN))
    const { dialog } = await openDialog()

    const data = await within(dialog).findByRole('group', { name: 'Datos del participante' })
    // "Fecha de nacimiento" llega entre las de "Respuesta"
    expect(within(data).getByRole('checkbox', { name: 'Fecha de nacimiento' })).toBeInTheDocument()
    expect(
      within(dialog)
        .getAllByRole('button', { name: /^(Desm|M)arcar todo: (?!todas)/ })
        .map((button) => button.getAttribute('aria-label')?.split(': ')[1]),
    ).toEqual(['Datos del participante', 'Respuesta', 'Tutor y consentimiento', 'Otros', 'Envíos'])
  })

  it('no guarda la selección: al volver a abrir arranca con las preseleccionadas', async () => {
    const { user, dialog, reopen } = await openDialog()

    await user.click(await within(dialog).findByRole('checkbox', { name: 'Correo' }))
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

    const reopened = await reopen()
    expect(await within(reopened).findByRole('checkbox', { name: 'Correo' })).toBeChecked()
  })

  it('si una columna ya no vale, muestra el mensaje del backend y actualiza el catálogo', async () => {
    let columns = TEST_EXPORT_COLUMNS
    server.use(
      exportColumnsHandlerWith(() => columns),
      exportInvalidColumnsHandler,
    )
    const { user, dialog } = await openDialog()

    await user.click(await within(dialog).findByRole('checkbox', { name: 'Correo' }))
    columns = TEST_EXPORT_COLUMNS.filter((c) => c.clave !== 'dni')
    await user.click(exportButton(dialog))

    // El cuerpo del error llega como Blob
    expect(await screen.findByText(EXPORT_INVALID_COLUMNS_MESSAGE)).toBeInTheDocument()
    await waitFor(() =>
      expect(within(dialog).queryByRole('checkbox', { name: 'DNI' })).not.toBeInTheDocument(),
    )
    // Lo que el usuario eligió se conserva
    expect(within(dialog).getByRole('checkbox', { name: 'Correo' })).not.toBeChecked()

    server.use(recordExport)
    await user.click(exportButton(dialog))
    await waitFor(() =>
      expect(exported).toEqual([
        { evento: '1', columnas: 'nombres,ap_paterno,ap_materno,telefono,pases_asignados' },
      ]),
    )
  })

  it('si falla el catálogo, lo dice y permite reintentar', async () => {
    server.use(exportColumnsErrorHandler)
    const { user, dialog } = await openDialog()

    expect(await within(dialog).findByText('No se pudo leer la configuración.')).toBeInTheDocument()
    server.use(exportColumnsHandler)
    await user.click(within(dialog).getByRole('button', { name: 'Reintentar' }))
    expect(await within(dialog).findByRole('checkbox', { name: 'DNI' })).toBeChecked()
  })

  it('con un backend sin la ruta del catálogo, muestra el error y no deja exportar', async () => {
    server.use(exportColumnsNotFoundHandler)
    const { dialog } = await openDialog()

    expect(
      await within(dialog).findByText('No se pudieron cargar las columnas'),
    ).toBeInTheDocument()
    expect(within(dialog).queryByRole('button', { name: 'Exportar' })).not.toBeInTheDocument()
  })
})
