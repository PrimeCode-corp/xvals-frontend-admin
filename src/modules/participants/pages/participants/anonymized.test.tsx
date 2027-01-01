import { MutationCache, QueryClient } from '@tanstack/react-query'
import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw/http'
import { toast, Toaster } from 'sonner'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { getErrorMessage } from '@/shared/api-client'
import { env } from '@/shared/constants/env'
import {
  ANONYMIZED_ERROR,
  ANONYMIZED_PARTICIPANT,
  anonymizedConflictHandlers,
  participantsHandlerWith,
  TEST_PARTICIPANTS,
} from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import { renderWithProviders } from '@/test/render'
import { loginAs } from '@/test/session'

import type { Participant } from '../../types/participants.schemas'
import { ParticipantsPage } from './participants'

const NAME = 'Invitado anonimizado'
const [ana, bruno, carla] = TEST_PARTICIPANTS

async function renderPage(participants: Participant[] = [ana, ANONYMIZED_PARTICIPANT]) {
  server.use(participantsHandlerWith(participants))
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
  await screen.findByText(participants[0].nombre_visible)
  return utils
}

const rowOf = (name: string) => within(screen.getByText(name).closest('tr') as HTMLElement)

describe('ParticipantsPage · invitado con los datos retirados', () => {
  beforeEach(() => loginAs('superadmin'))
  afterEach(() => {
    toast.dismiss()
  })

  it('lo marca en la lista, sin señalar su contacto como faltante', async () => {
    await renderPage()
    const row = rowOf(NAME)
    expect(row.getByText('Datos retirados')).toBeInTheDocument()
    expect(row.queryByText(/^(Sin teléfono|Sin correo|Sin notas|Falta)/)).not.toBeInTheDocument()
    expect(row.queryByTitle(/^Sin (teléfono|correo) registrado$/)).not.toBeInTheDocument()
    expect(rowOf('Ana Torres').queryByText('Datos retirados')).not.toBeInTheDocument()
  })

  it('en un teléfono no muestra "Invitar" bajo su nombre', async () => {
    const original = window.matchMedia
    const media = vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({
      ...original(query),
      matches: query === '(width < 48rem)',
      addEventListener: () => {},
      removeEventListener: () => {},
    }))
    try {
      await renderPage()
      const invite = { name: /^Invitar por WhatsApp a/ }
      expect(await rowOf('Ana Torres').findByRole('button', invite)).toHaveTextContent('Invitar')
      expect(rowOf(NAME).queryByRole('button', invite)).not.toBeInTheDocument()
      expect(rowOf(NAME).getByText('Datos retirados')).toBeInTheDocument()
    } finally {
      media.mockRestore()
    }
  })

  it('no ofrece el enlace, inscribir ni los acompañantes; sí el detalle y eliminar', async () => {
    // Carla está igual, pero con sus datos: a ella sí se le ofrece todo
    const { user } = await renderPage([carla, ANONYMIZED_PARTICIPANT])
    const offers = async (name: string) => {
      const row = rowOf(name)
      const found = [
        `Copiar enlace de invitación de ${name}`,
        `Inscribir a ${name}`,
        `Editar datos de ${name}`,
        `Ver detalle de ${name}`,
        `Eliminar a ${name}`,
      ].map((label) => row.queryByRole('button', { name: label }) !== null)
      await user.click(row.getByRole('button', { name: `Más acciones para ${name}` }))
      await screen.findAllByRole('menuitem')
      found.push(screen.queryByRole('menuitem', { name: 'Acompañantes' }) !== null)
      await user.keyboard('{Escape}')
      await waitFor(() => expect(screen.queryByRole('menuitem')).not.toBeInTheDocument())
      return found
    }

    expect(await offers('Carla Ruiz')).toEqual([true, true, true, true, true, true])
    expect(await offers(NAME)).toEqual([false, false, false, true, true, false])
  })

  it('el detalle explica qué se retiró y no ofrece su enlace', async () => {
    const { user } = await renderPage()
    await user.click(screen.getByRole('button', { name: `Ver detalle de ${NAME}` }))
    const detail = within(await screen.findByRole('dialog'))
    expect(detail.getByText('Datos retirados')).toBeInTheDocument()
    expect(
      detail.getByText(
        'Sus datos personales se retiraron 30 días después de la fiesta. Se conservan su respuesta y su asistencia.',
      ),
    ).toBeInTheDocument()
    expect(detail.queryByRole('button', { name: 'Copiar enlace' })).not.toBeInTheDocument()
    expect(
      detail.queryByRole('button', { name: 'Abrir página del invitado' }),
    ).not.toBeInTheDocument()
  })

  it('al editarlo solo quedan los pases y el estado, y se guardan', async () => {
    let body: object | null = null
    const { user } = await renderPage()
    server.use(
      http.patch(`${env.VITE_API_URL}/invitados/5/`, async ({ request }) => {
        body = (await request.json()) as object
        return HttpResponse.json({ ...ANONYMIZED_PARTICIPANT, ...body })
      }),
    )
    await user.click(screen.getByRole('button', { name: `Editar estado y pases de ${NAME}` }))
    const dialog = within(await screen.findByRole('dialog'))
    expect(dialog.getByLabelText('Estado de confirmación')).toBeInTheDocument()
    for (const label of [
      'Nombres',
      'Apellido paterno',
      'Apellido materno',
      'Celular / WhatsApp',
      'Correo electrónico',
      'DNI',
      'Notas internas',
    ]) {
      expect(dialog.queryByLabelText(label)).not.toBeInTheDocument()
    }

    const passes = dialog.getByLabelText('Pases extra')
    await user.clear(passes)
    await user.type(passes, '1')
    await user.click(dialog.getByRole('button', { name: 'Guardar cambios' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    // Nada personal: el backend lo rechazaría
    expect(body).toEqual({ estado: 'rechazado', pases_asignados: 1, pases_confirmados: 0 })
  })

  it.each([
    ['sin inscripción registrada, no ofrece confirmarlo', false],
    ['con inscripción registrada, sí', true],
  ])('%s', async (_, inscripcion_registrada) => {
    const { user } = await renderPage([ana, { ...ANONYMIZED_PARTICIPANT, inscripcion_registrada }])
    await user.click(screen.getByRole('button', { name: `Más acciones para ${NAME}` }))
    expect(await screen.findByRole('menuitem', { name: 'Revertir a pendiente' })).toBeVisible()
    const times = inscripcion_registrada ? 1 : 0
    expect(screen.queryAllByRole('menuitem', { name: 'Marcar como confirmado' })).toHaveLength(
      times,
    )
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('menuitem')).not.toBeInTheDocument())

    await user.click(screen.getByRole('button', { name: `Editar estado y pases de ${NAME}` }))
    const status = within(await screen.findByLabelText('Estado de confirmación'))
    expect(status.getByRole('option', { name: 'Pendiente' })).toBeInTheDocument()
    expect(status.queryAllByRole('option', { name: 'Confirmado' })).toHaveLength(times)
  })

  it('si ya estaba confirmado sin inscripción, el formulario conserva su estado', async () => {
    const { user } = await renderPage([ana, { ...ANONYMIZED_PARTICIPANT, estado: 'confirmado' }])
    await user.click(screen.getByRole('button', { name: `Editar estado y pases de ${NAME}` }))
    expect(await screen.findByLabelText('Estado de confirmación')).toHaveValue('confirmado')
  })

  it('no ofrece avisarle por correo al editarlo, cancelarlo o eliminarlo', async () => {
    const { user } = await renderPage()
    const notice = () => screen.queryByRole('checkbox', { name: /^Avisar por correo/ })
    const close = async (role: 'dialog' | 'alertdialog', button: string) => {
      await user.click(within(screen.getByRole(role)).getByRole('button', { name: button }))
      await waitFor(() => expect(screen.queryByRole(role)).not.toBeInTheDocument())
    }

    await user.click(screen.getByRole('button', { name: `Editar estado y pases de ${NAME}` }))
    await screen.findByRole('dialog')
    expect(notice()).not.toBeInTheDocument()
    await close('dialog', 'Cancelar')

    await user.click(screen.getByRole('button', { name: `Eliminar a ${NAME}` }))
    await screen.findByRole('alertdialog')
    expect(notice()).not.toBeInTheDocument()
    await close('alertdialog', 'Cancelar')

    await user.click(screen.getByRole('button', { name: `Más acciones para ${NAME}` }))
    await user.click(await screen.findByRole('menuitem', { name: 'Cancelar invitación' }))
    await screen.findByRole('alertdialog')
    expect(notice()).not.toBeInTheDocument()
  })

  it('al eliminar a varios, ofrece avisar solo si alguno conserva sus datos', async () => {
    const { user } = await renderPage()
    const openDelete = async () => {
      await user.click(screen.getByRole('button', { name: 'Eliminar seleccionados' }))
      return within(await screen.findByRole('alertdialog'))
    }
    await user.click(screen.getByRole('checkbox', { name: `Seleccionar a ${NAME}` }))
    const alone = await openDelete()
    expect(alone.queryByRole('checkbox')).not.toBeInTheDocument()
    await user.click(alone.getByRole('button', { name: 'Cancelar' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())

    await user.click(screen.getByRole('checkbox', { name: 'Seleccionar a Ana Torres' }))
    const mixed = await openDelete()
    expect(
      mixed.getByRole('checkbox', { name: 'Avisar por correo a los invitados' }),
    ).toBeInTheDocument()
  })

  it('al reactivar su invitación no promete que el enlace vuelva a funcionar', async () => {
    const { user } = await renderPage([ana, { ...ANONYMIZED_PARTICIPANT, estado: 'cancelado' }])
    await user.click(screen.getByRole('button', { name: `Más acciones para ${NAME}` }))
    await user.click(await screen.findByRole('menuitem', { name: 'Reactivar invitación' }))
    expect(await screen.findByRole('alertdialog')).toHaveTextContent(
      'Recuperará el estado y los pases que tenía antes de cancelarla. Su enlace seguirá sin funcionar, porque sus datos se retiraron. No se le envía ningún mensaje.',
    )
  })

  describe('con la lista desactualizada, muestra el rechazo del backend', () => {
    // En pantalla sigue con sus datos; en el servidor ya se retiraron
    beforeEach(() => server.use(...anonymizedConflictHandlers))

    it('al editar', async () => {
      const { user } = await renderPage([ana])
      await user.click(screen.getByRole('button', { name: 'Editar datos de Ana Torres' }))
      const dialog = within(await screen.findByRole('dialog'))
      await user.type(dialog.getByLabelText('Nombres'), 'Ana')
      await user.click(dialog.getByRole('button', { name: 'Guardar cambios' }))
      expect(await screen.findByText(ANONYMIZED_ERROR.error)).toBeInTheDocument()
    })

    it('al inscribir', async () => {
      const { user } = await renderPage([bruno])
      await user.click(screen.getByRole('button', { name: 'Inscribir a Bruno Díaz' }))
      const dialog = within(await screen.findByRole('dialog'))
      await user.type(await dialog.findByLabelText('DNI'), '44556677')
      await user.type(dialog.getByLabelText('Edad'), '30')
      await user.click(dialog.getByRole('checkbox', { name: /autoriz/ }))
      await user.click(dialog.getByRole('button', { name: /Inscribir|Registrar|Guardar/ }))
      expect(await screen.findByText(ANONYMIZED_ERROR.error)).toBeInTheDocument()
    })

    it('al guardar acompañantes', async () => {
      const { user } = await renderPage([ana])
      await user.click(screen.getByRole('button', { name: 'Más acciones para Ana Torres' }))
      await user.click(await screen.findByRole('menuitem', { name: 'Acompañantes' }))
      const dialog = within(await screen.findByRole('dialog'))
      await user.type(dialog.getAllByLabelText('Nombres')[0], 'Luz')
      await user.click(dialog.getByRole('button', { name: /Guardar/ }))
      expect(await screen.findByText(ANONYMIZED_ERROR.error)).toBeInTheDocument()
    })
  })
})
