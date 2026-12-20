import { toast } from 'sonner'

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
import { Spinner } from '@/shared/components/ui/spinner'
import { countLabel } from '@/shared/utils/count-label'

import { useDeleteTable } from '../../../hooks/useTableMutations'
import type { SeatingTable } from '../../../types/seating.schemas'

interface IDeleteTableDialogProps {
  table: SeatingTable | null
  onClose: () => void
}

/** Confirmación antes de eliminar una mesa: sus invitados no se eliminan, quedan sin mesa. */
export function DeleteTableDialog({ table, onClose }: IDeleteTableDialogProps) {
  const remove = useDeleteTable()

  const onConfirm = () => {
    if (!table) return
    remove.mutate(table.id, {
      onSuccess: (released) =>
        toast.info(
          released > 0
            ? `Mesa ${table.numero} eliminada. ${countLabel(released, 'invitado quedó', 'invitados quedaron')} sin mesa.`
            : `Mesa ${table.numero} eliminada.`,
        ),
      onSettled: onClose,
    })
  }

  return (
    <AlertDialog
      open={table !== null}
      onOpenChange={(next) => !next && !remove.isPending && onClose()}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Eliminar la mesa {table?.numero}?</AlertDialogTitle>
          <AlertDialogDescription>
            {table && table.ocupados > 0
              ? `${countLabel(table.ocupados, 'invitado quedará', 'invitados quedarán')} sin mesa. No se elimina a ningún invitado: podrás sentarlos en otra.`
              : 'La mesa no tiene invitados. Esta acción no se puede deshacer.'}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={remove.isPending}>Cancelar</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={onConfirm} disabled={remove.isPending}>
            {remove.isPending && <Spinner />} Eliminar mesa
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
