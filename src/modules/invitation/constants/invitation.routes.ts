import { env } from '@/shared/constants/env'

export const INVITATION_ROUTES = {
  /** Página pública del invitado. No requiere sesión. */
  PAGE: '/i/:token',
} as const

/**
 * Enlace público de la invitación de un participante: `https://www.xvals.net/i/<token>`.
 * Usa el `enlace_invitacion` que arma el backend (`INVITACION_BASE_URL` del servidor, el mismo
 * dominio que reciben por WhatsApp y correo). Solo si no llega se arma con `VITE_INVITACION_URL`.
 */
export function buildInvitationUrl(participant: {
  token: string
  enlace_invitacion?: string | null
}): string {
  const enlace = participant.enlace_invitacion?.trim()
  if (enlace) return enlace
  return `${env.VITE_INVITACION_URL.replace(/\/+$/, '')}/i/${participant.token}`
}
