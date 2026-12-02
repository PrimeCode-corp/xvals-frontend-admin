// Pages
export { LoginPage } from './pages/login'
export { ForgotPasswordPage } from './pages/forgot-password'
export { ResetPasswordPage } from './pages/reset-password'

// Components (rutas)
export { ProtectedRoute } from './components/ProtectedRoute'
export { GuestRoute } from './components/GuestRoute'

// Hooks
export { useLogin } from './hooks/useLogin'
export { useLogout } from './hooks/useLogout'

// Sesión (api-client y pestañas)
export { refreshSession, syncSessionAcrossTabs } from './utils/session'

// Store
export {
  useAuthSessionStore,
  selectToken,
  selectUser,
  selectIsAuthenticated,
  selectLogoutReason,
  selectLogin,
  selectLogout,
} from './stores/auth.store'
export type { IAuthSessionState, LogoutReason } from './stores/auth.store'

// Constants
export { authKeys } from './constants/auth.keys'
export { AUTH_ROUTES } from './constants/auth.routes'

// Schemas y tipos
export {
  userSchema,
  sessionSchema,
  twoFactorChallengeSchema,
  loginRequestSchema,
  loginResponseSchema,
  loginFormSchema,
} from './types/auth.schemas'
export type {
  User,
  Session,
  TwoFactorChallenge,
  LoginRequest,
  LoginResponse,
  LoginFormValues,
} from './types/auth.schemas'
