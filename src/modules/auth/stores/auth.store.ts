import { create } from 'zustand'
import { devtools, persist } from 'zustand/middleware'

import type { User } from '../types/auth.schemas'

export interface IAuthSessionState {
  token: string | null
  user: User | null
  login: (token: string, user: User) => void
  logout: () => void
  reset: () => void
}

const INITIAL_STATE = {
  token: null,
  user: null,
} satisfies Pick<IAuthSessionState, 'token' | 'user'>

export const useAuthSessionStore = create<IAuthSessionState>()(
  devtools(
    persist(
      (set) => ({
        ...INITIAL_STATE,
        login: (token, user) => set({ token, user }, false, 'auth/login'),
        logout: () => set({ ...INITIAL_STATE }, false, 'auth/logout'),
        reset: () => set({ ...INITIAL_STATE }, false, 'auth/reset'),
      }),
      {
        name: 'auth-storage',
        partialize: ({ token, user }) => ({ token, user }),
      },
    ),
    { name: 'AuthSessionStore' },
  ),
)

// Selectores: suscríbete solo a lo que necesitas.
export const selectToken = (state: IAuthSessionState) => state.token
export const selectUser = (state: IAuthSessionState) => state.user
export const selectIsAuthenticated = (state: IAuthSessionState) => state.token !== null
export const selectLogin = (state: IAuthSessionState) => state.login
export const selectLogout = (state: IAuthSessionState) => state.logout
