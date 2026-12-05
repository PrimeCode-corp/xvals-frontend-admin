import { screen } from '@testing-library/react'
import { Route, Routes, useLocation } from 'react-router'
import { describe, expect, it } from 'vitest'

import { createTestSession } from '@/test/msw/handlers'
import { renderWithProviders } from '@/test/render'

import { AUTH_ROUTES } from '../constants/auth.routes'
import { useAuthSessionStore } from '../stores/auth.store'
import { getRedirectPath } from '../utils/redirect'
import { ProtectedRoute } from './ProtectedRoute'

function LoginStub() {
  const location = useLocation()
  return <p>Login (volver a {getRedirectPath(location.state)})</p>
}

function renderRoutes(initialPath: string) {
  return renderWithProviders(
    <Routes>
      <Route path={AUTH_ROUTES.LOGIN} element={<LoginStub />} />
      <Route element={<ProtectedRoute />}>
        <Route path="/privada" element={<p>Contenido privado</p>} />
      </Route>
    </Routes>,
    { initialEntries: [initialPath] },
  )
}

describe('ProtectedRoute', () => {
  it('sin sesión redirige a /login y guarda la ruta de origen', () => {
    renderRoutes('/privada?tab=1')

    expect(screen.getByText('Login (volver a /privada?tab=1)')).toBeInTheDocument()
    expect(screen.queryByText('Contenido privado')).not.toBeInTheDocument()
  })

  it('con sesión renderiza la ruta privada', () => {
    useAuthSessionStore.getState().login(createTestSession())

    renderRoutes('/privada')

    expect(screen.getByText('Contenido privado')).toBeInTheDocument()
  })
})
