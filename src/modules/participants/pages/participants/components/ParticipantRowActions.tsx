import {
  Ban,
  BellRing,
  CircleCheck,
  CircleX,
  ClipboardPen,
  Ellipsis,
  Eraser,
  Eye,
  History,
  Pencil,
  RotateCcw,
  Send,
  TicketCheck,
  Trash2,
  Undo2,
  Users,
} from 'lucide-react'

import { Button } from '@/shared/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu'
import { cn } from '@/shared/utils/cn'

import type { EditableParticipantStatus, Participant } from '../../../types/participants.schemas'
import { canEditCompanions } from '../../../utils/companions'
import { canConfirm, canEnroll } from '../../../utils/enrollment'
import { isInvitationClosed } from '../../../utils/invitation-link'
import { hasMissingData } from '../../../utils/participants-stats'
import {
  buildWhatsAppReminderUrl,
  WHATSAPP_REMINDER_TARGET,
} from '../../../utils/whatsapp-reminder'
import { participantsStyles as styles } from '../participants.styles'

export interface IParticipantActions {
  onPreview: (participant: Participant) => void
  onEdit: (participant: Participant) => void
  onDelete: (participant: Participant) => void
  onCopyLink: (participant: Participant) => void
  onChangeStatus: (participant: Participant, status: EditableParticipantStatus) => void
  /** Registra la inscripción del invitado en su nombre (solo si `canEnroll`). */
  onEnroll: (participant: Participant) => void
  /** Pide al invitado sus datos faltantes (solo si tiene `datos_faltantes`). */
  onRequestData: (participant: Participant) => void
  /** Deja al invitado sin respuesta vigente (pide confirmación). */
  onClearResponse: (participant: Participant) => void
  /** Vuelve a la respuesta anterior a la vigente. */
  onRevertResponse: (participant: Participant) => void
  onEditCompanions: (participant: Participant) => void
  /** Cancela la invitación (pide confirmación). */
  onCancelInvitation: (participant: Participant) => void
  /** Reactiva una invitación cancelada o anulada (pide confirmación). */
  onReactivateInvitation: (participant: Participant) => void
  /** Abre el historial de respuestas. */
  onShowHistory: (participant: Participant) => void
  onSendEmail: (participant: Participant) => void
  /** Abre la invitación a mano por WhatsApp (solo con `invitations.manual`). */
  onInviteManually: (participant: Participant) => void
  canInviteManually: boolean
  /** Por qué no se puede invitar ni pedir datos en este evento, o `null` si se puede. */
  unavailableReason: string | null
  /** Por qué no se puede copiar ni abrir su enlace, o `null` si se puede. */
  linkBlockedReason: string | null
  /** Id del participante con un envío de correo en curso. */
  sendingEmailId: number | null
  /** Permisos del rol (`participants.write`, `deliveries.send`): sin ellos, solo lectura. */
  canWrite: boolean
  canSend: boolean
  /**
   * Nombre completo de la quinceañera (`nombre_quinceanera` de la configuración), para el
   * recordatorio por WhatsApp Web. En blanco, el mensaje dice "la quinceañera"; `null` (la
   * configuración no llegó o no lo trae), no se ofrece el recordatorio.
   */
  quinceaneraName: string | null
}

interface IParticipantRowActionsProps extends IParticipantActions {
  participant: Participant
}

/**
 * Inscribir, recordar por WhatsApp, ver detalle, editar, eliminar y menú con el resto (los envíos
 * están en la columna "Envíos").
 */
export function ParticipantRowActions({
  participant: p,
  onPreview,
  onEdit,
  onDelete,
  onChangeStatus,
  onEnroll,
  onRequestData,
  onClearResponse,
  onRevertResponse,
  onEditCompanions,
  onCancelInvitation,
  onReactivateInvitation,
  onShowHistory,
  canWrite,
  canSend,
  unavailableReason,
  quinceaneraName,
}: IParticipantRowActionsProps) {
  // Cancelado: nada que cambie su estado ni le envíe la invitación; solo se puede reactivar
  const cancelled = p.estado === 'cancelado'
  // Cancelado o anulado: su enlace no abre. Nada que le envíe un mensaje; se puede reactivar
  const closed = isInvitationClosed(p)
  const canRequestData = canSend && !closed
  const canClear = !cancelled && p.respuesta_vigente_id != null
  const canRevert = !cancelled && Boolean(p.puede_revertir)
  // Con los datos personales retirados, solo queda por editar lo demás
  const editLabel = p.anonimizado ? 'Editar estado y pases' : 'Editar datos'
  const hasHistory = (p.total_respuestas ?? 0) > 0
  // Recordatorio a un pendiente por WhatsApp Web: lo envía la persona desde su WhatsApp, sin WABA
  const reminderUrl =
    canSend && !closed && p.estado === 'pendiente' && quinceaneraName !== null
      ? buildWhatsAppReminderUrl(p, quinceaneraName)
      : null

  // Solo lectura: lo único que queda es consultar el historial de respuestas.
  if (!canWrite) {
    return (
      <div className={styles.rowActions}>
        {hasHistory && (
          <Button
            variant="ghost"
            size="icon"
            className={styles.iconButton}
            title="Historial de respuestas"
            aria-label={`Historial de respuestas de ${p.nombre_visible}`}
            onClick={() => onShowHistory(p)}
          >
            <History />
          </Button>
        )}
      </div>
    )
  }

  return (
    <div className={styles.rowActions}>
      {/* Con borde: destaca la acción para quien no puede confirmar desde su celular */}
      {canEnroll(p) && (
        <Button
          variant="outline"
          size="icon"
          className={styles.enrollButton}
          title="Inscribir"
          aria-label={`Inscribir a ${p.nombre_visible}`}
          onClick={() => onEnroll(p)}
        >
          <ClipboardPen />
        </Button>
      )}
      {reminderUrl && (
        <Button
          variant="ghost"
          size="icon"
          className={cn(styles.iconButton, styles.whatsappButton)}
          disabled={unavailableReason !== null}
          title={unavailableReason ?? 'Recordar por WhatsApp'}
          aria-label={`Recordar por WhatsApp a ${p.nombre_visible}`}
          // Un enlace no se puede deshabilitar: bloqueado, es un botón
          {...(unavailableReason === null && {
            nativeButton: false,
            render: (
              <a href={reminderUrl} target={WHATSAPP_REMINDER_TARGET} rel="noopener noreferrer" />
            ),
          })}
        >
          <BellRing />
        </Button>
      )}
      {canSend && (
        <Button
          variant="ghost"
          size="icon"
          className={cn(styles.iconButton, styles.primaryButton)}
          title="Ver detalle"
          aria-label={`Ver detalle de ${p.nombre_visible}`}
          onClick={() => onPreview(p)}
        >
          <Eye />
        </Button>
      )}
      <Button
        variant="ghost"
        size="icon"
        className={cn(styles.iconButton, styles.primaryButton)}
        title={editLabel}
        aria-label={`${editLabel} de ${p.nombre_visible}`}
        onClick={() => onEdit(p)}
      >
        <Pencil />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className={cn(styles.iconButton, styles.dangerButton)}
        title="Eliminar"
        aria-label={`Eliminar a ${p.nombre_visible}`}
        onClick={() => onDelete(p)}
      >
        <Trash2 />
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon"
              className={styles.iconButton}
              title="Más acciones"
              aria-label={`Más acciones para ${p.nombre_visible}`}
            />
          }
        >
          <Ellipsis />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {closed && (
            <DropdownMenuItem onClick={() => onReactivateInvitation(p)}>
              <TicketCheck /> Reactivar invitación
            </DropdownMenuItem>
          )}
          {!cancelled && hasMissingData(p) && (
            <>
              {/* Invitación bloqueada: las dos salidas para desbloquearla, primero */}
              {p.invitacion_bloqueada && (
                <DropdownMenuItem onClick={() => onEdit(p)}>
                  <Pencil /> Completar datos
                </DropdownMenuItem>
              )}
              {canRequestData && (
                <DropdownMenuItem
                  disabled={unavailableReason !== null}
                  onClick={() => onRequestData(p)}
                >
                  <Send /> Pedir datos faltantes
                </DropdownMenuItem>
              )}
              {(p.invitacion_bloqueada || canRequestData) && <DropdownMenuSeparator />}
            </>
          )}
          {canEditCompanions(p) && (
            <DropdownMenuItem onClick={() => onEditCompanions(p)}>
              <Users /> Acompañantes
            </DropdownMenuItem>
          )}
          {!cancelled && p.estado !== 'confirmado' && canConfirm(p) && (
            <DropdownMenuItem onClick={() => onChangeStatus(p, 'confirmado')}>
              <CircleCheck /> Marcar como confirmado
            </DropdownMenuItem>
          )}
          {!cancelled && p.estado !== 'rechazado' && (
            <DropdownMenuItem onClick={() => onChangeStatus(p, 'rechazado')}>
              <CircleX /> Marcar como no asistirá
            </DropdownMenuItem>
          )}
          {!cancelled && p.estado !== 'pendiente' && (
            <DropdownMenuItem
              title='Cambia solo el estado. Para dejarlo como si no hubiera respondido, usa "Limpiar respuesta".'
              onClick={() => onChangeStatus(p, 'pendiente')}
            >
              <Undo2 /> Revertir a pendiente
            </DropdownMenuItem>
          )}
          {!cancelled && (
            <DropdownMenuItem variant="destructive" onClick={() => onCancelInvitation(p)}>
              <Ban /> Cancelar invitación
            </DropdownMenuItem>
          )}
          {/* Historial de respuestas: la vigente decide el estado del invitado */}
          {(canClear || canRevert || hasHistory) && <DropdownMenuSeparator />}
          {canRevert && (
            <DropdownMenuItem onClick={() => onRevertResponse(p)}>
              <RotateCcw /> Revertir respuesta
            </DropdownMenuItem>
          )}
          {hasHistory && (
            <DropdownMenuItem onClick={() => onShowHistory(p)}>
              <History /> Historial de respuestas
            </DropdownMenuItem>
          )}
          {canClear && (
            <DropdownMenuItem variant="destructive" onClick={() => onClearResponse(p)}>
              <Eraser /> Limpiar respuesta
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
