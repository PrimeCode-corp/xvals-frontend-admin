import { z } from 'zod'

// Respuestas de la API

export const userSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.email(),
})

export const loginResponseSchema = z.object({
  token: z.string().min(1),
  user: userSchema,
})

// Request y formulario

export const loginRequestSchema = z.object({
  username: z.string().trim().min(1, 'El usuario es obligatorio'),
  password: z.string().min(1, 'La contraseña es obligatoria'),
})

/** El formulario de login envía exactamente el request. Si diverge (p. ej. "recordarme"), extiéndelo aquí. */
export const loginFormSchema = loginRequestSchema

export type User = z.infer<typeof userSchema>
export type LoginRequest = z.infer<typeof loginRequestSchema>
export type LoginResponse = z.infer<typeof loginResponseSchema>
export type LoginFormValues = z.infer<typeof loginFormSchema>
