import { MessageCircle } from 'lucide-react'

import { Button } from '@/shared/components/ui/button'
import { cn } from '@/shared/utils/cn'

import type { Participant } from '../../../types/participants.schemas'
import { BLOCKED_INVITATION_HINT } from '../../../utils/blocked-invitation'
import { participantsStyles as styles } from '../participants.styles'

interface IManualInvitationButtonProps {
  participant: Participant
  onClick: (participant: Participant) => void
  /** Con texto, para el dedo (móvil). Por defecto, solo el ícono. */
  labeled?: boolean
}

/** Abre la invitación a mano por WhatsApp. */
export function ManualInvitationButton({
  participant: p,
  onClick,
  labeled = false,
}: IManualInvitationButtonProps) {
  const blocked = p.invitacion_bloqueada
  return (
    <Button
      variant={labeled ? 'outline' : 'ghost'}
      size={labeled ? 'sm' : 'icon-xs'}
      className={cn(!labeled && styles.iconButton, !labeled && styles.whatsappButton)}
      title={
        blocked
          ? BLOCKED_INVITATION_HINT
          : p.telefono
            ? 'Invitar a mano desde tu WhatsApp'
            : 'Sin teléfono registrado'
      }
      aria-label={`Invitar por WhatsApp a ${p.nombre_visible}`}
      disabled={blocked || !p.telefono}
      onClick={() => onClick(p)}
    >
      <MessageCircle /> {labeled && 'Invitar'}
    </Button>
  )
}
