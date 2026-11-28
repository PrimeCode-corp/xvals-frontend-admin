import {
  CircleCheck,
  CircleX,
  Ellipsis,
  ExternalLink,
  Eye,
  Link,
  Mail,
  MessageCircle,
  Pencil,
  Trash2,
  Undo2,
} from 'lucide-react'

import { buildInvitationUrl } from '@/modules/invitation'
import { Button } from '@/shared/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu'
import { Spinner } from '@/shared/components/ui/spinner'
import { cn } from '@/shared/utils/cn'

import type { EditableParticipantStatus, Participant } from '../../../types/participants.schemas'
import { participantsStyles as styles } from '../participants.styles'

export interface IParticipantActions {
  onPreview: (participant: Participant) => void
  onEdit: (participant: Participant) => void
  onDelete: (participant: Participant) => void
  onCopyLink: (participant: Participant) => void
  onChangeStatus: (participant: Participant, status: EditableParticipantStatus) => void
  onSendWhatsApp: (participant: Participant) => void
  onSendEmail: (participant: Participant) => void
  /** Id del participante con un envío en curso por cada canal. */
  sendingWhatsAppId: number | null
  sendingEmailId: number | null
}

interface IParticipantRowActionsProps extends IParticipantActions {
  participant: Participant
}

/** Acciones rápidas (vista previa, WhatsApp, correo) y menú con el resto. */
export function ParticipantRowActions({
  participant: p,
  onPreview,
  onEdit,
  onDelete,
  onCopyLink,
  onChangeStatus,
  onSendWhatsApp,
  onSendEmail,
  sendingWhatsAppId,
  sendingEmailId,
}: IParticipantRowActionsProps) {
  const sendingWhatsApp = sendingWhatsAppId === p.id
  const sendingEmail = sendingEmailId === p.id

  return (
    <div className={styles.rowActions}>
      <Button
        variant="ghost"
        size="icon"
        className={cn(styles.iconButton, styles.primaryButton)}
        title="Vista previa"
        aria-label={`Vista previa de ${p.nombre_completo}`}
        onClick={() => onPreview(p)}
      >
        <Eye />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className={cn(styles.iconButton, styles.whatsappButton)}
        title={p.telefono ? 'Enviar invitación por WhatsApp' : 'Sin teléfono registrado'}
        aria-label={`Enviar invitación por WhatsApp a ${p.nombre_completo}`}
        disabled={!p.telefono || sendingWhatsApp}
        onClick={() => onSendWhatsApp(p)}
      >
        {sendingWhatsApp ? <Spinner /> : <MessageCircle />}
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className={cn(styles.iconButton, styles.primaryButton)}
        title={p.correo ? `Enviar invitación a ${p.correo}` : 'Sin correo registrado'}
        aria-label={`Enviar invitación por correo a ${p.nombre_completo}`}
        disabled={!p.correo || sendingEmail}
        onClick={() => onSendEmail(p)}
      >
        {sendingEmail ? <Spinner /> : <Mail />}
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon"
              className={styles.iconButton}
              title="Más acciones"
              aria-label={`Más acciones para ${p.nombre_completo}`}
            />
          }
        >
          <Ellipsis />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => onEdit(p)}>
            <Pencil /> Editar datos
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => onCopyLink(p)}>
            <Link /> Copiar enlace de invitación
          </DropdownMenuItem>
          <DropdownMenuItem
            render={<a href={buildInvitationUrl(p.token)} target="_blank" rel="noreferrer" />}
          >
            <ExternalLink /> Abrir página del invitado
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          {p.estado !== 'confirmado' && (
            <DropdownMenuItem onClick={() => onChangeStatus(p, 'confirmado')}>
              <CircleCheck /> Marcar como confirmado
            </DropdownMenuItem>
          )}
          {p.estado !== 'rechazado' && (
            <DropdownMenuItem onClick={() => onChangeStatus(p, 'rechazado')}>
              <CircleX /> Marcar como no asistirá
            </DropdownMenuItem>
          )}
          {p.estado !== 'pendiente' && (
            <DropdownMenuItem onClick={() => onChangeStatus(p, 'pendiente')}>
              <Undo2 /> Revertir a pendiente
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onClick={() => onDelete(p)}>
            <Trash2 /> Eliminar
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
