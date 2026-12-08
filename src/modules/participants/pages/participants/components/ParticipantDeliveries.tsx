import { Mail, MessageCircle } from 'lucide-react'

import { Button } from '@/shared/components/ui/button'
import { Spinner } from '@/shared/components/ui/spinner'
import { cn } from '@/shared/utils/cn'

import { DeliveryStatusBadge } from '../../../components/DeliveryStatusBadge'
import type { Participant } from '../../../types/participants.schemas'
import { BLOCKED_INVITATION_HINT } from '../../../utils/blocked-invitation'
import { participantsStyles as styles } from '../participants.styles'
import type { IParticipantActions } from './ParticipantRowActions'

type IParticipantDeliveriesProps = Pick<
  IParticipantActions,
  'onSendWhatsApp' | 'onSendEmail' | 'sendingWhatsAppId' | 'sendingEmailId' | 'canSend'
> & { participant: Participant }

/** Columna "Envíos": el ícono de cada canal envía la invitación y el badge muestra su estado. */
export function ParticipantDeliveries({
  participant: p,
  onSendWhatsApp,
  onSendEmail,
  sendingWhatsAppId,
  sendingEmailId,
  canSend,
}: IParticipantDeliveriesProps) {
  const sendingWhatsApp = sendingWhatsAppId === p.id
  const sendingEmail = sendingEmailId === p.id
  // Con datos faltantes no se envían invitaciones (sí "Pedir datos faltantes")
  const blocked = p.invitacion_bloqueada

  // Sin permiso o con la invitación cancelada, solo se ve el estado
  if (!canSend || p.estado === 'cancelado') {
    return (
      <div className={styles.channels}>
        <span className={styles.channelLine}>
          <MessageCircle className={styles.channelIcon} aria-label="WhatsApp" />
          <DeliveryStatusBadge
            status={p.ultimo_envio?.estado}
            size="sm"
            iconOnly
            detail={p.ultimo_envio?.error_detalle || p.ultimo_envio?.proveedor_id}
          />
        </span>
        <span className={styles.channelLine}>
          <Mail className={styles.channelIcon} aria-label="Correo" />
          <DeliveryStatusBadge
            status={p.ultimo_envio_correo?.estado}
            size="sm"
            iconOnly
            detail={p.ultimo_envio_correo?.error_detalle}
          />
        </span>
      </div>
    )
  }

  return (
    <div className={styles.channels}>
      <span className={styles.channelLine}>
        <Button
          variant="ghost"
          size="icon-xs"
          className={cn(styles.iconButton, styles.whatsappButton)}
          title={
            blocked
              ? BLOCKED_INVITATION_HINT
              : p.telefono
                ? 'Enviar invitación por WhatsApp'
                : 'Sin teléfono registrado'
          }
          aria-label={`Enviar invitación por WhatsApp a ${p.nombre_visible}`}
          disabled={blocked || !p.telefono || sendingWhatsApp}
          onClick={() => onSendWhatsApp(p)}
        >
          {sendingWhatsApp ? <Spinner /> : <MessageCircle />}
        </Button>
        <DeliveryStatusBadge
          status={p.ultimo_envio?.estado}
          size="sm"
          iconOnly
          detail={p.ultimo_envio?.error_detalle || p.ultimo_envio?.proveedor_id}
        />
      </span>
      <span className={styles.channelLine}>
        <Button
          variant="ghost"
          size="icon-xs"
          className={cn(styles.iconButton, styles.primaryButton)}
          title={
            blocked
              ? BLOCKED_INVITATION_HINT
              : p.correo
                ? `Enviar invitación a ${p.correo}`
                : 'Sin correo registrado'
          }
          aria-label={`Enviar invitación por correo a ${p.nombre_visible}`}
          disabled={blocked || !p.correo || sendingEmail}
          onClick={() => onSendEmail(p)}
        >
          {sendingEmail ? <Spinner /> : <Mail />}
        </Button>
        <DeliveryStatusBadge
          status={p.ultimo_envio_correo?.estado}
          size="sm"
          iconOnly
          detail={p.ultimo_envio_correo?.error_detalle}
        />
      </span>
    </div>
  )
}
