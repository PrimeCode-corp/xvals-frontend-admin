import { Navigate, Outlet, useLocation } from 'react-router'

import { AUTH_ROUTES } from '../constants/auth.routes'
import { selectIsAuthenticated, useAuthSessionStore } from '../stores/auth.store'
import type { AuthRedirectState } from '../utils/redirect'

/** Solo deja pasar con sesión. Sin sesión, redirige al login recordando la ruta de origen. */
export function ProtectedRoute() {
  const isAuthenticated = useAuthSessionStore(selectIsAuthenticated)
  const location = useLocation()

  if (!isAuthenticated) {
    const state: AuthRedirectState = { from: location }
    return <Navigate to={AUTH_ROUTES.LOGIN} replace state={state} />
  }

  return <Outlet />
}
