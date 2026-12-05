import { create } from 'zustand'
import { devtools, persist } from 'zustand/middleware'

import type { Session, User } from '../types/auth.schemas'

/** Por qué se cerró la sesión sin que el usuario lo pidiera. */
export type LogoutReason = 'expired'

export interface IAuthSessionState {
  token: string | null
  refreshToken: string | null
  /** Momento (ms epoch) en que vence el token de acceso. */
  expiresAt: number | null
  /** Momento (ms epoch) en que vence el refresh token, si el backend lo informa. */
  refreshExpiresAt: number | null
  user: User | null
  /** Motivo del último cierre de sesión automático. No se persiste. */
  logoutReason: LogoutReason | null
  /** Guarda la sesión que devuelve el login, el 2FA o el refresh. */
  login: (session: Session) => void
  logout: (reason?: LogoutReason) => void
  reset: () => void
}

const INITIAL_STATE = {
  token: null,
  refreshToken: null,
  expiresAt: null,
  refreshExpiresAt: null,
  user: null,
  logoutReason: null,
} satisfies Pick<
  IAuthSessionState,
  'token' | 'refreshToken' | 'expiresAt' | 'refreshExpiresAt' | 'user' | 'logoutReason'
>

/** Clave de `localStorage`. Otras pestañas la escuchan con el evento `storage`. */
export const AUTH_STORAGE_KEY = 'auth-storage'

export const useAuthSessionStore = create<IAuthSessionState>()(
  devtools(
    persist(
      (set) => ({
        ...INITIAL_STATE,
        login: (session) => {
          const now = Date.now()
          set(
            {
              token: session.token,
              refreshToken: session.refresh_token,
              expiresAt: now + session.expira_en * 1000,
              refreshExpiresAt: session.refresh_expira_en
                ? now + session.refresh_expira_en * 1000
                : null,
              user: session.user,
              logoutReason: null,
            },
            false,
            'auth/login',
          )
        },
        logout: (reason) =>
          set({ ...INITIAL_STATE, logoutReason: reason ?? null }, false, 'auth/logout'),
        reset: () => set({ ...INITIAL_STATE }, false, 'auth/reset'),
      }),
      {
        name: AUTH_STORAGE_KEY,
        partialize: ({ token, refreshToken, expiresAt, refreshExpiresAt, user }) => ({
          token,
          refreshToken,
          expiresAt,
          refreshExpiresAt,
          user,
        }),
      },
    ),
    { name: 'AuthSessionStore' },
  ),
)

// Selectores: suscríbete solo a lo que necesitas.
export const selectToken = (state: IAuthSessionState) => state.token
export const selectUser = (state: IAuthSessionState) => state.user
export const selectIsAuthenticated = (state: IAuthSessionState) => state.token !== null
export const selectLogoutReason = (state: IAuthSessionState) => state.logoutReason
export const selectLogin = (state: IAuthSessionState) => state.login
export const selectLogout = (state: IAuthSessionState) => state.logout
