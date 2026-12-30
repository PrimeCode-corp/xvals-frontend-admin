import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw/http'
import { Toaster } from 'sonner'
import { beforeEach, describe, expect, it } from 'vitest'

import { env } from '@/shared/constants/env'
import {
  participantsHandlerWith,
  settingsWithoutDniHandler,
  TEST_PARTICIPANTS,
} from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import { renderWithProviders } from '@/test/render'
import { loginAs } from '@/test/session'

import type { Participant } from '../../types/participants.schemas'
import { ParticipantsPage } from './participants'

const [ana, bruno] = TEST_PARTICIPANTS

/** Tres pases extra: una antigua con ingreso y otro con todos sus datos. */
const withCompanions: Participant = {
  ...ana,
  pases_asignados: 3,
  pases_totales: 4,
  pases: [
    { id: 1, numero: 1, es_titular: true, nombre_completo: 'Ana Torres' },
    {
      id: 10,
      numero: 2,
      nombre_completo: 'Rosa Pérez',
      nombres: null,
      apellidos: null,
      ingreso_en: '2026-12-12T20:00:00Z',
    },
    {
      id: 11,
      numero: 3,
      nombre_completo: 'Luis Soto',
      nombres: 'Luis',
      apellidos: 'Soto',
      dni: '12345678',
      fecha_nacimiento: '2010-05-01',
    },
  ],
}

/** Guarda lo enviado; responde con `responses` en orden y después con 200. */
function saveHandler(...responses: (() => Response)[]) {
  const bodies: { acompanantes: object[] }[] = []
  server.use(
    http.put(`${env.VITE_API_URL}/invitados/1/acompanantes/`, async ({ request }) => {
      bodies.push((await request.json()) as { acompanantes: object[] })
      return responses[bodies.length - 1]?.() ?? HttpResponse.json(withCompanions)
    }),
  )
  return bodies
}

async function openMenu(participant: Participant = withCompanions) {
  server.use(participantsHandlerWith([participant, bruno]))
  const { user } = renderWithProviders(
    <>
      <ParticipantsPage />
      <Toaster />
    </>,
  )
  await user.click(await screen.findByRole('button', { name: 'Más acciones para Ana Torres' }))
  return user
}

async function openCompanions(participant?: Participant) {
  const user = await openMenu(participant)
  await user.click(await screen.findByRole('menuitem', { name: 'Acompañantes' }))
  const dialog = await screen.findByRole('dialog')
  const companion = (n: number) =>
    within(within(dialog).getByRole('group', { name: `Acompañante ${n}` }))
  const save = () =>
    user.click(within(dialog).getByRole('button', { name: 'Guardar acompañantes' }))
  return { user, dialog, companion, save }
}

const isClosed = () => waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

beforeEach(() => loginAs('superadmin'))

describe('Acompañantes', () => {
  it('muestra un bloque por pase extra y explica el que tiene un ingreso', async () => {
    const { dialog, companion } = await openCompanions()

    expect(dialog).toHaveTextContent('Tiene 3 pases extra')
    expect(within(dialog).getAllByRole('group', { name: /^Acompañante / })).toHaveLength(3)
    expect(companion(1).getByText('Rosa Pérez')).toBeInTheDocument()
    expect(companion(1).getByText('Pase con ingreso')).toBeInTheDocument()
    expect(companion(1).queryByRole('button', { name: /Quitar/ })).not.toBeInTheDocument()
    expect(companion(2).getByLabelText('Nombres')).toHaveValue('Luis')
    expect(companion(3).getByLabelText('Nacimiento')).toHaveValue('')
  })

  it('no aparece sin pases extra ni con la invitación cancelada', async () => {
    const user = await openMenu({ ...withCompanions, estado: 'cancelado' })
    expect(await screen.findByRole('menuitem', { name: /Reactivar/ })).toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: 'Acompañantes' })).not.toBeInTheDocument()
    await user.keyboard('{Escape}')
    await user.click(screen.getByRole('button', { name: 'Más acciones para Bruno Díaz' }))
    expect(await screen.findByRole('menuitem', { name: /confirmado/ })).toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: 'Acompañantes' })).not.toBeInTheDocument()
  })

  it('guardar sin cambios cierra sin pedir nada', async () => {
    const bodies = saveHandler()
    const { save } = await openCompanions()
    await save()
    await isClosed()
    expect(bodies).toHaveLength(0)
  })

  it('corrige, quita y añade en un solo guardado', async () => {
    const bodies = saveHandler()
    const { user, dialog, companion, save } = await openCompanions()

    await user.type(companion(1).getByLabelText('DNI'), '87654321')
    await user.click(companion(2).getByRole('button', { name: /Quitar/ }))
    expect(within(dialog).getByText('Al guardar se quitará a:')).toBeInTheDocument()
    expect(dialog).toHaveTextContent('Luis Soto')
    await user.type(companion(3).getByLabelText('Nombres'), 'Eva')
    await save()

    await isClosed()
    expect(bodies[0]).toEqual({ acompanantes: [{ id: 10, dni: '87654321' }, { nombres: 'Eva' }] })
    expect(await screen.findByText('Acompañantes de "Ana Torres" guardados')).toBeInTheDocument()
  })

  it('valida el DNI y advierte de uno repetido sin impedir guardarlo', async () => {
    const bodies = saveHandler()
    const { user, dialog, companion, save } = await openCompanions()
    const dni = companion(3).getByLabelText('DNI')

    await user.type(dni, '1234567')
    await save()
    expect(await companion(3).findByText('El DNI debe tener 8 dígitos')).toBeInTheDocument()
    expect(bodies).toHaveLength(0)

    await user.type(dni, '8')
    expect(await within(dialog).findByText('DNI repetido en el grupo')).toBeInTheDocument()
    await save()
    await waitFor(() => expect(bodies).toHaveLength(1))
  })

  it('pone el error del servidor en su fila, aunque haya bloques vacíos antes', async () => {
    saveHandler(() =>
      HttpResponse.json(
        {
          error: 'Revisa los acompañantes.',
          errores: { acompanantes: [{}, { fecha_nacimiento: ['Fecha no válida.'] }] },
        },
        { status: 400 },
      ),
    )
    const { user, companion, save } = await openCompanions()
    // El segundo queda vacío y no se envía: el error de la posición 2 es del tercero
    await user.click(companion(2).getByRole('button', { name: /Quitar/ }))
    await user.type(companion(3).getByLabelText('Nombres'), 'Eva')
    await save()

    expect(await companion(3).findByText('Fecha no válida.')).toBeInTheDocument()
    expect(companion(3).getByLabelText('Nacimiento')).toHaveAttribute('aria-invalid', 'true')
  })

  it('si otra persona cambió la lista, la actualiza sin perder lo escrito', async () => {
    const bodies = saveHandler(() => {
      server.use(
        participantsHandlerWith([
          { ...withCompanions, pases: withCompanions.pases?.filter(({ id }) => id !== 10) },
          bruno,
        ]),
      )
      return HttpResponse.json(
        { error: 'Ya no existe.', motivo: 'acompanante_no_encontrado' },
        { status: 409 },
      )
    })
    const { user, dialog, companion, save } = await openCompanions()
    await user.type(companion(3).getByLabelText('Nombres'), 'Eva')
    await save()

    expect(
      await within(dialog).findByText('Alguien quitó a un acompañante mientras editabas.'),
    ).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Actualizar la lista' }))
    expect(companion(1).getByLabelText('Nombres')).toHaveValue('Luis')
    expect(companion(2).getByLabelText('Nombres')).toHaveValue('Eva')

    await save()
    await isClosed()
    expect(bodies[1]).toEqual({ acompanantes: [{ id: 11 }, { nombres: 'Eva' }] })
  })

  it('con más acompañantes que pases lo explica y deja quitar', async () => {
    const { user, dialog, companion } = await openCompanions({
      ...withCompanions,
      pases_asignados: 1,
    })
    expect(within(dialog).getByText('Hay 2 acompañantes y 1 pase extra')).toBeInTheDocument()
    await user.click(companion(2).getByRole('button', { name: /Quitar/ }))
    expect(within(dialog).getAllByRole('group', { name: /^Acompañante / })).toHaveLength(1)
    expect(within(dialog).queryByText(/Hay 2 acompañantes/)).not.toBeInTheDocument()
  })

  it('oculta el DNI si está desactivado en Ajustes', async () => {
    server.use(settingsWithoutDniHandler)
    const { companion } = await openCompanions()
    await waitFor(() => expect(companion(2).queryByLabelText('DNI')).not.toBeInTheDocument())
    expect(companion(2).getByLabelText('Nacimiento')).toBeInTheDocument()
  })

  it('limpiar y revertir avisan de que se borrarán', async () => {
    const user = await openMenu()
    await user.click(await screen.findByRole('menuitem', { name: 'Revertir respuesta' }))
    let dialog = await screen.findByRole('alertdialog')
    expect(dialog).toHaveTextContent('Se borrará 1 acompañante con sus datos.')
    await user.click(within(dialog).getByRole('button', { name: 'Revertir respuesta' }))
    expect(
      await screen.findByText('Ana Torres: se restauró su respuesta anterior'),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Más acciones para Ana Torres' }))
    await user.click(await screen.findByRole('menuitem', { name: 'Limpiar respuesta' }))
    dialog = await screen.findByRole('alertdialog')
    expect(dialog).toHaveTextContent('Se borrará 1 acompañante con sus datos.')
  })
})
