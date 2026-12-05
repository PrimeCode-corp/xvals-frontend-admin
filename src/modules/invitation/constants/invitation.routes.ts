import { env } from '@/shared/constants/env'

export const INVITATION_ROUTES = {
  /** Página pública del invitado. No requiere sesión. */
  PAGE: '/i/:token',
} as const

/**
 * Enlace público de la invitación de un participante: `https://www.xvals.net/i/<token>`.
 * Usa el dominio de la invitación, no el del panel (es el mismo enlace que reciben por WhatsApp y correo).
 */
export function buildInvitationUrl(token: string): string {
  return `${env.VITE_INVITACION_URL.replace(/\/+$/, '')}/i/${token}`
}
