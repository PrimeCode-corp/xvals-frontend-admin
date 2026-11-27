import { describe, expect, it } from 'vitest'
import { z } from 'zod'

import { loginFormSchema } from './auth.schemas'

const fieldErrors = (input: unknown) => {
  const result = loginFormSchema.safeParse(input)
  return result.success ? {} : z.flattenError(result.error).fieldErrors
}

describe('loginFormSchema', () => {
  it('acepta un email y una contraseña válidos', () => {
    const result = loginFormSchema.safeParse({ email: 'ana@example.com', password: 'secreto' })
    expect(result.success).toBe(true)
  })

  it('rechaza campos vacíos con mensajes claros', () => {
    expect(fieldErrors({ email: '', password: '' })).toEqual({
      email: ['El email es obligatorio'],
      password: ['La contraseña es obligatoria'],
    })
  })

  it('rechaza un email con formato inválido', () => {
    expect(fieldErrors({ email: 'no-es-un-email', password: 'secreto' })).toEqual({
      email: ['Ingresa un email válido'],
    })
  })

  it('rechaza si faltan campos', () => {
    const errors = fieldErrors({})
    expect(errors.email).toBeDefined()
    expect(errors.password).toBeDefined()
  })
})
