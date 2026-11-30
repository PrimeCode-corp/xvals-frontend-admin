import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/shared/components/ui/alert-dialog'

import { useDeleteParticipant } from '../../../hooks/useDeleteParticipant'
import type { Participant } from '../../../types/participants.schemas'

interface IDeleteParticipantDialogProps {
  participant: Participant | null
  onClose: () => void
}

/** Confirmación antes de eliminar un invitado. */
export function DeleteParticipantDialog({ participant, onClose }: IDeleteParticipantDialogProps) {
  const remove = useDeleteParticipant()

  const onConfirm = () => {
    if (!participant) return
    remove.mutate(participant, { onSuccess: onClose })
  }

  return (
    <AlertDialog open={participant !== null} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Eliminar a "{participant?.nombre_completo}"?</AlertDialogTitle>
          <AlertDialogDescription>
            Dejará de aparecer en la lista y de recibir envíos, y su enlace de invitación dejará de
            funcionar. Su historial se conserva.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={onConfirm} disabled={remove.isPending}>
            Eliminar
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
