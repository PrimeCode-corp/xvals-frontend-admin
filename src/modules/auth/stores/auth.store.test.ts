import { describe, expect, it } from 'vitest'

import { createTestSession, TEST_REFRESH_TOKEN, TEST_TOKEN, TEST_USER } from '@/test/msw/handlers'

import { selectIsAuthenticated, selectLogoutReason, useAuthSessionStore } from './auth.store'

describe('useAuthSessionStore', () => {
  it('login guarda tokens, vencimientos y usuario', () => {
    const before = Date.now()
    useAuthSessionStore.getState().login(createTestSession())

    const state = useAuthSessionStore.getState()
    expect(state.token).toBe(TEST_TOKEN)
    expect(state.refreshToken).toBe(TEST_REFRESH_TOKEN)
    expect(state.user).toEqual(TEST_USER)
    expect(state.expiresAt).toBeGreaterThanOrEqual(before + 3600 * 1000)
    expect(state.refreshExpiresAt).toBeGreaterThanOrEqual(before + 604_800 * 1000)
    expect(selectIsAuthenticated(state)).toBe(true)
  })

  it('login persiste la sesión en auth-storage, sin el motivo de logout', () => {
    useAuthSessionStore.getState().login(createTestSession())

    const persisted = JSON.parse(localStorage.getItem('auth-storage') ?? '{}')
    expect(persisted.state).toMatchObject({
      token: TEST_TOKEN,
      refreshToken: TEST_REFRESH_TOKEN,
      user: TEST_USER,
    })
    expect(persisted.state).not.toHaveProperty('logoutReason')
  })

  it('logout limpia la sesión y recuerda el motivo', () => {
    useAuthSessionStore.getState().login(createTestSession())
    useAuthSessionStore.getState().logout('expired')

    const state = useAuthSessionStore.getState()
    expect(state.token).toBeNull()
    expect(state.refreshToken).toBeNull()
    expect(state.user).toBeNull()
    expect(selectIsAuthenticated(state)).toBe(false)
    expect(selectLogoutReason(state)).toBe('expired')
  })

  it('un login nuevo borra el motivo del logout anterior', () => {
    useAuthSessionStore.getState().logout('expired')
    useAuthSessionStore.getState().login(createTestSession())

    expect(selectLogoutReason(useAuthSessionStore.getState())).toBeNull()
  })

  it('reset vuelve al estado inicial', () => {
    useAuthSessionStore.getState().login(createTestSession())
    useAuthSessionStore.getState().reset()

    expect(useAuthSessionStore.getState()).toMatchObject({
      token: null,
      refreshToken: null,
      user: null,
      logoutReason: null,
    })
  })
})
