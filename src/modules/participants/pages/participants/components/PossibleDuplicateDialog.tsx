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

import type { PossibleDuplicate } from '../../../types/participants.schemas'

interface IPossibleDuplicateDialogProps {
  /** Invitados idénticos que ya existen, o `null` si no hay nada que preguntar. */
  matches: PossibleDuplicate[] | null
  isPending: boolean
  onCancel: () => void
  onConfirm: () => void
}

/** Ya hay un invitado con los mismos nombres, correo y celular: ¿se crea de todos modos? */
export function PossibleDuplicateDialog({
  matches,
  isPending,
  onCancel,
  onConfirm,
}: IPossibleDuplicateDialogProps) {
  const names = [...new Set((matches ?? []).map(({ nombre }) => nombre.trim() || 'Sin nombre'))]

  return (
    <AlertDialog open={matches !== null} onOpenChange={(open) => !open && !isPending && onCancel()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Ya existe un invitado igual</AlertDialogTitle>
          <AlertDialogDescription>
            {names.join(', ')} ya está en este quinceaños con el mismo nombre, correo y celular. Si
            lo creas de todos modos, quedará dos veces en la lista, cada uno con su enlace.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Volver al formulario</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm} disabled={isPending}>
            {isPending && <Spinner />} Crear de todos modos
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
