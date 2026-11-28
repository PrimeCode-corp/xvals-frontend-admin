import { describe, expect, it } from 'vitest'

import { loginResponseSchema } from '../types/auth.schemas'
import { MOCK_INVALID_CREDENTIALS_MESSAGE, MOCK_SESSION, mockLogin } from './auth.mock'

describe('mockLogin', () => {
  it('con test / test devuelve una sesión válida', async () => {
    const session = await mockLogin({ username: 'test', password: 'test' })

    expect(session).toEqual(MOCK_SESSION)
    expect(loginResponseSchema.safeParse(session).success).toBe(true)
  })

  it('con otras credenciales falla con un mensaje claro', async () => {
    await expect(mockLogin({ username: 'test', password: 'otra' })).rejects.toThrow(
      MOCK_INVALID_CREDENTIALS_MESSAGE,
    )
    await expect(mockLogin({ username: 'admin', password: 'test' })).rejects.toThrow(
      MOCK_INVALID_CREDENTIALS_MESSAGE,
    )
  })
})
