import type { LoginRequest, LoginResponse } from '../types/auth.schemas'

/** Credenciales del login emulado (`VITE_AUTH_MOCK=true`). */
export const MOCK_CREDENTIALS = { username: 'test', password: 'test' } as const

export const MOCK_SESSION: LoginResponse = {
  token: 'mock-token',
  user: { id: 'test', name: 'Usuario de prueba', email: 'test@xvals.local' },
}

export const MOCK_INVALID_CREDENTIALS_MESSAGE = 'Usuario o contraseña incorrectos'

/**
 * Login emulado en el navegador, sin backend. Responde como lo haría `POST /auth/login`:
 * la sesión de prueba o un error con el mensaje que se muestra en el toast.
 */
export async function mockLogin({ username, password }: LoginRequest): Promise<LoginResponse> {
  if (username === MOCK_CREDENTIALS.username && password === MOCK_CREDENTIALS.password) {
    return MOCK_SESSION
  }
  throw new Error(MOCK_INVALID_CREDENTIALS_MESSAGE)
}
