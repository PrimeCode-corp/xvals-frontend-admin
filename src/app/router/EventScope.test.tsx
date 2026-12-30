import { QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw/http'
import { describe, expect, it } from 'vitest'

import { useEventsLastEventStore } from '@/modules/events'
import { env } from '@/shared/constants/env'
import {
  eventHandlersWith,
  TEST_EVENT,
  TEST_EVENT_2,
  TEST_PARTICIPANTS,
  TEST_STATUS,
  TEST_UNLINK_REQUEST,
} from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import { createTestQueryClient } from '@/test/render'
import { loginAs } from '@/test/session'

import { AppRouter } from './AppRouter'

const apiUrl = (path: string) => `${env.VITE_API_URL}${path}`

function renderAt(path: string) {
  window.history.replaceState(null, '', path)
  render(
    <QueryClientProvider client={createTestQueryClient()}>
      <AppRouter />
    </QueryClientProvider>,
  )
  return userEvent.setup()
}

/** Dos eventos y, como el backend, 400 si falta `?evento=`. Solo el 1 tiene invitados. */
function useTwoEvents() {
  const required = () =>
    HttpResponse.json({ error: 'Elige un evento.', motivo: 'evento_requerido' }, { status: 400 })
  server.use(
    ...eventHandlersWith([TEST_EVENT_2, TEST_EVENT]),
    http.get(apiUrl('/invitados/'), ({ request }) => {
      const id = new URL(request.url).searchParams.get('evento')
      if (!id) return required()
      return HttpResponse.json(id === '1' ? TEST_PARTICIPANTS : [])
    }),
    http.get(apiUrl('/status/'), ({ request }) =>
      new URL(request.url).searchParams.get('evento') ? HttpResponse.json(TEST_STATUS) : required(),
    ),
  )
}

const menu = () => within(screen.getByLabelText('Menú principal'))

describe('Evento activo en la URL', () => {
  it('con uno solo, el inicio y los enlaces de antes abren ese evento', async () => {
    loginAs('superadmin')
    renderAt('/participantes?incompletos=1')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Participantes' }),
    ).toBeInTheDocument()
    expect(window.location.pathname).toBe('/quinceanos/1/participantes')
  })

  it('con varios y ninguno abierto antes, pide elegir', async () => {
    useTwoEvents()
    loginAs('superadmin')
    renderAt('/')

    expect(await screen.findByRole('heading', { level: 1, name: 'Quinceaños' })).toBeInTheDocument()
    expect(window.location.pathname).toBe('/quinceanos')
    expect(await menu().findByText('Elige un quinceaños')).toBeInTheDocument()
    expect(menu().queryByRole('link', { name: 'Participantes' })).not.toBeInTheDocument()
    // `/status/` no falla por falta de evento
    expect(await screen.findByText('API conectada')).toBeInTheDocument()
  })

  it('con varios, el inicio vuelve al último abierto', async () => {
    useTwoEvents()
    useEventsLastEventStore.getState().remember(2)
    loginAs('superadmin')
    renderAt('/')

    await waitFor(() => expect(window.location.pathname).toBe('/quinceanos/2'))
    expect(await menu().findByText('XV de Valentina')).toBeInTheDocument()
  })

  it('un último evento que ya no se ve no se usa', async () => {
    useTwoEvents()
    useEventsLastEventStore.getState().remember(99)
    loginAs('superadmin')
    renderAt('/')

    await waitFor(() => expect(window.location.pathname).toBe('/quinceanos'))
  })

  it('sin eventos, lleva a la lista vacía y oculta sus secciones', async () => {
    server.use(...eventHandlersWith([]))
    loginAs('superadmin')
    renderAt('/')

    expect(await screen.findByText('Aún no tienes un quinceaños')).toBeInTheDocument()
    expect(menu().getByText('Sin quinceaños')).toBeInTheDocument()
    expect(menu().queryByRole('link', { name: 'Resumen' })).not.toBeInTheDocument()
    expect(menu().getByRole('link', { name: 'Integraciones' })).toBeInTheDocument()
  })

  it.each(['/quinceanos/99', '/quinceanos/99/mesas', '/quinceanos/abc'])(
    '%s: ajeno o inexistente, lo explica',
    async (path) => {
      useTwoEvents()
      loginAs('superadmin')
      const user = renderAt(path)

      expect(await screen.findByText('No encontramos este quinceaños')).toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: 'Ver quinceaños' }))
      expect(await screen.findByRole('article', { name: 'Valentina Ríos' })).toBeInTheDocument()
    },
  )

  it('al cambiar de evento conserva la sección, muestra sus datos y olvida la búsqueda', async () => {
    useTwoEvents()
    loginAs('superadmin')
    const user = renderAt('/quinceanos/1/participantes')

    expect((await screen.findAllByText('Ana Torres')).length).toBeGreaterThan(0)
    const search = screen.getByRole('searchbox')
    await user.type(search, 'Ana')

    await user.click(menu().getByRole('button', { name: /XV de Amanda/ }))
    await user.click(await screen.findByRole('menuitem', { name: 'Valentina Ríos' }))

    await waitFor(() => expect(window.location.pathname).toBe('/quinceanos/2/participantes'))
    expect(await menu().findByText('XV de Valentina')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByText('Ana Torres')).not.toBeInTheDocument())
    expect(screen.getByRole('searchbox')).toHaveValue('')
  })

  it('al llegar a otro evento con ?incompletos=1, conserva ese filtro', async () => {
    useTwoEvents()
    useEventsLastEventStore.getState().remember(2)
    loginAs('superadmin')
    renderAt('/quinceanos/1/participantes?incompletos=1')

    await screen.findByRole('heading', { level: 1, name: 'Participantes' })
    await waitFor(() => expect(window.location.search).toBe(''))
    const { useParticipantsFiltersStore } = await import('@/modules/participants')
    expect(useParticipantsFiltersStore.getState().onlyIncomplete).toBe(true)
  })

  it('fuera de un evento, el menú sigue enlazando al último abierto', async () => {
    useTwoEvents()
    useEventsLastEventStore.getState().remember(2)
    loginAs('superadmin')
    renderAt('/seguridad')

    expect(await menu().findByRole('link', { name: 'Mesas' })).toHaveAttribute(
      'href',
      '/quinceanos/2/mesas',
    )
  })

  it.each(['', '/participantes', '/asistencia', '/mesas', '/chat', '/envios', '/configuracion'])(
    'la sección "%s" pide todos sus datos con el evento de la URL',
    async (section) => {
      server.use(...eventHandlersWith([TEST_EVENT_2, TEST_EVENT]))
      const requests: URL[] = []
      server.use(
        http.get(`${env.VITE_API_URL}/*`, ({ request }) => {
          requests.push(new URL(request.url))
        }),
      )
      loginAs('superadmin')
      renderAt(`/quinceanos/2${section}`)

      await menu().findByText('XV de Valentina')
      const scoped = () =>
        requests.filter(({ pathname }) => !/\/(eventos|cuenta|correo|waba)\//.test(pathname))
      await waitFor(() => expect(scoped().length).toBeGreaterThan(1))
      expect(scoped().filter((url) => url.searchParams.get('evento') !== '2')).toEqual([])
    },
  )
})

describe('Solicitud de desvinculación en el evento', () => {
  const event = {
    ...TEST_EVENT,
    planner: { id: '12', name: 'Paula Luna' },
    anfitrion: { id: '30', name: 'Hugo Paz' },
    solicitud_desvinculacion: TEST_UNLINK_REQUEST,
  }

  it('el planner la ve en cualquier sección y en el menú; si entrega el quinceaños, vuelve a la lista', async () => {
    server.use(...eventHandlersWith([event, TEST_EVENT_2]))
    loginAs('planner')
    const user = renderAt('/quinceanos/1/participantes')

    expect(await screen.findByText('Hugo Paz pidió desvincularse de ti')).toBeInTheDocument()
    expect(
      menu().getByRole('img', { name: '1 solicitud de desvinculación por atender' }),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Ver solicitud' }))
    await user.click(await screen.findByRole('button', { name: 'Aceptar y desvincular' }))
    await user.click(await screen.findByRole('button', { name: 'Desvincular a Paula Luna' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Quinceaños' })).toBeInTheDocument()
    expect(window.location.pathname).toBe('/quinceanos')
    expect(screen.queryByRole('article', { name: 'Amanda Claribel' })).not.toBeInTheDocument()
    await waitFor(() =>
      expect(menu().queryByRole('img', { name: /por atender/ })).not.toBeInTheDocument(),
    )
  })

  it('el anfitrión sigue la suya en el resumen, sin repetirla en cada sección', async () => {
    server.use(...eventHandlersWith([event]))
    loginAs('anfitrion')
    const user = renderAt('/quinceanos/1')

    expect(await screen.findByText('Pediste desvincularte de Paula Luna')).toBeInTheDocument()
    await user.click(await menu().findByRole('link', { name: /Participantes/ }))
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Participantes' }),
    ).toBeInTheDocument()
    expect(screen.queryByText('Pediste desvincularte de Paula Luna')).not.toBeInTheDocument()
    expect(menu().queryByRole('img', { name: /por atender/ })).not.toBeInTheDocument()
  })
})
