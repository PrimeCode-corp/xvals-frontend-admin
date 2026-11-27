import { Navigate, Outlet, useLocation } from 'react-router'

import { selectIsAuthenticated, useAuthSessionStore } from '../stores/auth.store'
import { getRedirectPath } from '../utils/redirect'

/** Solo para usuarios sin sesión (login, registro). Con sesión, redirige fuera. */
export function GuestRoute() {
  const isAuthenticated = useAuthSessionStore(selectIsAuthenticated)
  const location = useLocation()

  if (isAuthenticated) {
    // Mismo destino que el login, para que no compitan dos redirecciones al iniciar sesión.
    return <Navigate to={getRedirectPath(location.state)} replace />
  }

  return <Outlet />
}
