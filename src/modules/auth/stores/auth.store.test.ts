import { describe, expect, it } from 'vitest'

import { selectIsAuthenticated, useAuthSessionStore } from './auth.store'

const user = { id: '1', name: 'Ana', email: 'ana@example.com' }

describe('useAuthSessionStore', () => {
  it('login guarda token y usuario', () => {
    useAuthSessionStore.getState().login('token-123', user)

    const state = useAuthSessionStore.getState()
    expect(state.token).toBe('token-123')
    expect(state.user).toEqual(user)
    expect(selectIsAuthenticated(state)).toBe(true)
  })

  it('login persiste la sesión en auth-storage', () => {
    useAuthSessionStore.getState().login('token-123', user)

    const persisted = JSON.parse(localStorage.getItem('auth-storage') ?? '{}')
    expect(persisted.state).toEqual({ token: 'token-123', user })
  })

  it('logout limpia la sesión', () => {
    useAuthSessionStore.getState().login('token-123', user)
    useAuthSessionStore.getState().logout()

    const state = useAuthSessionStore.getState()
    expect(state.token).toBeNull()
    expect(state.user).toBeNull()
    expect(selectIsAuthenticated(state)).toBe(false)
  })

  it('reset vuelve al estado inicial', () => {
    useAuthSessionStore.getState().login('token-123', user)
    useAuthSessionStore.getState().reset()

    expect(useAuthSessionStore.getState()).toMatchObject({ token: null, user: null })
  })
})
