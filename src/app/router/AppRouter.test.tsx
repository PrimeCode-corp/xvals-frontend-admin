import { QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { useAuthSessionStore } from '@/modules/auth'
import { createTestQueryClient } from '@/test/render'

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

const login = () =>
  useAuthSessionStore.getState().login('token', { id: '1', name: 'Ana', email: 'ana@example.com' })

describe('AppRouter', () => {
  it('/ sin sesión redirige a /login, que se muestra sin MainLayout', async () => {
    renderAt('/')

    expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
    expect(window.location.pathname).toBe('/login')
    expect(screen.queryByRole('main')).not.toBeInTheDocument()
  })

  it('una ruta inexistente muestra la 404 sin MainLayout', () => {
    renderAt('/no-existe')

    expect(screen.getByRole('heading', { name: '404' })).toBeInTheDocument()
    expect(screen.queryByRole('main')).not.toBeInTheDocument()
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

  it('la invitación pública /i/:token se ve sin sesión y sin MainLayout', async () => {
    renderAt('/i/tok-ana')

    expect(await screen.findByRole('heading', { name: '¡Hola, Ana Torres!' })).toBeInTheDocument()
    expect(window.location.pathname).toBe('/i/tok-ana')
    expect(screen.queryByRole('main')).not.toBeInTheDocument()
  })
})
