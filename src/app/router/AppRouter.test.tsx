import { QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { useAuthSessionStore } from '@/modules/auth'
import {
  accountHandlerWith,
  cancelledParticipantsHandler,
  cancelledStatusHandler,
  createTestSession,
  settingsHandlerWith,
  TEST_USER,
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

  it('con sesión, / muestra el resumen dentro de MainLayout', () => {
    login()
    renderAt('/')

    expect(screen.getByRole('main')).toContainElement(
      screen.getByRole('heading', { name: 'Resumen del evento' }),
    )
  })

  it('con sesión, /login redirige a /', async () => {
    login()
    renderAt('/login')

    expect(await screen.findByRole('heading', { name: 'Resumen del evento' })).toBeInTheDocument()
    expect(window.location.pathname).toBe('/')
  })

  it('el menú lateral navega entre secciones', async () => {
    login()
    renderAt('/')
    const user = userEvent.setup()

    await user.click(screen.getByRole('link', { name: 'Participantes' }))

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Participantes' }),
    ).toBeInTheDocument()
    expect(window.location.pathname).toBe('/participantes')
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

  it('la invitación pública /i/:token se ve sin sesión y sin MainLayout', async () => {
    renderAt('/i/tok-ana')

    expect(await screen.findByRole('heading', { name: '¡Hola, Ana Torres!' })).toBeInTheDocument()
    expect(window.location.pathname).toBe('/i/tok-ana')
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

  it('muestra el nombre de pila y la fecha del evento que manda la configuración', async () => {
    server.use(
      settingsHandlerWith({ nombre_quinceanera: 'Valentina Ríos', fecha_evento: '2027-01-01' }),
    )
    login()
    renderAt('/')

    const name = await screen.findByText('XV de Valentina')
    // Sin corrimiento de día: el 1 de enero no pasa al 31 de diciembre
    expect(name.parentElement).toHaveTextContent(/^XV de Valentina1 de enero, 2027$/)
  })

  it('sin fecha del evento, oculta esa línea', async () => {
    server.use(settingsHandlerWith({ nombre_quinceanera: 'Valentina Ríos', fecha_evento: null }))
    login()
    renderAt('/')

    const name = await screen.findByText('XV de Valentina')
    // Solo el nombre: ni fecha ni separador suelto
    expect(name.parentElement).toHaveTextContent(/^XV de Valentina$/)
    expect(name.parentElement?.children).toHaveLength(1)
  })

  it('sin nombre de la quinceañera, muestra un título genérico', async () => {
    server.use(settingsHandlerWith({ nombre_quinceanera: null, fecha_evento: '2026-12-21' }))
    login()
    renderAt('/')

    // La fecha confirma que ya llegó la configuración
    const date = await screen.findByText('21 de diciembre, 2026')
    expect(date.parentElement).toHaveTextContent(/^XV años21 de diciembre, 2026$/)
  })
})
