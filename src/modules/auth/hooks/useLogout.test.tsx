import { act, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw/http'
import { describe, expect, it } from 'vitest'

import { env } from '@/shared/constants/env'
import { createTestSession } from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import { renderHookWithProviders } from '@/test/render'

import { useAuthSessionStore } from '../stores/auth.store'
import { useLogout } from './useLogout'

describe('useLogout', () => {
  it('cierra la sesión', async () => {
    useAuthSessionStore.getState().login(createTestSession())
    const { result } = renderHookWithProviders(() => useLogout())

    act(() => result.current.mutate())

    await waitFor(() => expect(useAuthSessionStore.getState().token).toBeNull())
    expect(useAuthSessionStore.getState().logoutReason).toBeNull()
  })

  it('si el backend falla, cierra igual la sesión local', async () => {
    server.use(http.post(`${env.VITE_API_URL}/auth/logout`, () => HttpResponse.error()))
    useAuthSessionStore.getState().login(createTestSession())
    const { result } = renderHookWithProviders(() => useLogout())

    act(() => result.current.mutate())

    await waitFor(() => expect(useAuthSessionStore.getState().token).toBeNull())
  })
})
