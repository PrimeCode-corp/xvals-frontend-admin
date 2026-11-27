import { act, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { getErrorMessage } from '@/shared/api-client'
import { loginUnauthorizedHandler, TEST_TOKEN } from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import { renderHookWithProviders } from '@/test/render'

import { useAuthSessionStore } from '../stores/auth.store'
import { useLogin } from './useLogin'

const credentials = { email: 'ana@example.com', password: 'secreto' }

describe('useLogin', () => {
  it('con credenciales válidas guarda la sesión', async () => {
    const { result } = renderHookWithProviders(() => useLogin())

    act(() => result.current.mutate(credentials))

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(useAuthSessionStore.getState().token).toBe(TEST_TOKEN)
    expect(useAuthSessionStore.getState().user?.email).toBe(credentials.email)
  })

  it('con 401 falla, no guarda sesión y expone el mensaje del backend', async () => {
    server.use(loginUnauthorizedHandler)
    const { result } = renderHookWithProviders(() => useLogin())

    act(() => result.current.mutate(credentials))

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(useAuthSessionStore.getState().token).toBeNull()
    expect(getErrorMessage(result.current.error)).toBe('Credenciales inválidas')
  })
})
