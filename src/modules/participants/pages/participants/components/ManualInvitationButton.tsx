import { MessageCircle } from 'lucide-react'

import { Button } from '@/shared/components/ui/button'
import { cn } from '@/shared/utils/cn'

import type { Participant } from '../../../types/participants.schemas'
import { BLOCKED_INVITATION_HINT } from '../../../utils/blocked-invitation'
import { participantsStyles as styles } from '../participants.styles'

interface IManualInvitationButtonProps {
  participant: Participant
  onClick: (participant: Participant) => void
  /** Por qué no se puede invitar en este evento, o `null`. */
  unavailableReason: string | null
  /** Con texto, para el dedo (móvil). Por defecto, solo el ícono. */
  labeled?: boolean
}

/** Abre la invitación a mano por WhatsApp. */
export function ManualInvitationButton({
  participant: p,
  onClick,
  unavailableReason,
  labeled = false,
}: IManualInvitationButtonProps) {
  const blocked = p.invitacion_bloqueada
  return (
    <Button
      variant={labeled ? 'outline' : 'ghost'}
      size={labeled ? 'sm' : 'icon-xs'}
      className={cn(!labeled && styles.iconButton, !labeled && styles.whatsappButton)}
      title={
        unavailableReason ??
        (blocked
          ? BLOCKED_INVITATION_HINT
          : p.telefono
            ? 'Invitar a mano desde tu WhatsApp'
            : p.anonimizado
              ? 'Se retiraron sus datos de contacto'
              : 'Sin teléfono registrado')
      }
      aria-label={`Invitar por WhatsApp a ${p.nombre_visible}`}
      disabled={unavailableReason !== null || blocked || !p.telefono}
      onClick={() => onClick(p)}
    >
      <MessageCircle /> {labeled && 'Invitar'}
    </Button>
  )
}
