import type { ParticipantStatus } from '../types/participants.schemas'

interface IInvitationLinkState {
  estado: ParticipantStatus
  activa?: boolean | null
}

/** Enlace anulado sin estar cancelado: solo desde fuera del panel o en datos antiguos. */
export const isLinkRevoked = (p: IInvitationLinkState): boolean =>
  p.activa === false && p.estado !== 'cancelado'

/**
 * Cancelada o anulada: su enlace no abre y el backend no le envía nada. No se le ofrecen envíos ni
 * el enlace; sí "Reactivar invitación".
 */
export const isInvitationClosed = (p: IInvitationLinkState): boolean =>
  p.estado === 'cancelado' || isLinkRevoked(p)
