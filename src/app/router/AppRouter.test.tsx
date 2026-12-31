import { QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw/http'
import { describe, expect, it } from 'vitest'

import { useAuthSessionStore } from '@/modules/auth'
import { env } from '@/shared/constants/env'
import {
  accountHandlerWith,
  cancelledParticipantsHandler,
  cancelledStatusHandler,
  deletedParticipantsHandlers,
  createTestSession,
  eventHandlersWith,
  TEST_ACCOUNT,
  TEST_DELETED,
  TEST_EVENT,
  TEST_USER,
  withPermissions,
} from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import { createTestQueryClient } from '@/test/render'
import { loginAs } from '@/test/session'

import { AppRouter } from './AppRouter'

// AppRouter trae su propio BrowserRouter: la ruta se fija con window.history.
function renderAt(path: string) {
  window.history.replaceState(null, '', path)
  return render(
    <QueryClientProvider client={createTestQueryClient()}>
      <AppRouter />
    </QueryClientProvider>,
  )
}

// Las páginas de acceso tienen su propio <main>: se reconoce MainLayout por su topbar.
const expectNoMainLayout = () =>
  expect(screen.queryByRole('button', { name: 'Abrir menú' })).not.toBeInTheDocument()

const login = () => useAuthSessionStore.getState().login(createTestSession())

/** El único evento, con cambios. */
const useEvent = (changes: Partial<typeof TEST_EVENT>) =>
  server.use(...eventHandlersWith([{ ...TEST_EVENT, ...changes }]))

describe('AppRouter', () => {
  it('/ sin sesión redirige a /login, que se muestra sin MainLayout', async () => {
    renderAt('/')

    expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
    expect(window.location.pathname).toBe('/login')
    expectNoMainLayout()
  })

  it('una ruta inexistente muestra la 404 sin MainLayout', () => {
    renderAt('/no-existe')

    expect(screen.getByRole('heading', { name: '404' })).toBeInTheDocument()
    expectNoMainLayout()
  })

  it('con sesión, / muestra el resumen del evento dentro de MainLayout', async () => {
    login()
    renderAt('/')

    const heading = await screen.findByRole('heading', { name: 'Resumen del evento' })
    expect(screen.getByRole('main')).toContainElement(heading)
  })

  it('con sesión, /login redirige al evento', async () => {
    login()
    renderAt('/login')

    expect(await screen.findByRole('heading', { name: 'Resumen del evento' })).toBeInTheDocument()
    expect(window.location.pathname).toBe('/quinceanos/1')
  })

  it('el menú lateral navega entre secciones', async () => {
    login()
    renderAt('/')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('link', { name: 'Participantes' }))

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Participantes' }),
    ).toBeInTheDocument()
    expect(window.location.pathname).toBe('/quinceanos/1/participantes')
  })

  it('"Invitación web" está en el menú de quien puede gestionarla', async () => {
    login()
    renderAt('/')
    await userEvent.setup().click(await screen.findByRole('link', { name: 'Invitación web' }))

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Invitación web' }),
    ).toBeInTheDocument()
    expect(window.location.pathname).toBe('/quinceanos/1/invitacion-web')
  })

  it('"Invitación web" no se ofrece ni se abre sin sus permisos', async () => {
    loginAs('planner')
    renderAt('/quinceanos/1/invitacion-web')

    expect(await screen.findByText('No tienes acceso a esta sección')).toBeInTheDocument()
    // La miga de pan sí la nombra
    expect(
      within(screen.getByLabelText('Menú principal')).queryByRole('link', {
        name: 'Invitación web',
      }),
    ).not.toBeInTheDocument()
  })

  it('el contador de invitados del menú es el del backend', async () => {
    login()
    renderAt('/')
    const menu = screen.getByLabelText('Menú principal')

    expect(await within(menu).findByText('3')).toBeInTheDocument()
  })

  it('el contador de invitados del menú no cuenta a los cancelados', async () => {
    // La lista trae a los 3 (Ana, cancelada); `stats.total_invitados`, a los 2 que siguen invitados
    server.use(cancelledParticipantsHandler, cancelledStatusHandler)
    login()
    renderAt('/participantes')
    const menu = screen.getByLabelText('Menú principal')

    expect(await screen.findByRole('button', { name: /Cancelados/ })).toBeInTheDocument()
    expect(await within(menu).findByText('2')).toBeInTheDocument()
    expect(within(menu).queryByText('3')).not.toBeInTheDocument()
  })

  it('/recuperar y /restablecer/:token son rutas de invitado sin MainLayout', async () => {
    renderAt('/recuperar')
    expect(await screen.findByRole('heading', { name: 'Recupera tu acceso' })).toBeInTheDocument()
    expectNoMainLayout()
  })

  it('/restablecer/:token se abre también con sesión, sin MainLayout', async () => {
    login()
    renderAt('/restablecer/reset-valido')

    expect(
      await screen.findByRole('heading', { name: 'Crea tu contraseña nueva' }),
    ).toBeInTheDocument()
    expect(window.location.pathname).toBe('/restablecer/reset-valido')
    expectNoMainLayout()
  })

  it('el menú lleva a Seguridad y el nombre refleja la edición de Mis datos', async () => {
    login()
    renderAt('/')
    const user = userEvent.setup()

    // El bloque de usuario del menú muestra el nombre de la cuenta y lleva a /seguridad.
    await user.click(await screen.findByRole('link', { name: /Ana Pérez/ }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Seguridad' })).toBeInTheDocument()

    const nombres = await screen.findByLabelText('Nombres')
    await user.clear(nombres)
    await user.type(nombres, 'Ana María')
    await user.click(screen.getByRole('button', { name: 'Guardar datos' }))

    expect(await screen.findByRole('link', { name: /Ana María Pérez/ })).toBeInTheDocument()
  })

  it('cerrar sesión desde el menú lleva al login', async () => {
    login()
    renderAt('/')
    const user = userEvent.setup()

    await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }))

    expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
    expect(useAuthSessionStore.getState().token).toBeNull()
  })

  it('el panel no tiene página del invitado: /i/:token es una ruta inexistente', () => {
    renderAt('/i/tok-ana')

    expect(screen.getByRole('heading', { name: '404' })).toBeInTheDocument()
    expectNoMainLayout()
  })
})

// ---------- Panel por rol ----------

const menuLinks = () =>
  within(screen.getByLabelText('Menú principal'))
    .getAllByRole('link')
    .map((link) => link.textContent?.trim() ?? '')
    .filter((text) =>
      [
        'Resumen',
        'Participantes',
        'Chat con invitados',
        'Envíos',
        'Ajustes',
        'Integraciones',
        'Seguridad',
        'Referencia API',
      ].includes(text),
    )

describe('AppRouter · roles', () => {
  it('superadministrador: todo el menú y el asistente', async () => {
    loginAs('superadmin')
    renderAt('/')

    expect(await screen.findByRole('heading', { name: 'Resumen del evento' })).toBeInTheDocument()
    expect(menuLinks()).toEqual([
      'Resumen',
      'Participantes',
      'Chat con invitados',
      'Envíos',
      'Ajustes',
      'Integraciones',
      'Seguridad',
      'Referencia API',
    ])
    expect(screen.getByRole('button', { name: 'Abrir asistente virtual' })).toBeInTheDocument()
  })

  it('administrador: sin Integraciones ni Referencia API, y esas rutas dicen que no tiene acceso', async () => {
    loginAs('administrador')
    renderAt('/integraciones')

    expect(await screen.findByText('No tienes acceso a esta sección')).toBeInTheDocument()
    await screen.findByRole('link', { name: 'Resumen' })
    expect(menuLinks()).toEqual([
      'Resumen',
      'Participantes',
      'Chat con invitados',
      'Envíos',
      'Ajustes',
      'Seguridad',
    ])
    expect(screen.getByRole('button', { name: 'Abrir asistente virtual' })).toBeInTheDocument()
  })

  it('cliente: solo Resumen, Participantes, Envíos y Seguridad; sin chat, ajustes ni asistente', async () => {
    loginAs('cliente')
    renderAt('/chat')

    expect(await screen.findByText('No tienes acceso a esta sección')).toBeInTheDocument()
    expect(menuLinks()).toEqual(['Resumen', 'Participantes', 'Envíos', 'Seguridad'])
    expect(
      screen.queryByRole('button', { name: 'Abrir asistente virtual' }),
    ).not.toBeInTheDocument()

    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Ir al resumen' }))
    expect(await screen.findByRole('heading', { name: 'Resumen del evento' })).toBeInTheDocument()
  })

  it('planner: todas las secciones de sus eventos y el asistente, sin configuración global', async () => {
    loginAs('planner')
    renderAt('/configuracion')

    expect(await screen.findByRole('heading', { level: 1, name: /Ajustes/ })).toBeInTheDocument()
    expect(menuLinks()).toEqual([
      'Resumen',
      'Participantes',
      'Chat con invitados',
      'Envíos',
      'Ajustes',
      'Seguridad',
    ])
    expect(screen.getByRole('button', { name: 'Abrir asistente virtual' })).toBeInTheDocument()
  })

  const HOST_MENU = ['Resumen', 'Participantes', 'Envíos', 'Seguridad']

  it.each(['/chat', '/integraciones', '/configuracion'])(
    'anfitrión con planner: sin acceso a %s, ni en el menú, ni al asistente',
    async (path) => {
      useEvent({ planner: { id: '20', name: 'Paula Luna' } })
      loginAs('anfitrion')
      renderAt(path)

      expect(await screen.findByText('No tienes acceso a esta sección')).toBeInTheDocument()
      await screen.findByRole('link', { name: 'Envíos' })
      expect(menuLinks()).toEqual(HOST_MENU)
      expect(
        screen.queryByRole('button', { name: 'Abrir asistente virtual' }),
      ).not.toBeInTheDocument()
    },
  )

  it('anfitrión sin planner: además, los ajustes de su evento', async () => {
    loginAs('anfitrion')
    renderAt('/configuracion')

    expect(await screen.findByRole('heading', { level: 1, name: /Ajustes/ })).toBeInTheDocument()
    expect(menuLinks()).toEqual(['Resumen', 'Participantes', 'Envíos', 'Ajustes', 'Seguridad'])
  })

  it('manda el permiso del evento, no el rol', async () => {
    useEvent({ permisos: { ...withPermissions(TEST_EVENT).permisos, chat: false } })
    loginAs('superadmin')
    renderAt('/chat')

    expect(await screen.findByText('No tienes acceso a esta sección')).toBeInTheDocument()
    expect(menuLinks()).not.toContain('Chat con invitados')
  })

  it('backend sin permisos por evento ni datos de roles: solo lectura, sin romperse', async () => {
    const { roles_asignables: _roles, eventos: _quota, ...oldAccount } = TEST_ACCOUNT
    loginAs('administrador')
    server.use(
      http.get(`${env.VITE_API_URL}/eventos/`, () => HttpResponse.json([TEST_EVENT])),
      http.get(`${env.VITE_API_URL}/eventos/:id/`, () => HttpResponse.json(TEST_EVENT)),
      http.get(`${env.VITE_API_URL}/cuenta/`, () =>
        HttpResponse.json({ ...oldAccount, rol: 'administrador' }),
      ),
    )
    renderAt('/participantes')

    expect((await screen.findAllByText('Ana Torres')).length).toBeGreaterThan(0)
    expect(menuLinks()).toEqual(['Resumen', 'Participantes', 'Seguridad'])
    expect(screen.queryByRole('button', { name: 'Nuevo participante' })).not.toBeInTheDocument()

    const user = userEvent.setup()
    await user.click(screen.getByRole('link', { name: 'Quinceaños' }))
    expect(await screen.findByRole('article', { name: 'Amanda Claribel' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Nuevo quinceaños' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: 'Seguridad' }))
    expect(await screen.findByText('Mis datos')).toBeInTheDocument()
    expect(screen.queryByRole('tab', { name: 'Usuarios' })).not.toBeInTheDocument()
  })

  it('planner: crea el anfitrión de uno de sus quinceaños desde Usuarios', async () => {
    loginAs('planner')
    renderAt('/seguridad')
    const user = userEvent.setup()
    await user.click(await screen.findByRole('tab', { name: 'Usuarios' }))
    await user.click(await screen.findByRole('button', { name: 'Nuevo usuario' }))
    const dialog = within(await screen.findByRole('dialog'))

    // Solo puede dar el rol Anfitrión, y ligado a un evento
    expect(within(dialog.getByLabelText('Rol')).getAllByRole('option')).toHaveLength(1)
    await user.type(dialog.getByLabelText('Usuario'), 'nuevo')
    await user.type(dialog.getByLabelText('Nombres'), 'Nuevo')
    await user.type(dialog.getByLabelText('Apellidos'), 'Usuario')
    await user.type(dialog.getByLabelText('Correo'), 'nuevo@example.com')
    await user.click(dialog.getByRole('button', { name: 'Crear e invitar' }))
    expect(await dialog.findByText('Elige el quinceaños')).toBeInTheDocument()

    await user.selectOptions(dialog.getByLabelText('Quinceaños'), 'Amanda Claribel')
    await user.click(dialog.getByRole('button', { name: 'Crear e invitar' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('un rol que el panel no conoce inicia sesión, pero sin permisos', async () => {
    const session = createTestSession()
    server.use(
      http.post(`${env.VITE_API_URL}/auth/login`, () =>
        HttpResponse.json({ ...session, user: { ...session.user, rol: 'supervisor' } }),
      ),
      http.get(`${env.VITE_API_URL}/cuenta/`, () =>
        HttpResponse.json({ ...TEST_ACCOUNT, rol: 'supervisor' }),
      ),
    )
    renderAt('/login')
    const user = userEvent.setup()
    await user.type(await screen.findByLabelText('Usuario'), 'ana')
    await user.type(screen.getByLabelText('Contraseña'), 'secreta')
    await user.click(screen.getByRole('button', { name: /Iniciar sesión|Ingresar|Entrar/ }))

    expect(await screen.findByText('No tienes acceso a esta sección')).toBeInTheDocument()
    expect(menuLinks()).toEqual([])
    expect(useAuthSessionStore.getState().token).not.toBeNull()
  })

  it('sesión guardada sin rol: espera a la cuenta (no asume superadmin)', async () => {
    server.use(accountHandlerWith({ rol: 'cliente' }))
    const { rol: _rol, ...userWithoutRole } = TEST_USER
    useAuthSessionStore.getState().login(createTestSession({ user: userWithoutRole }))
    renderAt('/chat')

    expect(await screen.findByText('Cargando permisos…')).toBeInTheDocument()
    expect(await screen.findByText('No tienes acceso a esta sección')).toBeInTheDocument()
  })
})

describe('AppRouter · evento en el menú', () => {
  const login = () => useAuthSessionStore.getState().login(createTestSession())

  it('muestra el nombre de pila y la fecha del evento que está abierto', async () => {
    useEvent({ nombre_quinceanera: 'Valentina Ríos', fecha: '2027-01-01' })
    login()
    renderAt('/')

    const name = await screen.findByText('XV de Valentina')
    // Sin corrimiento de día: el 1 de enero no pasa al 31 de diciembre
    expect(name.parentElement).toHaveTextContent(/^XV de Valentina1 de enero, 2027$/)
  })

  it('sin fecha del evento, oculta esa línea', async () => {
    useEvent({ nombre_quinceanera: 'Valentina Ríos', fecha: null })
    login()
    renderAt('/')

    const name = await screen.findByText('XV de Valentina')
    // Solo el nombre: ni fecha ni separador suelto
    expect(name.parentElement).toHaveTextContent(/^XV de Valentina$/)
    expect(name.parentElement?.children).toHaveLength(1)
  })

  it('sin nombre de la quinceañera, muestra un título genérico', async () => {
    useEvent({ nombre_quinceanera: '', fecha: '2026-12-21' })
    login()
    renderAt('/')

    // La fecha confirma que ya llegó el evento
    const date = await screen.findByText('21 de diciembre, 2026')
    expect(date.parentElement).toHaveTextContent(/^XV años21 de diciembre, 2026$/)
  })
})

describe('Invitados eliminados', () => {
  const DELETED = '/quinceanos/1/participantes/eliminados'

  it.each(['administrador', 'superadmin'] as const)(
    '%s entra desde Participantes y, al restaurar, la lista se pone al día',
    async (rol) => {
      loginAs(rol)
      server.use(...deletedParticipantsHandlers([TEST_DELETED]))
      renderAt('/quinceanos/1/participantes')
      const user = userEvent.setup()
      await screen.findByText('Ana Torres')
      expect(screen.queryByText('Diego Paz')).not.toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: 'Eliminados' }))

      await user.click(await screen.findByRole('button', { name: 'Restaurar a Diego Paz' }))
      const dialog = within(await screen.findByRole('dialog'))
      await user.click(dialog.getByRole('button', { name: 'Restaurar' }))
      await screen.findByText('Volvió 1 invitado')
      await user.click(dialog.getByRole('button', { name: 'Cerrar' }))
      await user.click(screen.getByRole('button', { name: 'Volver a Participantes' }))
      expect(await screen.findByText('Diego Paz')).toBeInTheDocument()
    },
  )

  it.each(['planner', 'anfitrion', 'cliente'] as const)(
    '%s no ve la entrada ni puede abrir la página',
    async (rol) => {
      loginAs(rol)
      renderAt('/quinceanos/1/participantes')
      await screen.findByText('Ana Torres')
      expect(screen.queryByRole('button', { name: 'Eliminados' })).not.toBeInTheDocument()
      cleanup()

      renderAt(DELETED)
      expect(await screen.findByText('No tienes acceso a esta sección')).toBeInTheDocument()
    },
  )

  it('si pierde el permiso con la página abierta, deja de mostrarla', async () => {
    loginAs('administrador')
    const { restaurar_invitados: _, ...rest } = withPermissions(TEST_EVENT).permisos
    let allowed = true
    server.use(
      http.get(`${env.VITE_API_URL}/eventos/:id/`, () => {
        const permisos = { ...rest, restaurar_invitados: allowed }
        allowed = false
        return HttpResponse.json({ ...withPermissions(TEST_EVENT), permisos })
      }),
      http.get(`${env.VITE_API_URL}/invitados/eliminados/`, () =>
        HttpResponse.json({ error: 'Sin permiso.', motivo: 'sin_permiso' }, { status: 403 }),
      ),
    )
    renderAt(DELETED)
    expect(await screen.findByText('No tienes acceso a esta sección')).toBeInTheDocument()
  })

  it('si el quinceaños se eliminó con la página abierta, lo dice', async () => {
    loginAs('administrador')
    const gone = () =>
      HttpResponse.json(
        { error: 'El quinceaños no existe.', motivo: 'evento_no_encontrado' },
        { status: 404 },
      )
    let exists = true
    server.use(
      http.get(`${env.VITE_API_URL}/eventos/:id/`, () => {
        if (!exists) return gone()
        exists = false
        return HttpResponse.json(withPermissions(TEST_EVENT))
      }),
      http.get(`${env.VITE_API_URL}/invitados/eliminados/`, gone),
    )
    renderAt(DELETED)
    expect(await screen.findByText('No encontramos este quinceaños')).toBeInTheDocument()
  })
})
