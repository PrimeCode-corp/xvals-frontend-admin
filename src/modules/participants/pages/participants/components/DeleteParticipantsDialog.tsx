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

import { useDeleteParticipants } from '../../../hooks/useDeleteParticipants'

interface IDeleteParticipantsDialogProps {
  open: boolean
  ids: number[]
  onClose: () => void
  onDeleted: () => void
}

/** Confirmación antes de eliminar los participantes seleccionados. */
export function DeleteParticipantsDialog({
  open,
  ids,
  onClose,
  onDeleted,
}: IDeleteParticipantsDialogProps) {
  const removeMany = useDeleteParticipants()
  const count = ids.length

  const onConfirm = () => {
    removeMany.mutate(ids, {
      onSuccess: () => {
        onDeleted()
        onClose()
      },
    })
  }

  return (
    <AlertDialog open={open} onOpenChange={(next) => !next && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {count === 1 ? '¿Eliminar 1 participante?' : `¿Eliminar ${count} participantes?`}
          </AlertDialogTitle>
          <AlertDialogDescription>
            Dejarán de aparecer en la lista y de recibir envíos, y su enlace de invitación dejará de
            funcionar. Su historial se conserva.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={onConfirm}
            disabled={removeMany.isPending || count === 0}
          >
            Eliminar
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
