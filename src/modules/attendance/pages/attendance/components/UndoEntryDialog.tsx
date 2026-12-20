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

import type { AttendanceGuest } from '../../../types/attendance.schemas'

interface IUndoEntryDialogProps {
  guest: AttendanceGuest | null
  isPending: boolean
  onConfirm: (guest: AttendanceGuest) => void
  onClose: () => void
}

/** Confirmación antes de deshacer un ingreso (se registró por error): también quita a sus acompañantes. */
export function UndoEntryDialog({ guest, isPending, onConfirm, onClose }: IUndoEntryDialogProps) {
  const extras = guest?.extras_ingresados ?? 0

  return (
    <AlertDialog open={guest !== null} onOpenChange={(open) => !open && !isPending && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Deshacer el ingreso de {guest?.nombre_visible}?</AlertDialogTitle>
          <AlertDialogDescription>
            {extras > 0
              ? `Se quitará su ingreso y el de ${extras === 1 ? 'su acompañante' : `sus ${extras} acompañantes`}.`
              : 'Se quitará su ingreso.'}{' '}
            Volverá a la lista de quienes están por llegar y podrás registrarlo de nuevo.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={isPending}
            onClick={() => guest && onConfirm(guest)}
          >
            {isPending && <Spinner />} Deshacer ingreso
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
