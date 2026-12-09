import {
  Ban,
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
import { hasMissingData } from '../../../utils/participants-stats'
import { participantsStyles as styles } from '../participants.styles'

export interface IParticipantActions {
  onPreview: (participant: Participant) => void
  onEdit: (participant: Participant) => void
  onDelete: (participant: Participant) => void
  onCopyLink: (participant: Participant) => void
  onChangeStatus: (participant: Participant, status: EditableParticipantStatus) => void
  /** Registra la inscripción del invitado en su nombre (solo si `puede_inscribir`). */
  onEnroll: (participant: Participant) => void
  /** Pide al invitado sus datos faltantes (solo si tiene `datos_faltantes`). */
  onRequestData: (participant: Participant) => void
  /** Deja al invitado sin respuesta vigente (pide confirmación). */
  onClearResponse: (participant: Participant) => void
  /** Vuelve a la respuesta anterior a la vigente. */
  onRevertResponse: (participant: Participant) => void
  /** Cancela la invitación (pide confirmación). */
  onCancelInvitation: (participant: Participant) => void
  /** Reactiva una invitación cancelada (pide confirmación). */
  onReactivateInvitation: (participant: Participant) => void
  /** Abre el historial de respuestas. */
  onShowHistory: (participant: Participant) => void
  onSendWhatsApp: (participant: Participant) => void
  onSendEmail: (participant: Participant) => void
  /** Id del participante con un envío en curso por cada canal. */
  sendingWhatsAppId: number | null
  sendingEmailId: number | null
  /** Permisos del rol (`participants.write`, `deliveries.send`): sin ellos, solo lectura. */
  canWrite: boolean
  canSend: boolean
}

interface IParticipantRowActionsProps extends IParticipantActions {
  participant: Participant
}

/**
 * Inscribir, vista previa, editar, eliminar y menú con el resto (los envíos están en la columna
 * "Envíos").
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
  onCancelInvitation,
  onReactivateInvitation,
  onShowHistory,
  canWrite,
  canSend,
}: IParticipantRowActionsProps) {
  // Cancelado: nada que cambie su estado ni le envíe la invitación; solo se puede reactivar
  const cancelled = p.estado === 'cancelado'
  const canClear = !cancelled && p.respuesta_vigente_id != null
  const canRevert = !cancelled && Boolean(p.puede_revertir)
  const hasHistory = (p.total_respuestas ?? 0) > 0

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
      {/* Con texto: es la acción para quien no puede confirmar desde su celular */}
      {p.puede_inscribir && (
        <Button
          variant="outline"
          size="sm"
          className={styles.enrollButton}
          title="Registrar su inscripción en su nombre"
          aria-label={`Inscribir a ${p.nombre_visible}`}
          onClick={() => onEnroll(p)}
        >
          <ClipboardPen /> Inscribir
        </Button>
      )}
      {canSend && (
        <Button
          variant="ghost"
          size="icon"
          className={cn(styles.iconButton, styles.primaryButton)}
          title="Vista previa"
          aria-label={`Vista previa de ${p.nombre_visible}`}
          onClick={() => onPreview(p)}
        >
          <Eye />
        </Button>
      )}
      <Button
        variant="ghost"
        size="icon"
        className={cn(styles.iconButton, styles.primaryButton)}
        title="Editar datos"
        aria-label={`Editar datos de ${p.nombre_visible}`}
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
          {cancelled && (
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
              <DropdownMenuItem onClick={() => onRequestData(p)}>
                <Send /> Pedir datos faltantes
              </DropdownMenuItem>
              <DropdownMenuSeparator />
            </>
          )}
          {!cancelled && p.estado !== 'confirmado' && (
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
