import { Mail, MessageCircle } from 'lucide-react'

import type { ParticipantFieldsConfig } from '@/modules/settings'
import { Button } from '@/shared/components/ui/button'
import { Spinner } from '@/shared/components/ui/spinner'
import { cn } from '@/shared/utils/cn'

import { DeliveryStatusBadge } from '../../../components/DeliveryStatusBadge'
import type { Participant } from '../../../types/participants.schemas'
import { participantsStyles as styles } from '../participants.styles'
import type { IParticipantActions } from './ParticipantRowActions'

type IParticipantDeliveriesProps = Pick<
  IParticipantActions,
  'onSendWhatsApp' | 'onSendEmail' | 'sendingWhatsAppId' | 'sendingEmailId'
> & {
  participant: Participant
  /** Ajustes: si el celular o el correo están inactivos, su canal queda deshabilitado. */
  fields: ParticipantFieldsConfig
}

/** Columna "Envíos": el ícono de cada canal envía la invitación y el badge muestra su estado. */
export function ParticipantDeliveries({
  participant: p,
  fields,
  onSendWhatsApp,
  onSendEmail,
  sendingWhatsAppId,
  sendingEmailId,
}: IParticipantDeliveriesProps) {
  const sendingWhatsApp = sendingWhatsAppId === p.id
  const sendingEmail = sendingEmailId === p.id
  const whatsappTitle = !fields.telefono.active
    ? 'El celular está desactivado en Ajustes'
    : p.telefono
      ? 'Enviar invitación por WhatsApp'
      : 'Sin teléfono registrado'
  const emailTitle = !fields.correo.active
    ? 'El correo está desactivado en Ajustes'
    : p.correo
      ? `Enviar invitación a ${p.correo}`
      : 'Sin correo registrado'

  return (
    <div className={styles.channels}>
      <span className={styles.channelLine}>
        <Button
          variant="ghost"
          size="icon-xs"
          className={cn(styles.iconButton, styles.whatsappButton)}
          title={whatsappTitle}
          aria-label={`Enviar invitación por WhatsApp a ${p.nombre_completo}`}
          disabled={!fields.telefono.active || !p.telefono || sendingWhatsApp}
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
          title={emailTitle}
          aria-label={`Enviar invitación por correo a ${p.nombre_completo}`}
          disabled={!fields.correo.active || !p.correo || sendingEmail}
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
