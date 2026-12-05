import { API_ERROR_REASONS } from '@/shared/api-client'

/** Motivos de error de `/auth/*` que la interfaz trata de forma especial. */
export const AUTH_ERROR_REASONS = {
  ...API_ERROR_REASONS,
  WRONG_CODE: 'codigo_incorrecto',
  CHALLENGE_EXPIRED: 'desafio_vencido',
  SEND_FAILED: 'envio_fallido',
  LINK_EXPIRED: 'enlace_vencido',
} as const
