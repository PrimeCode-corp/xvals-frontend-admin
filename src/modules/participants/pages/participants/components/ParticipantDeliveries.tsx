import { Hand, Mail, MessageCircle } from 'lucide-react'

import { ToneBadge } from '@/shared/components/tone-badge'
import { Button } from '@/shared/components/ui/button'
import { Spinner } from '@/shared/components/ui/spinner'
import { cn } from '@/shared/utils/cn'

import { DeliveryStatusBadge } from '../../../components/DeliveryStatusBadge'
import type { Participant } from '../../../types/participants.schemas'
import { BLOCKED_INVITATION_HINT } from '../../../utils/blocked-invitation'
import { emailErrorMessage, UNCERTAIN_EMAIL_MESSAGE } from '../../../utils/email-errors'
import { isInvitationClosed } from '../../../utils/invitation-link'
import { describeManualInvitation } from '../../../utils/manual-invitation'
import { participantsStyles as styles } from '../participants.styles'
import { ManualInvitationButton } from './ManualInvitationButton'
import type { IParticipantActions } from './ParticipantRowActions'

type IParticipantDeliveriesProps = Pick<
  IParticipantActions,
  | 'onSendEmail'
  | 'sendingEmailId'
  | 'canSend'
  | 'onInviteManually'
  | 'canInviteManually'
  | 'unavailableReason'
> & { participant: Participant }

/**
 * Columna "Envíos". Correo: el ícono envía la invitación y el badge muestra su estado. WhatsApp: el
 * ícono abre la invitación a mano; al lado, si alguien la marcó como enviada a mano y el último
 * mensaje que salió por el número oficial (de antes, o de Chat).
 */
export function ParticipantDeliveries({
  participant: p,
  onSendEmail,
  sendingEmailId,
  canSend,
  onInviteManually,
  canInviteManually,
  unavailableReason,
}: IParticipantDeliveriesProps) {
  const sendingEmail = sendingEmailId === p.id
  // Con datos faltantes no se envían invitaciones (sí "Pedir datos faltantes")
  const blocked = p.invitacion_bloqueada
  // Sin permiso o con la invitación cancelada o anulada, solo se ve el estado
  const closed = isInvitationClosed(p)
  const readOnly = !canSend || closed
  const canInvite = canInviteManually && !closed

  return (
    <div className={styles.channels}>
      <span className={styles.channelLine}>
        {readOnly ? (
          <Mail className={styles.channelIcon} aria-label="Correo" />
        ) : (
          <Button
            variant="ghost"
            size="icon-xs"
            className={cn(styles.iconButton, styles.primaryButton)}
            title={
              unavailableReason ??
              (blocked
                ? BLOCKED_INVITATION_HINT
                : p.correo
                  ? `Enviar invitación a ${p.correo}`
                  : p.anonimizado
                    ? 'Se retiraron sus datos de contacto'
                    : 'Sin correo registrado')
            }
            aria-label={`Enviar invitación por correo a ${p.nombre_visible}`}
            disabled={unavailableReason !== null || blocked || !p.correo || sendingEmail}
            onClick={() => onSendEmail(p)}
          >
            {sendingEmail ? <Spinner /> : <Mail />}
          </Button>
        )}
        <DeliveryStatusBadge
          status={p.ultimo_envio_correo?.estado}
          uncertain={p.ultimo_envio_correo?.dudoso}
          size="sm"
          iconOnly
          detail={
            p.ultimo_envio_correo?.dudoso
              ? UNCERTAIN_EMAIL_MESSAGE
              : p.ultimo_envio_correo?.estado === 'fallido'
                ? emailErrorMessage(p.ultimo_envio_correo.error_codigo)
                : undefined
          }
        />
      </span>
      {(canInvite || p.invitacion_manual || p.ultimo_envio) && (
        <span className={styles.channelLine}>
          {canInvite ? (
            <ManualInvitationButton
              participant={p}
              onClick={onInviteManually}
              unavailableReason={unavailableReason}
            />
          ) : (
            <MessageCircle className={styles.channelIcon} aria-label="WhatsApp" />
          )}
          {p.invitacion_manual && (
            <ToneBadge
              size="sm"
              icon={Hand}
              iconOnly
              title={describeManualInvitation(p.invitacion_manual)}
            >
              {describeManualInvitation(p.invitacion_manual)}
            </ToneBadge>
          )}
          {p.ultimo_envio && (
            <DeliveryStatusBadge
              status={p.ultimo_envio.estado}
              uncertain={p.ultimo_envio.dudoso}
              size="sm"
              iconOnly
              detail={p.ultimo_envio.error_detalle || p.ultimo_envio.proveedor_id}
            />
          )}
        </span>
      )}
    </div>
  )
}
