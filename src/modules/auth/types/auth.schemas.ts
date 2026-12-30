import { z } from 'zod'

import { apiRoleSchema } from '@/shared/permissions'

// Respuestas de la API

export const userSchema = z.object({
  id: z.string(),
  name: z.string(),
  /** El backend devuelve `""` para usuarios sin correo (entran sin 2FA). */
  email: z.union([z.email(), z.literal('')]),
  /**
   * Rol del usuario. Falta en sesiones guardadas antes de que existieran los roles: queda pendiente
   * hasta que cargue la cuenta (nunca se asume superadmin).
   */
  rol: apiRoleSchema.optional(),
})

/** Sesión que devuelven `/auth/login`, `/auth/refresh` y `/auth/2fa/verificar`. */
export const sessionSchema = z.object({
  requiere_2fa: z.literal(false).optional(),
  token: z.string().min(1),
  refresh_token: z.string().min(1),
  /** Vida del token de acceso, en segundos. */
  expira_en: z.number().int().positive(),
  /** Vida del refresh token, en segundos. */
  refresh_expira_en: z.number().int().positive().optional(),
  user: userSchema,
})

/** El login pide un segundo paso: código enviado por correo. */
export const twoFactorChallengeSchema = z.object({
  requiere_2fa: z.literal(true),
  desafio: z.string().min(1),
  canal: z.literal('correo'),
  /** Destino enmascarado (`ma***@correo.com`). */
  destino: z.string(),
  /** Segundos hasta que vence el código. */
  expira_en: z.number().int().nonnegative(),
  /** Segundos hasta que se puede pedir otro código. */
  reenviar_en: z.number().int().nonnegative(),
})

/** `/auth/login` responde con la sesión o con un desafío 2FA. */
export const loginResponseSchema = z.union([twoFactorChallengeSchema, sessionSchema])

export const resendCodeResponseSchema = z.object({
  expira_en: z.number().int().nonnegative(),
  reenviar_en: z.number().int().nonnegative(),
})

export const messageResponseSchema = z.object({ mensaje: z.string() })

/**
 * Enlace válido. `tipo` distingue la invitación de un usuario nuevo de la recuperación; `tipo` y
 * `username` pueden faltar (backend anterior a la invitación): se trata como recuperación.
 */
export const validateResetTokenResponseSchema = z.object({
  valido: z.literal(true),
  tipo: z.enum(['invitacion', 'recuperacion']).optional(),
  username: z.string().optional(),
})

// Requests y formularios

export const loginRequestSchema = z.object({
  username: z.string().trim().min(1, 'El usuario es obligatorio'),
  password: z.string().min(1, 'La contraseña es obligatoria'),
})

/** El formulario de login envía exactamente el request. Si diverge (p. ej. "recordarme"), extiéndelo aquí. */
export const loginFormSchema = loginRequestSchema

export const twoFactorFormSchema = z.object({
  code: z.string().regex(/^\d{6}$/, 'Ingresa los 6 dígitos del código'),
})

export const forgotPasswordFormSchema = z.object({
  identificador: z.string().trim().min(1, 'Ingresa tu usuario o tu correo'),
})

export const resetPasswordFormSchema = z
  .object({
    password: z.string().min(1, 'Ingresa la contraseña nueva'),
    confirmation: z.string().min(1, 'Repite la contraseña nueva'),
  })
  .refine((values) => values.password === values.confirmation, {
    path: ['confirmation'],
    error: 'Las contraseñas no coinciden',
  })

export type User = z.infer<typeof userSchema>
export type ResetLinkInfo = z.infer<typeof validateResetTokenResponseSchema>
export type Session = z.infer<typeof sessionSchema>
export type TwoFactorChallenge = z.infer<typeof twoFactorChallengeSchema>
export type LoginRequest = z.infer<typeof loginRequestSchema>
export type LoginResponse = z.infer<typeof loginResponseSchema>
export type ResendCodeResponse = z.infer<typeof resendCodeResponseSchema>
export type LoginFormValues = z.infer<typeof loginFormSchema>
export type TwoFactorFormValues = z.infer<typeof twoFactorFormSchema>
export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordFormSchema>
export type ResetPasswordFormValues = z.infer<typeof resetPasswordFormSchema>
