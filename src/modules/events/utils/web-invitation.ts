import type { QuinceEvent, WebInvitationStatus } from '../types/events.schemas'

type LinkState = Pick<QuinceEvent, 'invitacion_web' | 'enlace_disponible'>
type LinkFormat = Pick<QuinceEvent, 'formato_enlace'>

/** Por qué no se puede invitar en este quinceaños, o `null` si se puede. */
export function linksUnavailableReason(event: LinkState): string | null {
  if (event.enlace_disponible) return null
  return event.invitacion_web === 'retirada'
    ? 'La invitación web de este quinceaños fue retirada'
    : 'La invitación web de este quinceaños todavía no está publicada'
}

/**
 * Por qué no se puede copiar ni abrir el enlace de un invitado, o `null` si se puede. Sin publicar, lo
 * conserva quien puede publicarla, para probar antes la tarjeta; retirada, no abre para nadie.
 */
export function guestLinkBlockedReason(
  event: LinkState & Pick<QuinceEvent, 'permisos'>,
): string | null {
  const canTest = event.permisos.gestionar_invitacion_web && event.invitacion_web !== 'retirada'
  return canTest ? null : linksUnavailableReason(event)
}

/** Sus enlaces tienen un sitio propio desde antes: abren aunque no tenga tarjeta. */
export const hasOwnSite = ({ formato_enlace }: LinkFormat): boolean => formato_enlace === 'token'

/** Qué pasa mientras está en cada estado. */
export function describeWebInvitation(status: WebInvitationStatus, event: LinkFormat): string {
  if (status === 'publicada') return 'Los enlaces de sus invitados abren y se les puede invitar.'
  if (status === 'retirada') {
    return 'La invitación está cerrada para todos sus invitados y no se les puede invitar, pedir datos ni avisar de cambios.'
  }
  return hasOwnSite(event)
    ? 'Sus enlaces abren en el sitio que este quinceaños ya tenía: se puede invitar.'
    : 'Todavía no hay una página que abra los enlaces: no se puede invitar, pedir datos ni avisar de cambios.'
}

interface IStatusConfirmation {
  title: string
  description: string
}

/** La consecuencia de cambiar a ese estado, antes de confirmarlo. */
export function confirmWebInvitation(
  status: WebInvitationStatus,
  event: LinkFormat,
): IStatusConfirmation {
  if (status === 'publicada') {
    return {
      title: '¿Marcar la invitación web como publicada?',
      description:
        'Se podrá invitar, pedir datos y avisar de cambios a sus invitados. Hazlo solo si la tarjeta ya está en línea: si no, recibirán un enlace que no abre.',
    }
  }
  if (status === 'retirada') {
    return {
      title: '¿Retirar la invitación web?',
      description:
        'Se cierra la invitación a todos los invitados de este quinceaños: quien ya tiene su enlace no podrá abrirla ni responder. Tampoco se podrá invitar, pedir datos ni avisar de cambios. Si la publicas otra vez, vuelve a funcionar.',
    }
  }
  return {
    title: '¿Marcar la invitación web sin tarjeta?',
    description: hasOwnSite(event)
      ? 'Sus enlaces seguirán abriendo en el sitio que este quinceaños ya tenía, y se podrá invitar.'
      : 'No se podrá invitar, pedir datos ni avisar de cambios hasta que la marques como publicada.',
  }
}
