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

import { useClearResponse } from '../../../hooks/useClearResponse'
import type { Participant } from '../../../types/participants.schemas'
import { countErasableCompanions, erasedCompanionsText } from '../../../utils/companions'

interface IClearResponseDialogProps {
  participant: Participant | null
  onClose: () => void
}

/** Confirmación antes de limpiar la respuesta de un invitado. */
export function ClearResponseDialog({ participant, onClose }: IClearResponseDialogProps) {
  const clear = useClearResponse()
  const erasable = participant ? countErasableCompanions(participant) : 0

  const onConfirm = () => {
    if (!participant) return
    clear.mutate(participant, { onSuccess: onClose })
  }

  return (
    <AlertDialog open={participant !== null} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            ¿Limpiar la respuesta de "{participant?.nombre_visible}"?
          </AlertDialogTitle>
          <AlertDialogDescription>
            El invitado volverá a pendiente, como si no hubiera respondido. Sus datos de registro se
            conservan y la respuesta queda en su historial: podrás restaurarla.{' '}
            {erasable > 0 && erasedCompanionsText(erasable)}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={onConfirm} disabled={clear.isPending}>
            Limpiar respuesta
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
