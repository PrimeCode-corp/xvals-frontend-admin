import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw/http'
import { beforeEach, describe, expect, it } from 'vitest'

import { eventsKeys } from '@/modules/events'
import { env } from '@/shared/constants/env'
import {
  ANONYMIZED_PARTICIPANT,
  TEST_EVENT,
  TEST_PARTICIPANTS,
  withPermissions,
} from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import { renderWithProviders } from '@/test/render'
import { loginAs } from '@/test/session'

import { ParticipantsPage } from './participants'

const url = (path: string) => `${env.VITE_API_URL}${path}`
const [ana, bruno] = TEST_PARTICIPANTS
const otherAnonymized = { ...ANONYMIZED_PARTICIPANT, id: 6, referencia: '6BJW' }

async function renderPage(participants: object[]) {
  server.use(http.get(url('/invitados/'), () => HttpResponse.json(participants)))
  const utils = renderWithProviders(<ParticipantsPage />)
  await screen.findByText('Ana Torres')
  return utils
}

const rowWith = (text: string) => within(screen.getByText(text).closest('tr') as HTMLElement)
const search = () => screen.getByLabelText('Buscar participantes')

describe('ParticipantsPage · referencia', () => {
  beforeEach(() => loginAs('superadmin'))

  it('se ve en cada fila y distingue a los invitados con los datos retirados', async () => {
    await renderPage([ana, ANONYMIZED_PARTICIPANT, otherAnonymized])

    expect(rowWith('Ana Torres').getByText('4F2K').parentElement).toHaveTextContent('Ref. 4F2K')
    expect(rowWith('5XCN').getByText('Invitado anonimizado')).toBeInTheDocument()
    expect(rowWith('6BJW').getByText('Invitado anonimizado')).toBeInTheDocument()
  })

  it('busca por ella sin distinguir mayúsculas ni espacios', async () => {
    const { user } = await renderPage([ana, bruno, ANONYMIZED_PARTICIPANT, otherAnonymized])
    expect(search()).toHaveAttribute(
      'title',
      expect.stringMatching(/^Buscar por nombre, referencia,/),
    )

    await user.type(search(), ' 6b jw')
    expect(screen.getByText('6BJW')).toBeInTheDocument()
    expect(screen.queryByText('5XCN')).not.toBeInTheDocument()
    expect(screen.queryByText('Ana Torres')).not.toBeInTheDocument()

    // Completa: la del quinceaños tiene que ser la del abierto
    await user.clear(search())
    await user.type(search(), 'kx7m-4f2k')
    expect(screen.getByText('Ana Torres')).toBeInTheDocument()
    expect(screen.queryByText('6BJW')).not.toBeInTheDocument()
    await user.clear(search())
    await user.type(search(), 'B9TR-4F2K')
    expect(screen.getByText('Sin resultados')).toBeInTheDocument()
  })

  it('está en el detalle, con un botón para copiarla', async () => {
    const { user } = await renderPage([ana])
    await user.click(screen.getByRole('button', { name: /^Ver detalle/ }))

    const dialog = within(await screen.findByRole('dialog'))
    expect(dialog.getByText('Referencia')).toBeInTheDocument()
    await user.click(dialog.getByRole('button', { name: 'Copiar la referencia KX7M-4F2K' }))
    expect(await navigator.clipboard.readText()).toBe('KX7M-4F2K')
  })

  it('si el quinceaños no tiene la suya, muestra solo la del invitado', async () => {
    const { user, queryClient } = await renderPage([ana])
    const { referencia: _, ...event } = withPermissions(TEST_EVENT)
    server.use(http.get(url('/eventos/1/'), () => HttpResponse.json(event)))
    await queryClient.invalidateQueries({ queryKey: eventsKeys.detail(1) })
    await user.click(screen.getByRole('button', { name: /^Ver detalle/ }))
    const dialog = within(await screen.findByRole('dialog'))
    expect(await dialog.findByRole('button', { name: 'Copiar la referencia 4F2K' })).toBeVisible()
  })

  it('con un backend que no la envía no pinta nada', async () => {
    const { referencia: _, ...withoutReference } = ana
    const { user } = await renderPage([withoutReference])
    expect(screen.queryByText(/Ref\./)).not.toBeInTheDocument()
    expect(search()).toHaveAttribute('placeholder', expect.not.stringContaining('referencia'))

    await user.click(screen.getByRole('button', { name: /^Ver detalle/ }))
    const dialog = within(await screen.findByRole('dialog'))
    expect(dialog.queryByText('Referencia')).not.toBeInTheDocument()
  })
})
