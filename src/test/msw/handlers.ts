import { http, HttpResponse } from 'msw/http'

import type { LoginRequest, LoginResponse } from '@/modules/auth'
import { env } from '@/shared/constants/env'

const apiUrl = (path: string) => `${env.VITE_API_URL}${path}`

export const TEST_USER = {
  id: 'user-1',
  name: 'Ana Pérez',
  email: 'ana@example.com',
} as const

export const TEST_TOKEN = 'test-token'

/** Login correcto: responde con token y usuario. */
export const loginSuccessHandler = http.post(apiUrl('/auth/login'), async ({ request }) => {
  const body = (await request.json()) as LoginRequest
  const response: LoginResponse = { token: TEST_TOKEN, user: { ...TEST_USER, email: body.email } }
  return HttpResponse.json(response)
})

/** Credenciales inválidas: 401 con mensaje del backend. Úsalo con `server.use(...)`. */
export const loginUnauthorizedHandler = http.post(apiUrl('/auth/login'), () =>
  HttpResponse.json({ message: 'Credenciales inválidas' }, { status: 401 }),
)

/** Handlers por defecto: el camino feliz. Los casos de error se sobrescriben por test. */
export const handlers = [loginSuccessHandler]
