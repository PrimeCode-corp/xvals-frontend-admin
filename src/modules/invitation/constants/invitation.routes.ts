export const INVITATION_ROUTES = {
  /** Página pública del invitado. No requiere sesión. */
  PAGE: '/i/:token',
} as const

/** Enlace público de la invitación de un participante. */
export function buildInvitationUrl(token: string): string {
  return `${window.location.origin}/i/${token}`
}
