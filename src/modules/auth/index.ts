// Pages
export { LoginPage } from './pages/login'

// Components (rutas)
export { ProtectedRoute } from './components/ProtectedRoute'
export { GuestRoute } from './components/GuestRoute'

// Hooks
export { useLogin } from './hooks/useLogin'

// Store
export {
  useAuthSessionStore,
  selectToken,
  selectUser,
  selectIsAuthenticated,
  selectLogin,
  selectLogout,
} from './stores/auth.store'
export type { IAuthSessionState } from './stores/auth.store'

// Constants
export { authKeys } from './constants/auth.keys'
export { AUTH_ROUTES } from './constants/auth.routes'

// Schemas y tipos
export {
  userSchema,
  loginRequestSchema,
  loginResponseSchema,
  loginFormSchema,
} from './types/auth.schemas'
export type { User, LoginRequest, LoginResponse, LoginFormValues } from './types/auth.schemas'
