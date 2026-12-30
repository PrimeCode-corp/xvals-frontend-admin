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

import type { Participant } from '../../../types/participants.schemas'
import { countErasableCompanions, erasedCompanionsText } from '../../../utils/companions'

interface IRevertResponseDialogProps {
  participant: Participant | null
  onClose: () => void
  onConfirm: (participant: Participant) => void
}

/** Solo para quien tiene acompañantes que se podrían borrar: sin ellos se revierte directamente. */
export function RevertResponseDialog({
  participant,
  onClose,
  onConfirm,
}: IRevertResponseDialogProps) {
  return (
    <AlertDialog open={participant !== null} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            ¿Revertir la respuesta de "{participant?.nombre_visible}"?
          </AlertDialogTitle>
          <AlertDialogDescription>
            Volverá a su respuesta anterior. Si era "No asistirá":{' '}
            {participant && erasedCompanionsText(countErasableCompanions(participant))}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => {
              if (participant) onConfirm(participant)
              onClose()
            }}
          >
            Revertir respuesta
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
