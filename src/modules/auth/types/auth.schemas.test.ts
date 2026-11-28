import { describe, expect, it } from 'vitest'
import { z } from 'zod'

import { loginFormSchema } from './auth.schemas'

const fieldErrors = (input: unknown) => {
  const result = loginFormSchema.safeParse(input)
  return result.success ? {} : z.flattenError(result.error).fieldErrors
}

describe('loginFormSchema', () => {
  it('acepta un usuario y una contraseña', () => {
    const result = loginFormSchema.safeParse({ username: 'test', password: 'test' })
    expect(result.success).toBe(true)
  })

  it('rechaza campos vacíos con mensajes claros', () => {
    expect(fieldErrors({ username: '', password: '' })).toEqual({
      username: ['El usuario es obligatorio'],
      password: ['La contraseña es obligatoria'],
    })
  })

  it('un usuario con solo espacios cuenta como vacío', () => {
    expect(fieldErrors({ username: '   ', password: 'test' })).toEqual({
      username: ['El usuario es obligatorio'],
    })
  })

  it('rechaza si faltan campos', () => {
    const errors = fieldErrors({})
    expect(errors.username).toBeDefined()
    expect(errors.password).toBeDefined()
  })
})
