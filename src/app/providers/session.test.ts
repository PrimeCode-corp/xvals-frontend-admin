import { http, HttpResponse } from 'msw/http'
import { beforeAll, describe, expect, it } from 'vitest'

import { useAuthSessionStore } from '@/modules/auth'
import { apiClient } from '@/shared/api-client'
import { env } from '@/shared/constants/env'
import {
  createTestSession,
  refreshExpiredHandler,
  TEST_REFRESH_TOKEN,
  TEST_TOKEN,
} from '@/test/msw/handlers'
import { server } from '@/test/msw/server'

import { connectSession } from './session'

const apiUrl = (path: string) => `${env.VITE_API_URL}${path}`
const RENEWED_TOKEN = `${TEST_TOKEN}-renovado`
const RENEWED_REFRESH = `${TEST_REFRESH_TOKEN}-renovado`

/** Endpoint privado que solo acepta el token renovado (el original "venció"). */
const privateHandler = http.get(apiUrl('/privado/'), ({ request }) =>
  request.headers.get('Authorization') === `Bearer ${RENEWED_TOKEN}`
    ? HttpResponse.json({ ok: true })
    : HttpResponse.json({ detail: 'Token vencido.' }, { status: 401 }),
)

/** Refresh con rotación real: el refresh token sirve una sola vez. */
function rotatingRefreshHandler() {
  let valid = TEST_REFRESH_TOKEN
  return http.post(apiUrl('/auth/refresh'), async ({ request }) => {
    const { refresh_token } = (await request.json()) as { refresh_token: string }
    if (refresh_token !== valid) {
      return HttpResponse.json({ error: 'Refresh revocado.' }, { status: 401 })
    }
    valid = RENEWED_REFRESH
    return HttpResponse.json(
      createTestSession({ token: RENEWED_TOKEN, refresh_token: RENEWED_REFRESH }),
    )
  })
}

beforeAll(() => connectSession())

describe('renovación de la sesión en apiClient', () => {
  it('ante un 401 renueva la sesión y reintenta la petición', async () => {
    server.use(privateHandler, rotatingRefreshHandler())
    useAuthSessionStore.getState().login(createTestSession())

    const { data } = await apiClient.get('/privado/')

    expect(data).toEqual({ ok: true })
    const state = useAuthSessionStore.getState()
    expect(state.token).toBe(RENEWED_TOKEN)
    expect(state.refreshToken).toBe(RENEWED_REFRESH)
  })

  it('varias peticiones con 401 a la vez comparten una sola renovación', async () => {
    // Si cada petición renovara por su cuenta, la segunda usaría un refresh ya rotado y
    // cerraría la sesión.
    server.use(privateHandler, rotatingRefreshHandler())
    useAuthSessionStore.getState().login(createTestSession())

    const results = await Promise.all([
      apiClient.get('/privado/'),
      apiClient.get('/privado/'),
      apiClient.get('/privado/'),
    ])

    expect(results.map((r) => r.data)).toEqual([{ ok: true }, { ok: true }, { ok: true }])
    expect(useAuthSessionStore.getState().token).toBe(RENEWED_TOKEN)
  })

  it('si el refresh falla cierra la sesión con motivo "expired"', async () => {
    server.use(privateHandler, refreshExpiredHandler)
    useAuthSessionStore.getState().login(createTestSession())

    await expect(apiClient.get('/privado/')).rejects.toMatchObject({ response: { status: 401 } })

    const state = useAuthSessionStore.getState()
    expect(state.token).toBeNull()
    expect(state.logoutReason).toBe('expired')
  })

  it('si el refresh responde 429 la petición falla pero la sesión sigue', async () => {
    server.use(
      privateHandler,
      http.post(apiUrl('/auth/refresh'), () =>
        HttpResponse.json(
          { error: 'Demasiadas solicitudes.', motivo: 'demasiadas_solicitudes', reintentar_en: 30 },
          { status: 429 },
        ),
      ),
    )
    useAuthSessionStore.getState().login(createTestSession())

    await expect(apiClient.get('/privado/')).rejects.toMatchObject({ response: { status: 401 } })
    expect(useAuthSessionStore.getState().token).toBe(TEST_TOKEN)
  })

  it('un 401 de /auth/* no intenta renovar ni cierra la sesión', async () => {
    server.use(
      http.post(apiUrl('/auth/login'), () =>
        HttpResponse.json({ error: 'Usuario o contraseña incorrectos.' }, { status: 401 }),
      ),
    )
    useAuthSessionStore.getState().login(createTestSession())

    await expect(apiClient.post('/auth/login', {})).rejects.toBeTruthy()
    expect(useAuthSessionStore.getState().token).toBe(TEST_TOKEN)
    expect(useAuthSessionStore.getState().logoutReason).toBeNull()
  })

  it('si otra pestaña ya renovó, reusa su token sin gastar el refresh', async () => {
    server.use(privateHandler, refreshExpiredHandler)
    useAuthSessionStore.getState().login(createTestSession())
    // Otra pestaña renovó y lo dejó en localStorage; esta aún tiene el token viejo en memoria.
    const otherTab = JSON.parse(localStorage.getItem('auth-storage') ?? '{}')
    otherTab.state.token = RENEWED_TOKEN
    otherTab.state.refreshToken = RENEWED_REFRESH
    localStorage.setItem('auth-storage', JSON.stringify(otherTab))

    const { data } = await apiClient.get('/privado/')

    expect(data).toEqual({ ok: true })
    expect(useAuthSessionStore.getState().token).toBe(RENEWED_TOKEN)
  })
})

describe('sincronización entre pestañas', () => {
  function storageEvent(newValue: string | null) {
    window.dispatchEvent(new StorageEvent('storage', { key: 'auth-storage', newValue }))
  }

  it('un logout en otra pestaña cierra la sesión en esta', () => {
    useAuthSessionStore.getState().login(createTestSession())
    const loggedOut = JSON.parse(localStorage.getItem('auth-storage') ?? '{}')
    loggedOut.state = { ...loggedOut.state, token: null, refreshToken: null, user: null }
    localStorage.setItem('auth-storage', JSON.stringify(loggedOut))

    storageEvent(JSON.stringify(loggedOut))

    expect(useAuthSessionStore.getState().token).toBeNull()
  })

  it('borrar el storage desde otra pestaña también cierra la sesión', () => {
    useAuthSessionStore.getState().login(createTestSession())
    localStorage.removeItem('auth-storage')

    storageEvent(null)

    expect(useAuthSessionStore.getState().token).toBeNull()
  })

  it('una renovación en otra pestaña actualiza el token en esta', () => {
    useAuthSessionStore.getState().login(createTestSession())
    const renewed = JSON.parse(localStorage.getItem('auth-storage') ?? '{}')
    renewed.state.token = RENEWED_TOKEN
    localStorage.setItem('auth-storage', JSON.stringify(renewed))

    storageEvent(JSON.stringify(renewed))

    expect(useAuthSessionStore.getState().token).toBe(RENEWED_TOKEN)
  })
})
