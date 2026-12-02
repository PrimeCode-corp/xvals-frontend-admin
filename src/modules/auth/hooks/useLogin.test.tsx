import { act, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { getErrorMessage, parseApiError } from '@/shared/api-client'
import {
  loginTwoFactorHandler,
  loginWithoutEmailHandler,
  loginUnauthorizedHandler,
  TEST_CHALLENGE,
  TEST_REFRESH_TOKEN,
  TEST_TOKEN,
} from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import { renderHookWithProviders } from '@/test/render'

import { useAuthSessionStore } from '../stores/auth.store'
import { useLogin } from './useLogin'

const credentials = { username: 'ana', password: 'secreto' }

describe('useLogin', () => {
  it('con credenciales válidas guarda la sesión con su refresh token', async () => {
    const { result } = renderHookWithProviders(() => useLogin())

    act(() => result.current.mutate(credentials))

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    const state = useAuthSessionStore.getState()
    expect(state.token).toBe(TEST_TOKEN)
    expect(state.refreshToken).toBe(TEST_REFRESH_TOKEN)
    expect(state.user?.name).toBe(credentials.username)
  })

  it('acepta usuarios sin correo (email vacío)', async () => {
    server.use(loginWithoutEmailHandler)
    const { result } = renderHookWithProviders(() => useLogin())

    act(() => result.current.mutate(credentials))

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(useAuthSessionStore.getState().token).toBe(TEST_TOKEN)
    expect(useAuthSessionStore.getState().user?.email).toBe('')
  })

  it('si el backend pide 2FA devuelve el desafío y aún no hay sesión', async () => {
    server.use(loginTwoFactorHandler)
    const { result } = renderHookWithProviders(() => useLogin())

    act(() => result.current.mutate(credentials))

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toEqual(TEST_CHALLENGE)
    expect(useAuthSessionStore.getState().token).toBeNull()
  })

  it('con 401 falla, no guarda sesión y expone el mensaje y los intentos', async () => {
    server.use(loginUnauthorizedHandler)
    const { result } = renderHookWithProviders(() => useLogin())

    act(() => result.current.mutate(credentials))

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(useAuthSessionStore.getState().token).toBeNull()
    expect(getErrorMessage(result.current.error)).toBe('Usuario o contraseña incorrectos.')
    expect(parseApiError(result.current.error)?.intentos_restantes).toBe(4)
  })
})
